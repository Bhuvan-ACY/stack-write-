import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Cpu, Layers, ShieldCheck } from 'lucide-react';
import { BrutalBadge, BrutalButton, BrutalCard, BrutalInput } from '@/components/ui/BrutalPrimitives';

export const AboutPage: React.FC = () => (
  <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-8 space-y-8">
    <BrutalBadge tone="yellow">About SmartWrite</BrutalBadge>
    <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase">
      Where Data Structures Power Real Editing.
    </h1>
    <BrutalCard className="p-6 sm:p-8 space-y-4">
      <p className="text-base leading-relaxed">
        Conventional browser editors rely on built-in `contentEditable` or framework history arrays.
        SmartWrite replaces opaque editor history with an explicit, verifiable <strong>C11 Stack Engine</strong>{' '}
        compiled via Emscripten into a ~47 KB WebAssembly binary.
      </p>
      <p className="text-base leading-relaxed text-ink-muted">
        Every keystroke, deletion, replacement, paste, and formatting command is captured from TipTap
        (with native history disabled), validated in C, applied atomically to C&apos;s document state,
        and moved between independent <code>undo_stack</code> and <code>redo_stack</code> pointers in O(1) time.
      </p>
      <div className="pt-2 flex flex-wrap gap-3">
        <Link to="/register">
          <BrutalButton variant="green">Start Writing</BrutalButton>
        </Link>
        <Link to="/stack-lab">
          <BrutalButton variant="yellow">Try Stack Lab</BrutalButton>
        </Link>
      </div>
    </BrutalCard>
  </div>
);

