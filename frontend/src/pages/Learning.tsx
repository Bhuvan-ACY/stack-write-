import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Code2, Cpu, Gauge, Layers, RotateCcw, RotateCw } from 'lucide-react';
import { BrutalBadge, BrutalButton, BrutalCard } from '@/components/ui/BrutalPrimitives';

const MODULES = [
  {
    id: 'intro',
    title: '1. Introduction to Data Structures',
    badge: 'Foundation',
    icon: BookOpen,
    summary:
      'Data structures organize memory so algorithms can insert, query, and mutate state efficiently with predictable time and space bounds.',
    points: [
      'Linear structures (Arrays, Linked Lists, Stacks, Queues) model sequential relationships.',
      'In text editors, every user action must be stored in exact reverse chronological order.',
      'Choosing a contiguous dynamic array Stack gives cache-friendly O(1) Push and Pop.',
    ],
  },
  {
    id: 'lifo',
    title: '2. Stack & the LIFO Principle',
    badge: 'Core DSA',
    icon: Layers,
    summary:
      'LIFO (Last In, First Out) means the newest element pushed onto the Stack is always the first element popped off.',
    points: [
      'Push A -> Push B -> Push C yields top = 2 pointing at C.',
      'Pop removes C first, exposing B, then A.',
      'An empty Stack maintains top = -1 and size = 0; calling Pop triggers Underflow.',
    ],
  },
  {
    id: 'ops',
    title: '3. Stack Operations',
    badge: 'API',
    icon: Cpu,
    summary:
      'SmartWrite implements Push, Pop, Peek, isEmpty, isFull, Size, and Clear manually in c-engine/src/stack.c.',
    points: [
      'Push(op): Grows capacity 2x up to max_capacity, inserts at items[size++].',
      'Pop(&out): Transfers EditOperation* ownership out in O(1) without freeing payload.',
      'Peek(): Returns const EditOperation* at items[size - 1] without mutating top.',
      'Clear(): Iterates 0..size-1 calling operation_destroy() in O(n) to prevent leaks.',
    ],
  },
  {
    id: 'undo',
    title: '4. Authoritative Undo Algorithm',
    badge: 'Algorithm',
    icon: RotateCcw,
    summary:
      'Undo reverses the latest edit atomically in C before transferring the operation pointer from undo_stack to redo_stack.',
    points: [
      '1. Check stack_is_empty(&undo_stack) -> return SW_ERR_STACK_EMPTY (-4).',
      '2. Peek top operation and validate doc_can_apply_inverse(doc, op).',
      '3. Pre-allocate redo_stack capacity BEFORE mutating document text.',
      '4. Apply inverse (remove inserted text, reinsert deleted text, restore spans & cursor).',
      '5. Pop pointer from undo_stack and push exact pointer onto redo_stack in O(1).',
    ],
  },
  {
    id: 'redo',
    title: '5. Redo & New-Edit Clearing Rule',
    badge: 'Mandatory Rule',
    icon: RotateCw,
    summary:
      'Redo reapplies an undone operation and moves its pointer back to undo_stack. A new edit after Undo MUST clear redo_stack.',
    points: [
      'Example: Insert A, B, C -> Undo C -> Document is AB, Redo=[C].',
      'Now Insert D -> Document becomes ABD, Undo=[A, B, D], Redo=[].',
      'Clearing Redo happens inside C (undo_record_edit), never in JavaScript.',
    ],
  },
  {
    id: 'c-code',
    title: '6. C Source Implementation',
    badge: 'C11',
    icon: Code2,
    summary:
      'Exact C implementation compiled with -std=c11 -Wall -Wextra -Werror and verified with zero active heap leaks.',
    code: `int undo_execute(DocumentState *doc, Stack *undo_stack, Stack *redo_stack, const EditOperation **out_op) {
    if (stack_is_empty(undo_stack)) return SW_ERR_STACK_EMPTY;
    const EditOperation *top_op = stack_peek(undo_stack);
    int rc = doc_can_apply_inverse(doc, top_op);
    if (rc != SW_OK) return rc;

    rc = stack_ensure_capacity_for_push(redo_stack);
    if (rc != SW_OK) return rc;

    rc = doc_apply_inverse(doc, top_op);
    if (rc != SW_OK) return rc;

    EditOperation *popped = NULL;
    stack_pop(undo_stack, &popped);
    stack_push(redo_stack, popped);
    if (out_op) *out_op = popped;
    return SW_OK;
}`,
  },
  {
    id: 'wasm',
    title: '7. WebAssembly & Memory Ownership',
    badge: 'Emscripten',
    icon: Cpu,
    summary:
      'Emscripten compiles c-engine/src/*.c into smartwrite.js and smartwrite.wasm (~47 KB). JS never touches raw internal Stack arrays.',
    points: [
      'All exported getters returning char* allocate in C WASM heap.',
      'TypeScript reads strings via UTF8ToString(ptr) and calls _engine_free_string(ptr) in finally {}.',
      'TipTap built-in history is disabled (history: false); Ctrl+Z/Y invoke WASM directly.',
    ],
  },
  {
    id: 'complexity',
    title: '8. Time & Space Complexity',
    badge: 'Big-O',
    icon: Gauge,
    summary:
      'SmartWrite explicitly separates O(1) Stack pointer operations from O(N) document string splicing.',
    table: [
      ['stack_push', 'O(1) amortized', 'Doubles array capacity on growth'],
      ['stack_pop / stack_peek', 'O(1)', 'Direct index at top'],
      ['stack_is_empty / is_full', 'O(1)', 'Integer comparison'],
      ['stack_clear', 'O(k)', 'Frees k EditOperation records'],
      ['Stack-to-Stack Undo Move', 'O(1)', 'Pointer ownership transfer'],
      ['Document Buffer Splice', 'O(n)', 'memmove tail bytes in C buffer'],
    ],
  },
];

