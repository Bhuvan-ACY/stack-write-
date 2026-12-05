import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Layers, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  BrutalAlert,
  BrutalBadge,
  BrutalButton,
  BrutalCard,
  BrutalInput,
} from '@/components/ui/BrutalPrimitives';
import { stackEngine } from '@/services/wasm/stackEngine';
import type { OperationType, StackSnapshot } from '@/types/smartwrite';

const EMPTY_LAB: StackSnapshot = {
  name: 'lab_stack',
  top: -1,
  size: 0,
  capacity: 8,
  max_capacity: 8,
  is_empty: true,
  is_full: false,
  items: [],
};

export const StackLabPage: React.FC = () => {
  const [snapshot, setSnapshot] = useState<StackSnapshot>(EMPTY_LAB);
  const [maxCapacity, setMaxCapacity] = useState(6);
  const [label, setLabel] = useState('Token X');
  const [opType, setOpType] = useState<OperationType>('INSERT');
  const [logs, setLogs] = useState<Array<{ id: string; op: string; complexity: string; detail: string; error?: boolean }>>([]);
  const [peekedText, setPeekedText] = useState<string | null>(null);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  const appendLog = (op: string, complexity: string, detail: string, error = false) => {
    setLogs((prev) => [
      { id: `${Date.now()}-${Math.random()}`, op, complexity, detail, error },
      ...prev.slice(0, 24),
    ]);
  };

  const initLab = async (cap: number) => {
    const snap = await stackEngine.labInit(cap);
    setSnapshot(snap);
    setPeekedText(null);
    setAlertMsg(null);
    appendLog('INIT', 'O(1)', `Allocated C Stack with max_capacity = ${cap}`);
  };

  useEffect(() => {
    void initLab(6);
  }, []);

  const handlePush = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertMsg(null);
    const res = await stackEngine.labPush(label.trim() || 'Item', opType);
    setSnapshot(res.stack);
    if (!res.ok) {
      setAlertMsg(res.message);
      appendLog('PUSH (OVERFLOW)', 'O(1)', res.message, true);
    } else {
      appendLog('PUSH', 'O(1)', `Pushed "${label.trim() || 'Item'}" [${opType}] at top=${res.stack.top}`);
    }
  };

  const handlePop = async () => {
    setAlertMsg(null);
    const res = await stackEngine.labPop();
    setSnapshot(res.stack);
    if (!res.ok || !res.popped) {
      setAlertMsg(res.message);
      appendLog('POP (UNDERFLOW)', 'O(1)', res.message, true);
    } else {
      const val = res.popped.after_content || res.popped.before_content;
      appendLog('POP', 'O(1)', `Popped "${val}" (${res.popped.operation_id}); new top=${res.stack.top}`);
    }
  };

  const handlePeek = async () => {
    setAlertMsg(null);
    const res = await stackEngine.labPeek();
    setSnapshot(res.stack);
    if (!res.ok || !res.top) {
      setPeekedText(null);
      setAlertMsg(res.message);
      appendLog('PEEK', 'O(1)', res.message, true);
    } else {
      const val = res.top.after_content || res.top.before_content;
      setPeekedText(`${res.top.operation_type} "${val}" (${res.top.operation_id})`);
      appendLog('PEEK', 'O(1)', `Inspected TOP="${val}" without modifying Stack`);
    }
  };

  const handleCheckEmpty = async () => {
    const st = await stackEngine.labStatus();
    appendLog('isEmpty()', 'O(1)', `C returned ${st.isEmpty ? '1 (TRUE)' : '0 (FALSE)'}`);
  };

  const handleCheckFull = async () => {
    const st = await stackEngine.labStatus();
    appendLog('isFull()', 'O(1)', `C returned ${st.isFull ? '1 (TRUE)' : '0 (FALSE)'} (size=${st.size}/${st.capacity})`);
  };

  const handleClear = async () => {
    setAlertMsg(null);
    setPeekedText(null);
    const snap = await stackEngine.labClear();
    setSnapshot(snap);
    appendLog('CLEAR', 'O(n)', 'Released all heap-allocated EditOperation payloads in C');
  };

  const framesTopDown = [...snapshot.items].reverse();

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <BrutalBadge tone="yellow">Interactive C/WASM Sandbox</BrutalBadge>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold uppercase">
            Stack Laboratory (LIFO)
          </h1>
          <p className="text-sm text-ink-muted">
            Every button directly invokes compiled C functions (`lab_stack_push`, `lab_stack_pop`, `lab_stack_peek`).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="font-display text-xs font-bold uppercase">Max Capacity:</label>
          {[4, 6, 8, 12].map((cap) => (
            <button
              key={cap}
              type="button"
              onClick={() => {
                setMaxCapacity(cap);
                void initLab(cap);
              }}
              className={`border-3 border-primary-black px-3 py-1.5 font-mono text-xs font-bold ${
                maxCapacity === cap ? 'bg-accent-yellow text-primary-black' : 'bg-white text-ink'
              }`}
            >
              {cap}
            </button>
          ))}
        </div>
      </div>

      {alertMsg && <BrutalAlert tone="error" title="C Stack Guard Triggered" description={alertMsg} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <BrutalCard className="lg:col-span-5 p-5 space-y-5">
          <form onSubmit={handlePush} className="space-y-4">
            <BrutalInput
              label="Element Payload Label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Enter text or token..."
            />

            <div>
              <label className="font-display text-xs font-bold uppercase tracking-wider">
                Operation Type
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(['INSERT', 'DELETE', 'REPLACE', 'FORMAT', 'PASTE'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setOpType(t)}
                    className={`border-2 border-primary-black px-2.5 py-1 font-display text-xs font-bold uppercase ${
                      opType === t ? 'bg-action-blue text-white' : 'bg-white text-ink'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <BrutalButton type="submit" variant="green" className="w-full">
              <Plus className="h-4 w-4" />
              Push(element) — O(1)
            </BrutalButton>
          </form>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t-3 border-primary-black">
            <BrutalButton variant="red" onClick={() => void handlePop()}>
              <Upload className="h-4 w-4" /> Pop() — O(1)
            </BrutalButton>
            <BrutalButton variant="yellow" onClick={() => void handlePeek()}>
              <Eye className="h-4 w-4" /> Peek() — O(1)
            </BrutalButton>
            <BrutalButton variant="outline" onClick={() => void handleCheckEmpty()}>
              isEmpty()
            </BrutalButton>
            <BrutalButton variant="outline" onClick={() => void handleCheckFull()}>
              isFull()
            </BrutalButton>
            <BrutalButton variant="outline" onClick={() => void handleClear()}>
              <Trash2 className="h-4 w-4" /> Clear() — O(n)
            </BrutalButton>
            <BrutalButton variant="blue" onClick={() => void initLab(maxCapacity)}>
              <RotateCcw className="h-4 w-4" /> Reset Stack
            </BrutalButton>
          </div>

          {peekedText && (
            <div className="border-3 border-primary-black bg-accent-yellow p-3 font-mono text-xs text-primary-black">
              <strong>PEEK RESULT:</strong> {peekedText}
            </div>
          )}
        </BrutalCard>

        {/* Visual C Stack Tower */}
        <BrutalCard className="lg:col-span-4 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b-3 border-primary-black pb-3 mb-4">
              <h2 className="font-display text-lg font-bold uppercase flex items-center gap-2">
                <Layers className="h-5 w-5 text-action-blue" />
                LIFO Stack Tower
              </h2>
              <BrutalBadge tone={snapshot.is_full ? 'red' : snapshot.is_empty ? 'neutral' : 'green'}>
                {snapshot.size} / {snapshot.max_capacity}
              </BrutalBadge>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-4 font-mono text-xs">
              <div className="border-2 border-primary-black bg-surface-low p-2">
                top = <strong>{snapshot.top}</strong>
              </div>
              <div className="border-2 border-primary-black bg-surface-low p-2">
                size = <strong>{snapshot.size}</strong>
              </div>
              <div className="border-2 border-primary-black bg-surface-low p-2">
                isEmpty = <strong>{String(snapshot.is_empty)}</strong>
              </div>
              <div className="border-2 border-primary-black bg-surface-low p-2">
                isFull = <strong>{String(snapshot.is_full)}</strong>
              </div>
            </div>

            <div className="min-h-[260px] border-3 border-primary-black bg-canvas p-3 space-y-2 flex flex-col justify-end dark:bg-[#222222]">
              {framesTopDown.length === 0 ? (
                <div className="my-auto text-center py-8 font-mono text-xs text-ink-muted">
                  | EMPTY STACK | (top == -1)
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {framesTopDown.map((item, idx) => {
                    const isTop = idx === 0;
                    const slot = snapshot.size - 1 - idx;
                    return (
                      <motion.div
                        key={item.operation_id}
                        layout
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 30 }}
                        className={`border-3 border-primary-black p-2.5 flex items-center justify-between ${
                          isTop ? 'bg-accent-yellow text-primary-black shadow-brutal-sm' : 'bg-white text-ink'
                        }`}
                      >
                        <div>
                          <span className="font-mono text-[10px] font-bold mr-2">[{slot}]</span>
                          <span className="font-display text-xs font-bold uppercase">
                            {item.after_content || item.before_content}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <BrutalBadge tone="blue">{item.operation_type}</BrutalBadge>
                          {isTop && <BrutalBadge tone="black">TOP</BrutalBadge>}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </div>
        </BrutalCard>

        {/* Operation Execution Log */}
        <BrutalCard className="lg:col-span-3 p-5 flex flex-col">
          <h2 className="font-display text-lg font-bold uppercase border-b-3 border-primary-black pb-3 mb-3">
            C Operation Log
          </h2>
          <div className="flex-1 max-h-[390px] overflow-y-auto space-y-2 font-mono text-xs">
            {logs.map((l) => (
              <div
                key={l.id}
                className={`border-2 border-primary-black p-2 ${
                  l.error ? 'bg-error-bg text-error-ink' : 'bg-surface-low text-ink'
                }`}
              >
                <div className="flex justify-between font-bold">
                  <span>{l.op}</span>
                  <span>{l.complexity}</span>
                </div>
                <p className="mt-1 text-[11px]">{l.detail}</p>
              </div>
            ))}
          </div>
        </BrutalCard>
      </div>
    </div>
  );
};