export const FeaturesPage: React.FC = () => (
  <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-8 space-y-8">
    <BrutalBadge tone="blue">Complete Feature Matrix</BrutalBadge>
    <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase">Built for Reliability &amp; Clarity</h1>
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {[
        {
          title: 'Rich-Text TipTap Workspace',
          items: ['Bold, Italic, Underline', 'H1–H3 Headings & Lists', 'Text Alignment & Font Sizing', 'TXT / JSON / PDF Print Export'],
        },
        {
          title: 'Authoritative C/WASM Engine',
          items: ['Two independent C Stacks', 'O(1) Push / Pop / Peek', 'Dynamic capacity doubling', 'Atomic rollback on invalid operations'],
        },
        {
          title: 'Version & Replay History',
          items: ['Chronological operation log', 'Time Branches with diff compare', 'Named Checkpoints & Favorites', 'Non-mutating Replay scrubber'],
        },
        {
          title: 'Crash Recovery & Persistence',
          items: ['IndexedDB local autosave', 'C FNV-1a checksum integrity', 'Interrupted session detection', 'Optional Supabase PostgreSQL sync'],
        },
      ].map((block) => (
        <BrutalCard key={block.title} className="p-6">
          <h2 className="font-display text-xl font-bold uppercase">{block.title}</h2>
          <ul className="mt-4 space-y-2">
            {block.items.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-action-green shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </BrutalCard>
      ))}
    </div>
  </div>
);

export const HowItWorksPage: React.FC = () => (
  <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-8 space-y-8">
    <BrutalBadge tone="green">Pipeline Walkthrough</BrutalBadge>
    <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase">How SmartWrite Works</h1>
    <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
      {[
        { step: '01', title: 'Capture', body: 'TipTap transaction hooks compute exact linear diff & ProseMirror step deltas with native history disabled.' },
        { step: '02', title: 'Bridge', body: 'TypeScript serializes an EditOperation JSON payload across the Emscripten WASM boundary.' },
        { step: '03', title: 'Execute C', body: 'C validates bounds, updates DocumentState, clears redo_stack on new edits, and pushes onto undo_stack.' },
        { step: '04', title: 'Visualize', body: 'React reads live Stack JSON from C memory and animates LIFO towers with zero duplicated stack logic.' },
      ].map((s) => (
        <BrutalCard key={s.step} className="p-5">
          <span className="inline-block border-2 border-primary-black bg-accent-yellow px-2 py-0.5 font-mono text-sm font-bold text-primary-black">
            STEP {s.step}
          </span>
          <h3 className="mt-3 font-display text-xl font-bold uppercase">{s.title}</h3>
          <p className="mt-2 text-sm text-ink-muted">{s.body}</p>
        </BrutalCard>
      ))}
    </div>
  </div>
);

export const StackGuidePage: React.FC = () => (
  <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-8 space-y-8">
    <BrutalBadge tone="yellow">DSA Fundamentals</BrutalBadge>
    <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase">
      The Stack Data Structure (LIFO)
    </h1>
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <BrutalCard className="p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-action-blue" />
          <h2 className="font-display text-xl font-bold uppercase">Last In, First Out</h2>
        </div>
        <p className="text-sm text-ink-muted">
          Because users undo their most recent edit first, a Stack is the ideal structure.
          Undo pops from <code>undo_stack</code>, applies the inverse edit, and pushes that same
          operation pointer onto <code>redo_stack</code>.
        </p>
        <pre className="border-2 border-primary-black bg-primary-black p-3 font-mono text-xs text-accent-yellow overflow-x-auto">
{`typedef struct {
    EditOperation **items;
    int top;
    size_t size;
    size_t capacity;
    size_t max_capacity;
} Stack;`}
        </pre>
      </BrutalCard>

      <BrutalCard className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-action-green" />
          <h2 className="font-display text-xl font-bold uppercase">Core Operations</h2>
        </div>
        <div className="space-y-2 font-mono text-xs">
          {[
            ['Push(op)', 'O(1) amortized', 'Appends frame at top + 1'],
            ['Pop()', 'O(1)', 'Removes top frame & transfers ownership'],
            ['Peek()', 'O(1)', 'Reads top frame without mutation'],
            ['isEmpty()', 'O(1)', 'Checks size == 0'],
            ['isFull()', 'O(1)', 'Checks size >= max_capacity'],
            ['Clear()', 'O(n)', 'Frees all EditOperation heap payloads'],
          ].map(([op, cmp, desc]) => (
            <div key={op} className="flex items-center justify-between border-2 border-primary-black bg-surface-low px-3 py-2">
              <strong>{op}</strong>
              <span className="text-ink-muted hidden sm:inline">{desc}</span>
              <span className="border border-primary-black bg-accent-yellow px-1.5 py-0.5 text-primary-black font-bold">
                {cmp}
              </span>
            </div>
          ))}
        </div>
        <Link to="/stack-lab" className="inline-block">
          <BrutalButton variant="blue" size="sm">
            Experiment in Stack Lab <ArrowRight className="h-4 w-4" />
          </BrutalButton>
        </Link>
      </BrutalCard>
    </div>
  </div>
);

export const ContactPage: React.FC = () => {
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');

  return (
    <div className="mx-auto max-w-[780px] px-4 py-12 sm:px-8 space-y-6">
      <BrutalBadge tone="black">Help &amp; Support</BrutalBadge>
      <h1 className="font-display text-4xl font-bold uppercase">Contact SmartWrite Support</h1>
      <BrutalCard className="p-6">
        {sent ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-action-green">
              <ShieldCheck className="h-6 w-6" />
              <h2 className="font-display text-xl font-bold uppercase">Inquiry Recorded</h2>
            </div>
            <p className="text-sm text-ink-muted">
              Thank you, {name || 'Author'}. Your support note has been logged locally.
            </p>
            <BrutalButton variant="outline" size="sm" onClick={() => setSent(false)}>
              Send Another Message
            </BrutalButton>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
          >
            <BrutalInput
              label="Your Name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ada Lovelace"
            />
            <BrutalInput
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ada@example.com"
            />
            <div className="flex flex-col gap-1.5">
              <label className="font-display text-xs font-bold uppercase tracking-wider">
                Message
              </label>
              <textarea
                required
                rows={4}
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                placeholder="Ask about C Stack engine, WASM setup, or recovery..."
                className="w-full border-3 border-primary-black border-b-4 bg-white p-3 font-sans text-sm focus:outline-none focus:border-b-action-blue"
              />
            </div>
            <BrutalButton type="submit" variant="blue">
              Submit Message
            </BrutalButton>
          </form>
        )}
      </BrutalCard>
    </div>
  );
};