export const LearningPage: React.FC = () => {
  const [activeId, setActiveId] = useState(MODULES[0].id);
  const active = MODULES.find((m) => m.id === activeId) ?? MODULES[0];
  const Icon = active.icon;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <BrutalBadge tone="green">DSA Learning Center</BrutalBadge>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold uppercase">
            How C Stacks Power SmartWrite
          </h1>
        </div>
        <Link to="/stack-lab">
          <BrutalButton variant="yellow">Launch Stack Lab</BrutalButton>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2">
          {MODULES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveId(m.id)}
              className={`w-full text-left border-3 border-primary-black p-3.5 transition-colors ${
                m.id === activeId
                  ? 'bg-accent-yellow text-primary-black shadow-brutal-sm'
                  : 'bg-white text-ink hover:bg-surface-high dark:bg-[#222222] dark:text-canvas'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold uppercase">{m.title}</span>
                <span className="border border-primary-black bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-black">
                  {m.badge}
                </span>
              </div>
            </button>
          ))}
        </div>

        <BrutalCard className="lg:col-span-8 p-6 sm:p-8 space-y-5 bg-white dark:bg-[#1e1e1e]">
          <div className="flex items-center gap-3 border-b-3 border-primary-black pb-4">
            <span className="flex h-11 w-11 items-center justify-center border-3 border-primary-black bg-action-blue text-white">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <BrutalBadge tone="yellow">{active.badge}</BrutalBadge>
              <h2 className="mt-1 font-display text-2xl font-bold uppercase">{active.title}</h2>
            </div>
          </div>

          <p className="text-base leading-relaxed">{active.summary}</p>

          {active.points && (
            <ul className="space-y-2.5">
              {active.points.map((pt) => (
                <li
                  key={pt}
                  className="border-2 border-primary-black bg-surface-low p-3 font-sans text-sm dark:bg-[#252525]"
                >
                  {pt}
                </li>
              ))}
            </ul>
          )}

          {active.code && (
            <pre className="border-3 border-primary-black bg-primary-black p-4 font-mono text-xs text-accent-yellow overflow-x-auto leading-relaxed">
              {active.code}
            </pre>
          )}

          {active.table && (
            <div className="overflow-x-auto border-3 border-primary-black">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-highest border-b-3 border-primary-black font-display text-xs font-bold uppercase">
                  <tr>
                    <th className="p-3">Operation</th>
                    <th className="p-3">Complexity</th>
                    <th className="p-3">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {active.table.map(([op, cmp, note]) => (
                    <tr key={op} className="border-b-2 border-primary-black font-mono text-xs">
                      <td className="p-3 font-bold">{op}</td>
                      <td className="p-3">
                        <BrutalBadge tone="yellow">{cmp}</BrutalBadge>
                      </td>
                      <td className="p-3 font-sans">{note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </BrutalCard>
      </div>
    </div>
  );
};
