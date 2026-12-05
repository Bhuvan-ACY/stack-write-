import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  GitBranch,
  History,
  Layers,
  Play,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { BrutalBadge, BrutalButton, BrutalCard } from '@/components/ui/BrutalPrimitives';
import { stackEngine } from '@/services/wasm/stackEngine';
import type { StackSnapshot } from '@/types/smartwrite';

const EMPTY_STACK: StackSnapshot = {
  name: 'demo',
  top: -1,
  size: 0,
  capacity: 8,
  max_capacity: 12,
  is_empty: true,
  is_full: false,
  items: [],
};

export const Landing: React.FC = () => {
  const [demoText, setDemoText] = useState('');
  const [undoStack, setUndoStack] = useState<StackSnapshot>(EMPTY_STACK);
  const [redoStack, setRedoStack] = useState<StackSnapshot>(EMPTY_STACK);
  const [wasmReady, setWasmReady] = useState(false);
  const [wasmError, setWasmError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await stackEngine.ensureReady();
        await stackEngine.resetDocument('landing-demo', 'main', '');
        const snap = await stackEngine.getSnapshot();
        if (active) {
          setDemoText(snap.document.text);
          setUndoStack(snap.undoStack);
          setRedoStack(snap.redoStack);
          setWasmReady(true);
        }
      } catch (err) {
        if (active) {
          setWasmError(err instanceof Error ? err.message : 'Failed to initialize WASM');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const pushDemoToken = async (token: string) => {
    if (!wasmReady) return;
    const pos = demoText.length;
    const outcome = await stackEngine.recordOperation({
      operation_id: `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      operation_type: 'INSERT',
      document_id: 'landing-demo',
      branch_id: 'main',
      position: pos,
      length: 0,
      before_content: '',
      after_content: token,
      selection_before_start: pos,
      selection_before_end: pos,
      selection_after_start: pos + token.length,
      selection_after_end: pos + token.length,
      timestamp: Date.now(),
      group_id: 'landing',
    });
    if (outcome.ok && outcome.transition) {
      setDemoText(outcome.transition.document.text);
      setUndoStack(outcome.undoStack);
      setRedoStack(outcome.redoStack);
    }
  };

  const handleDemoUndo = async () => {
    if (!wasmReady) return;
    const outcome = await stackEngine.undo();
    if (outcome.ok && outcome.transition) {
      setDemoText(outcome.transition.document.text);
      setUndoStack(outcome.undoStack);
      setRedoStack(outcome.redoStack);
    }
  };

  const handleDemoRedo = async () => {
    if (!wasmReady) return;
    const outcome = await stackEngine.redo();
    if (outcome.ok && outcome.transition) {
      setDemoText(outcome.transition.document.text);
      setUndoStack(outcome.undoStack);
      setRedoStack(outcome.redoStack);
    }
  };

  const handleDemoReset = async () => {
    if (!wasmReady) return;
    await stackEngine.resetDocument('landing-demo', 'main', '');
    const snap = await stackEngine.getSnapshot();
    setDemoText(snap.document.text);
    setUndoStack(snap.undoStack);
    setRedoStack(snap.redoStack);
  };

  return (
    <div className="brutal-grid-bg">
      {/* Hero Section */}
      <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <BrutalBadge tone="yellow">Bauhaus DSA Architecture</BrutalBadge>
              <BrutalBadge tone="blue">C11 + Emscripten WASM</BrutalBadge>
              <BrutalBadge tone="green">Zero JS Stack Simulation</BrutalBadge>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl lg:text-[64px] font-bold leading-[1.05] text-primary-black dark:text-canvas">
              TEXT EDITING POWERED BY A REAL{' '}
              <span className="inline-block border-3 border-primary-black bg-accent-yellow px-2 text-primary-black shadow-brutal-sm">
                C STACK
              </span>{' '}
              ENGINE.
            </h1>

            <p className="max-w-xl font-sans text-lg leading-relaxed text-ink dark:text-surface-high">
              SmartWrite executes every Push, Pop, Peek, Undo, and Redo inside two independent
              dynamic Stack structures written from scratch in C and compiled into WebAssembly.
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <Link to="/register">
                <BrutalButton variant="green" size="lg">
                  Get Started Free
                  <ArrowRight className="h-5 w-5" strokeWidth={3} />
                </BrutalButton>
              </Link>
              <Link to="/stack-lab">
                <BrutalButton variant="yellow" size="lg">
                  <Layers className="h-5 w-5" strokeWidth={2.75} />
                  Open Stack Lab
                </BrutalButton>
              </Link>
              <Link to="/login">
                <BrutalButton variant="outline" size="lg">
                  Sign In
                </BrutalButton>
              </Link>
            </div>
          </div>

          {/* Live C/WASM Interactive Preview Widget */}
          <div className="lg:col-span-5">
            <BrutalCard className="overflow-hidden bg-white dark:bg-[#1e1e1e]">
              <div className="flex items-center justify-between border-b-3 border-primary-black bg-primary-black px-4 py-3 text-white">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-accent-yellow" />
                  <span className="font-display text-xs font-bold uppercase tracking-wider">
                    Live C/WASM Stack Sandbox
                  </span>
                </div>
                <span className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span
                    className={`brutal-status-dot h-2.5 w-2.5 inline-block ${
                      wasmReady ? 'bg-action-green' : 'bg-hazard-red'
                    }`}
                  />
                  {wasmReady ? 'WASM READY' : 'LOADING'}
                </span>
              </div>

              <div className="p-4 space-y-4">
                {wasmError && (
                  <p className="border-2 border-primary-black bg-error-bg p-2 text-xs text-error-ink">
                    {wasmError}
                  </p>
                )}

                <div className="border-3 border-primary-black bg-canvas p-3 dark:bg-[#2a2a2a]">
                  <p className="font-display text-[11px] font-bold uppercase text-ink-muted">
                    C Document Buffer (`doc-&gt;text`)
                  </p>
                  <p className="mt-1 min-h-[32px] font-mono text-xl font-bold text-primary-black dark:text-canvas">
                    {demoText || <span className="text-ink-muted italic">&quot;&quot; (empty)</span>}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {['A', 'B', 'C', 'D'].map((ch) => (
                    <BrutalButton
                      key={ch}
                      size="sm"
                      variant="outline"
                      disabled={!wasmReady}
                      onClick={() => pushDemoToken(ch)}
                    >
                      + Insert &quot;{ch}&quot;
                    </BrutalButton>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <BrutalButton
                    size="sm"
                    variant="green"
                    disabled={!wasmReady || undoStack.is_empty}
                    onClick={handleDemoUndo}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Undo
                  </BrutalButton>
                  <BrutalButton
                    size="sm"
                    variant="blue"
                    disabled={!wasmReady || redoStack.is_empty}
                    onClick={handleDemoRedo}
                  >
                    <RotateCw className="h-3.5 w-3.5" /> Redo
                  </BrutalButton>
                  <BrutalButton
                    size="sm"
                    variant="yellow"
                    disabled={!wasmReady}
                    onClick={handleDemoReset}
                  >
                    Reset
                  </BrutalButton>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="border-2 border-primary-black bg-surface-low p-2.5 dark:bg-[#252525]">
                    <p className="font-display text-xs font-bold uppercase text-action-green">
                      Undo Stack ({undoStack.size})
                    </p>
                    <div className="mt-2 space-y-1 min-h-[76px]">
                      {[...undoStack.items].reverse().map((op, i) => (
                        <div
                          key={op.operation_id}
                          className={`border-2 border-primary-black px-2 py-1 font-mono text-xs ${
                            i === 0 ? 'bg-accent-yellow text-primary-black font-bold' : 'bg-white text-ink'
                          }`}
                        >
                          {i === 0 ? 'TOP → ' : ''}
                          {op.operation_type} &quot;{op.after_content}&quot;
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-2 border-primary-black bg-surface-low p-2.5 dark:bg-[#252525]">
                    <p className="font-display text-xs font-bold uppercase text-action-blue">
                      Redo Stack ({redoStack.size})
                    </p>
                    <div className="mt-2 space-y-1 min-h-[76px]">
                      {[...redoStack.items].reverse().map((op, i) => (
                        <div
                          key={op.operation_id}
                          className={`border-2 border-primary-black px-2 py-1 font-mono text-xs ${
                            i === 0 ? 'bg-action-blue text-white font-bold' : 'bg-white text-ink'
                          }`}
                        >
                          {i === 0 ? 'TOP → ' : ''}
                          {op.operation_type} &quot;{op.after_content}&quot;
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <p className="font-mono text-[11px] text-ink-muted">
                  Try: Insert A → B → C → Undo → Insert D. Watch C automatically clear Redo Stack!
                </p>
              </div>
            </BrutalCard>
          </div>
        </div>
      </section>

      {/* Feature Matrix */}
      <section className="border-t-3 border-primary-black bg-white px-4 py-14 sm:px-8 lg:px-12 dark:bg-[#191919]">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <BrutalBadge tone="black">System Capabilities</BrutalBadge>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold uppercase">
                Three Layers of Document Intelligence
              </h2>
            </div>
            <Link to="/how-it-works">
              <BrutalButton variant="outline" size="sm">
                Explore Architecture
              </BrutalButton>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Cpu,
                title: 'Pure C Stack Engine',
                tone: 'bg-accent-yellow text-primary-black',
                desc: 'Manual malloc/realloc dynamic-array Stack in C11 with O(1) Push, Pop, Peek, underflow guards, and explicit ownership transfers.',
              },
              {
                icon: Layers,
                title: 'Dual Independent Stacks',
                tone: 'bg-action-green text-white',
                desc: 'Separate undo_stack and redo_stack instances inside WASM. New edits after Undo deterministically clear redo_stack inside C.',
              },
              {
                icon: GitBranch,
                title: 'Time Branches',
                tone: 'bg-action-blue text-white',
                desc: 'Fork experimental writing paths from any historical version, compare diffs side-by-side, and switch branches safely.',
              },
              {
                icon: History,
                title: 'Named Checkpoints',
                tone: 'bg-white text-primary-black',
                desc: 'Save named document milestones independently of volatile Undo/Redo Stacks and restore them cleanly anytime.',
              },
              {
                icon: Play,
                title: 'Isolated Replay Mode',
                tone: 'bg-accent-yellow text-primary-black',
                desc: 'Scrub through chronological edit history using temporary C projection stacks without mutating your live document.',
              },
              {
                icon: ShieldCheck,
                title: 'FNV-1a Crash Recovery',
                tone: 'bg-hazard-red text-white',
                desc: 'IndexedDB snapshots + C-computed 64-bit FNV-1a checksums detect interrupted sessions and guard against snapshot corruption.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <BrutalCard key={card.title} className="p-6 flex flex-col justify-between">
                  <div>
                    <div
                      className={`inline-flex h-12 w-12 items-center justify-center border-3 border-primary-black shadow-brutal-sm ${card.tone}`}
                    >
                      <Icon className="h-6 w-6" strokeWidth={2.5} />
                    </div>
                    <h3 className="mt-4 font-display text-xl font-bold uppercase">{card.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{card.desc}</p>
                  </div>
                </BrutalCard>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
