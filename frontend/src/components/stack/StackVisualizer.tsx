import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Database, Layers } from 'lucide-react';
import { BrutalBadge, BrutalCard } from '@/components/ui/BrutalPrimitives';
import type { EditOperationRecord, OperationType, StackSnapshot } from '@/types/smartwrite';
import { cn } from '@/utils/cn';

const OP_TONE: Record<OperationType, 'green' | 'red' | 'yellow' | 'blue' | 'black'> = {
  INSERT: 'green',
  DELETE: 'red',
  REPLACE: 'yellow',
  FORMAT: 'blue',
  PASTE: 'black',
};

function describeOperation(op: EditOperationRecord): string {
  if (op.operation_type === 'FORMAT') {
    try {
      const parsed = JSON.parse(op.after_attributes) as { label?: string };
      if (parsed.label) return parsed.label;
    } catch {
      /* fallback */
    }
    return `Format @ pos ${op.position} (${op.length} chars)`;
  }
  if (op.operation_type === 'INSERT' || op.operation_type === 'PASTE') {
    const preview = op.after_content.replace(/\n/g, '↵').slice(0, 28);
    return `+"${preview}${op.after_content.length > 28 ? '…' : ''}"`;
  }
  if (op.operation_type === 'DELETE') {
    const preview = op.before_content.replace(/\n/g, '↵').slice(0, 28);
    return `-"${preview}${op.before_content.length > 28 ? '…' : ''}"`;
  }
  const prevA = op.before_content.replace(/\n/g, '↵').slice(0, 14);
  const prevB = op.after_content.replace(/\n/g, '↵').slice(0, 14);
  return `"${prevA}" → "${prevB}"`;
}

export const StackTower: React.FC<{
  title: string;
  subtitle: string;
  snapshot: StackSnapshot;
  accent: 'green' | 'blue';
  showDetails?: boolean;
  lastAction?: string;
}> = ({ title, subtitle, snapshot, accent, showDetails = true, lastAction }) => {
  // Display top of stack at the top visually (LIFO order)
  const framesTopDown = [...snapshot.items].reverse();

  return (
    <BrutalCard className="flex flex-col overflow-hidden" shadow="sm">
      <div
        className={cn(
          'flex items-center justify-between border-b-3 border-primary-black px-3 py-2.5',
          accent === 'green' ? 'bg-action-green text-white' : 'bg-action-blue text-white'
        )}
      >
        <div className="flex items-center gap-2">
          {accent === 'green' ? (
            <ArrowUp className="h-4 w-4" strokeWidth={3} />
          ) : (
            <ArrowDown className="h-4 w-4" strokeWidth={3} />
          )}
          <div>
            <h3 className="font-display text-sm font-bold uppercase leading-none">{title}</h3>
            <p className="mt-0.5 text-[11px] opacity-90">{subtitle}</p>
          </div>
        </div>
        <span className="border-2 border-primary-black bg-white px-2 py-0.5 font-mono text-xs font-bold text-primary-black">
          {snapshot.size}/{snapshot.max_capacity || '∞'}
        </span>
      </div>

      <div className="grid grid-cols-4 border-b-3 border-primary-black bg-surface-low px-2 py-1.5 font-mono text-[11px] text-ink dark:bg-[#242424] dark:text-canvas">
        <div>
          <span className="text-ink-muted">TOP:</span> <strong>{snapshot.top}</strong>
        </div>
        <div>
          <span className="text-ink-muted">SIZE:</span> <strong>{snapshot.size}</strong>
        </div>
        <div>
          <span className="text-ink-muted">EMPTY:</span>{' '}
          <strong>{snapshot.is_empty ? '1' : '0'}</strong>
        </div>
        <div>
          <span className="text-ink-muted">FULL:</span>{' '}
          <strong>{snapshot.is_full ? '1' : '0'}</strong>
        </div>
      </div>

      <div className="max-h-[260px] min-h-[140px] overflow-y-auto p-2.5 space-y-2 bg-surface dark:bg-[#1a1a1a]">
        {framesTopDown.length === 0 ? (
          <div className="flex h-[116px] flex-col items-center justify-center border-2 border-dashed border-primary-black/40 p-3 text-center">
            <Layers className="h-5 w-5 text-ink-muted mb-1" />
            <p className="font-display text-xs font-bold uppercase text-ink-muted">
              Stack Empty (top = -1)
            </p>
            <p className="text-[11px] text-ink-muted">isEmpty() === true</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {framesTopDown.map((op, revIdx) => {
              const isTop = revIdx === 0;
              const stackIndex = snapshot.size - 1 - revIdx;
              return (
                <motion.div
                  key={op.operation_id}
                  layout
                  initial={{ opacity: 0, y: -14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 18, scale: 0.95 }}
                  transition={{ duration: 0.16 }}
                  className={cn(
                    'border-2 border-primary-black p-2 transition-colors',
                    isTop
                      ? 'bg-accent-yellow text-primary-black shadow-brutal-sm'
                      : 'bg-white text-ink dark:bg-[#252525] dark:text-canvas dark:border-canvas'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold px-1 border border-primary-black bg-surface-high text-primary-black">
                        [{stackIndex}]
                      </span>
                      <BrutalBadge tone={OP_TONE[op.operation_type]}>
                        {op.operation_type}
                      </BrutalBadge>
                    </div>
                    {isTop && (
                      <span className="border border-primary-black bg-primary-black px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-accent-yellow">
                        TOP →
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 font-mono text-xs font-medium break-all">
                    {describeOperation(op)}
                  </p>

                  {showDetails && (
                    <div className="mt-1 flex items-center justify-between font-mono text-[10px] opacity-80">
                      <span>id:{op.operation_id.slice(0, 10)}</span>
                      <span>
                        pos:{op.position} sel:{op.selection_before_start}→{op.selection_after_start}
                      </span>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {lastAction && (
        <div className="border-t-2 border-primary-black bg-surface-high px-3 py-1 font-mono text-[11px] text-ink">
          Last C Signal: <strong>{lastAction}</strong>
        </div>
      )}
    </BrutalCard>
  );
};

export const DualStackPanel: React.FC<{
  undoStack: StackSnapshot;
  redoStack: StackSnapshot;
  showDetails?: boolean;
  lastAction?: string;
}> = ({ undoStack, redoStack, showDetails = true, lastAction }) => {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between border-3 border-primary-black bg-primary-black px-3 py-2 text-white">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-accent-yellow" />
          <span className="font-display text-xs font-bold uppercase tracking-wider">
            Live C/WASM Stack Memory
          </span>
        </div>
        <span className="font-mono text-[11px] text-accent-yellow">LIFO O(1)</span>
      </div>

      <StackTower
        title="Undo Stack"
        subtitle="C struct: undo_stack"
        snapshot={undoStack}
        accent="green"
        showDetails={showDetails}
        lastAction={lastAction}
      />

      <StackTower
        title="Redo Stack"
        subtitle="C struct: redo_stack"
        snapshot={redoStack}
        accent="blue"
        showDetails={showDetails}
      />
    </div>
  );
};
