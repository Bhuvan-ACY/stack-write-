import React from 'react';
import type { Editor } from '@tiptap/react';
import {
  Undo2,
  Redo2,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Save,
  BookmarkPlus,
  GitBranch,
  Download,
  Printer,
  Trash2,
} from 'lucide-react';
import { cn } from '@/utils/cn';

interface EditorToolbarProps {
  editor: Editor | null;
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onCreateCheckpoint: () => void;
  onCreateBranch: () => void;
  onExportTxt: () => void;
  onExportJson: () => void;
  onPrintPdf: () => void;
  onClearStacks: () => void;
}

const ToolBtn: React.FC<{
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  tone?: 'default' | 'green' | 'blue' | 'yellow' | 'red';
}> = ({ active, disabled, onClick, title, children, tone = 'default' }) => {
  const toneCls =
    tone === 'green'
      ? 'bg-action-green text-white hover:bg-[#1f8a38]'
      : tone === 'blue'
      ? 'bg-action-blue text-white hover:bg-[#0044cc]'
      : tone === 'yellow'
      ? 'bg-accent-yellow text-primary-black hover:bg-[#ffd633]'
      : tone === 'red'
      ? 'bg-hazard-red text-white hover:bg-[#c52d21]'
      : active
      ? 'bg-accent-yellow text-primary-black'
      : 'bg-white text-primary-black hover:bg-accent-yellow/50';

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1 border-2 border-primary-black px-2 py-1 font-display text-xs font-bold uppercase transition-transform active:translate-x-[1px] active:translate-y-[1px] disabled:bg-surface-highest disabled:text-ink-muted disabled:border-[#747878] disabled:cursor-not-allowed',
        toneCls
      )}
    >
      {children}
    </button>
  );
};

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  editor,
  canUndo,
  canRedo,
  undoCount,
  redoCount,
  onUndo,
  onRedo,
  onSave,
  onCreateCheckpoint,
  onCreateBranch,
  onExportTxt,
  onExportJson,
  onPrintPdf,
  onClearStacks,
}) => {
  return (
    <div className="border-b-3 border-primary-black bg-surface-low p-2.5 dark:bg-[#222222] dark:border-canvas no-print">
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Authoritative C Undo / Redo */}
        <div className="flex items-center gap-1 pr-2 border-r-3 border-primary-black">
          <ToolBtn
            tone="green"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo via C/WASM Stack (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" strokeWidth={2.75} />
            <span className="hidden sm:inline">Undo</span>
            <span className="border border-primary-black bg-white px-1 font-mono text-[10px] text-primary-black">
              {undoCount}
            </span>
          </ToolBtn>
          <ToolBtn
            tone="blue"
            disabled={!canRedo}
            onClick={onRedo}
            title="Redo via C/WASM Stack (Ctrl+Y / Ctrl+Shift+Z)"
          >
            <Redo2 className="h-4 w-4" strokeWidth={2.75} />
            <span className="hidden sm:inline">Redo</span>
            <span className="border border-primary-black bg-white px-1 font-mono text-[10px] text-primary-black">
              {redoCount}
            </span>
          </ToolBtn>
        </div>

        {/* Inline Marks */}
        <div className="flex items-center gap-1 pr-2 border-r-3 border-primary-black">
          <ToolBtn
            active={editor?.isActive('bold')}
            onClick={() => editor?.chain().focus().toggleBold().run()}
            title="Bold (Ctrl+B)"
          >
            <Bold className="h-4 w-4" strokeWidth={2.75} />
          </ToolBtn>
          <ToolBtn
            active={editor?.isActive('italic')}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            title="Italic (Ctrl+I)"
          >
            <Italic className="h-4 w-4" strokeWidth={2.75} />
          </ToolBtn>
          <ToolBtn
            active={editor?.isActive('underline')}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            title="Underline (Ctrl+U)"
          >
            <Underline className="h-4 w-4" strokeWidth={2.75} />
          </ToolBtn>
        </div>

        {/* Headings & Paragraph */}
        <div className="flex items-center gap-1 pr-2 border-r-3 border-primary-black">
          <ToolBtn
            active={editor?.isActive('paragraph')}
            onClick={() => editor?.chain().focus().setParagraph().run()}
            title="Paragraph"
          >
            P
          </ToolBtn>
          <ToolBtn
            active={editor?.isActive('heading', { level: 1 })}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
            title="Heading 1"
          >
            H1
          </ToolBtn>
          <ToolBtn
            active={editor?.isActive('heading', { level: 2 })}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
            title="Heading 2"
          >
            H2
          </ToolBtn>
          <ToolBtn
            active={editor?.isActive('heading', { level: 3 })}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
            title="Heading 3"
          >
            H3
          </ToolBtn>
        </div>

        {/* Lists & Alignment */}
        <div className="flex items-center gap-1 pr-2 border-r-3 border-primary-black">
          <ToolBtn
            active={editor?.isActive('bulletList')}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            title="Bullet List"
          >
            <List className="h-4 w-4" strokeWidth={2.5} />
          </ToolBtn>
          <ToolBtn
            active={editor?.isActive('orderedList')}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            title="Numbered List"
          >
            <ListOrdered className="h-4 w-4" strokeWidth={2.5} />
          </ToolBtn>
          <ToolBtn
            active={editor?.isActive({ textAlign: 'left' })}
            onClick={() => editor?.chain().focus().setTextAlign('left').run()}
            title="Align Left"
          >
            <AlignLeft className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn
            active={editor?.isActive({ textAlign: 'center' })}
            onClick={() => editor?.chain().focus().setTextAlign('center').run()}
            title="Align Center"
          >
            <AlignCenter className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn
            active={editor?.isActive({ textAlign: 'right' })}
            onClick={() => editor?.chain().focus().setTextAlign('right').run()}
            title="Align Right"
          >
            <AlignRight className="h-4 w-4" />
          </ToolBtn>
        </div>

        {/* Font Size */}
        <div className="flex items-center gap-1 pr-2 border-r-3 border-primary-black">
          <select
            aria-label="Selection Font Size"
            defaultValue="16px"
            onChange={(e) => {
              const size = e.target.value;
              if (!editor) return;
              if (size === 'default') {
                editor.chain().focus().unsetMark('fontSize').run();
              } else {
                editor.chain().focus().setMark('fontSize', { size }).run();
              }
            }}
            className="h-[38px] border-2 border-primary-black bg-white px-2 font-display text-xs font-bold uppercase text-primary-black focus:outline-none focus:border-action-blue"
          >
            <option value="default">Size: Auto</option>
            <option value="14px">14px</option>
            <option value="16px">16px</option>
            <option value="18px">18px</option>
            <option value="22px">22px</option>
            <option value="28px">28px</option>
          </select>
        </div>

        {/* Version, Save, Export */}
        <div className="flex flex-wrap items-center gap-1">
          <ToolBtn tone="yellow" onClick={onCreateCheckpoint} title="Create Named Checkpoint">
            <BookmarkPlus className="h-4 w-4" />
            <span className="hidden md:inline">Checkpoint</span>
          </ToolBtn>
          <ToolBtn onClick={onCreateBranch} title="Create Time Branch">
            <GitBranch className="h-4 w-4" />
            <span className="hidden md:inline">Branch</span>
          </ToolBtn>
          <ToolBtn tone="green" onClick={onSave} title="Save Document (Ctrl+S)">
            <Save className="h-4 w-4" />
            <span className="hidden sm:inline">Save</span>
          </ToolBtn>
          <ToolBtn onClick={onExportTxt} title="Export as TXT">
            <Download className="h-4 w-4" />
            <span className="hidden lg:inline">TXT</span>
          </ToolBtn>
          <ToolBtn onClick={onExportJson} title="Export as JSON">
            <span className="font-mono text-[11px]">JSON</span>
          </ToolBtn>
          <ToolBtn onClick={onPrintPdf} title="Print / Export PDF">
            <Printer className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn tone="red" onClick={onClearStacks} title="Clear Active C Stacks">
            <Trash2 className="h-4 w-4" />
          </ToolBtn>
        </div>
      </div>
    </div>
  );
};
