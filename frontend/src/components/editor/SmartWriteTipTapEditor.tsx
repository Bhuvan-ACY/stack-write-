import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { Editor, EditorContent, Mark, mergeAttributes, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import { Step } from '@tiptap/pm/transform';
import { TextSelection } from '@tiptap/pm/state';
import type { EditOperationRecord, OperationType, UserSettings } from '@/types/smartwrite';
import type { RecordOperationInput } from '@/services/wasm/stackEngine';

const FontSizeMark = Mark.create({
  name: 'fontSize',
  addAttributes() {
    return {
      size: {
        default: null,
        parseHTML: (element) => element.style.fontSize || null,
        renderHTML: (attributes) => {
          if (!attributes.size) return {};
          return { style: `font-size: ${attributes.size}` };
        },
      },
    };
  },
  parseHTML() {
    return [{ style: 'font-size' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), 0];
  },
});

export interface SmartWriteEditorHandle {
  getEditor: () => Editor | null;
  applyEngineTransition: (
    action: 'UNDO' | 'REDO',
    operation: EditOperationRecord,
    authoritativeText: string
  ) => void;
  replaceDocumentContent: (contentJson: Record<string, unknown>, plainText: string) => void;
}

interface SmartWriteTipTapEditorProps {
  documentId: string;
  branchId: string;
  initialContentJson: Record<string, unknown>;
  settings: UserSettings;
  onRecordOperation: (input: RecordOperationInput, latestJson: Record<string, unknown>, latestText: string) => Promise<boolean>;
  onUndoShortcut: () => void;
  onRedoShortcut: () => void;
  onSaveShortcut: () => void;
  onCursorChange?: (pos: number, selEnd: number, words: number, chars: number) => void;
}

function computeLinearDiff(beforeText: string, afterText: string) {
  let prefix = 0;
  const minLen = Math.min(beforeText.length, afterText.length);
  while (prefix < minLen && beforeText.charCodeAt(prefix) === afterText.charCodeAt(prefix)) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    beforeText.charCodeAt(beforeText.length - 1 - suffix) ===
      afterText.charCodeAt(afterText.length - 1 - suffix)
  ) {
    suffix++;
  }
  return {
    position: prefix,
    beforeContent: beforeText.slice(prefix, beforeText.length - suffix),
    afterContent: afterText.slice(prefix, afterText.length - suffix),
  };
}

function describePmFormatting(stepsJson: Array<Record<string, unknown>>): string {
  for (const s of stepsJson) {
    if (s.stepType === 'addMark' || s.stepType === 'removeMark') {
      const mark = (s.mark as { type?: string; attrs?: Record<string, unknown> } | undefined) ?? {};
      const verb = s.stepType === 'addMark' ? '+Mark' : '-Mark';
      return `${verb}: ${mark.type ?? 'style'}`;
    }
    if (s.stepType === 'setNodeMarkup') {
      const attrs = (s.attrs as Record<string, unknown> | undefined) ?? {};
      if (attrs.level) return `Heading H${attrs.level}`;
      if (attrs.textAlign) return `Align ${attrs.textAlign}`;
      return `Node: ${String(s.type ?? 'block')}`;
    }
  }
  return 'Rich Formatting';
}

export const SmartWriteTipTapEditor = React.forwardRef<
  SmartWriteEditorHandle,
  SmartWriteTipTapEditorProps
>(
  (
    {
      documentId,
      branchId,
      initialContentJson,
      settings,
      onRecordOperation,
      onUndoShortcut,
      onRedoShortcut,
      onSaveShortcut,
      onCursorChange,
    },
    ref
  ) => {
    const isApplyingFromEngineRef = useRef(false);
    const isPasteRef = useRef(false);
    const docIdRef = useRef(documentId);
    const branchIdRef = useRef(branchId);
    docIdRef.current = documentId;
    branchIdRef.current = branchId;

    const undoCbRef = useRef(onUndoShortcut);
    const redoCbRef = useRef(onRedoShortcut);
    const saveCbRef = useRef(onSaveShortcut);
    undoCbRef.current = onUndoShortcut;
    redoCbRef.current = onRedoShortcut;
    saveCbRef.current = onSaveShortcut;

    const editor = useEditor({
      extensions: [
        // MANDATORY: TipTap built-in history is completely disabled!
        StarterKit.configure({
          history: false,
        }),
        Underline,
        TextStyle,
        FontFamily,
        FontSizeMark,
        TextAlign.configure({
          types: ['heading', 'paragraph'],
        }),
      ],
      content: initialContentJson,
      editorProps: {
        attributes: {
          class: 'prose-smartwrite focus:outline-none',
          'data-testid': 'smartwrite-editor-area',
        },
        handlePaste: () => {
          isPasteRef.current = true;
          setTimeout(() => {
            isPasteRef.current = false;
          }, 50);
          return false;
        },
        handleKeyDown: (_view, event) => {
          const mod = event.ctrlKey || event.metaKey;
          if (!mod) return false;
          const key = event.key.toLowerCase();

          // Intercept Undo / Redo BEFORE ProseMirror or browser can handle them natively
          if (key === 'z' && !event.shiftKey) {
            event.preventDefault();
            undoCbRef.current();
            return true;
          }
          if (key === 'y' || (key === 'z' && event.shiftKey)) {
            event.preventDefault();
            redoCbRef.current();
            return true;
          }
          if (key === 's') {
            event.preventDefault();
            saveCbRef.current();
            return true;
          }
          return false;
        },
      },
      onSelectionUpdate: ({ editor: ed }) => {
        if (!onCursorChange) return;
        const text = ed.state.doc.textBetween(0, ed.state.doc.content.size, '\n');
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const from = Math.max(0, ed.state.selection.from - 1);
        const to = Math.max(from, ed.state.selection.to - 1);
        onCursorChange(from, to, words, text.length);
      },
      onTransaction: ({ editor: ed, transaction }) => {
        if (onCursorChange) {
          const text = ed.state.doc.textBetween(0, ed.state.doc.content.size, '\n');
          const words = text.trim() ? text.trim().split(/\s+/).length : 0;
          const from = Math.max(0, ed.state.selection.from - 1);
          const to = Math.max(from, ed.state.selection.to - 1);
          onCursorChange(from, to, words, text.length);
        }

        if (!transaction.docChanged || isApplyingFromEngineRef.current) {
          return;
        }

        const beforeText = transaction.before.textBetween(
          0,
          transaction.before.content.size,
          '\n'
        );
        const afterText = transaction.doc.textBetween(
          0,
          transaction.doc.content.size,
          '\n'
        );
        const diff = computeLinearDiff(beforeText, afterText);

        const stepsForward = transaction.steps.map((s) => s.toJSON() as Record<string, unknown>);
        const stepsInverse: Array<Record<string, unknown>> = [];
        for (let i = transaction.steps.length - 1; i >= 0; i--) {
          const inv = transaction.steps[i].invert(transaction.docs[i]);
          stepsInverse.push(inv.toJSON() as Record<string, unknown>);
        }

        let opType: OperationType = 'INSERT';
        if (isPasteRef.current || transaction.getMeta('paste')) {
          opType = 'PASTE';
        } else if (diff.beforeContent === '' && diff.afterContent === '') {
          opType = 'FORMAT';
        } else if (diff.beforeContent === '' && diff.afterContent.length > 0) {
          opType = 'INSERT';
        } else if (diff.afterContent === '' && diff.beforeContent.length > 0) {
          opType = 'DELETE';
        } else {
          opType = 'REPLACE';
        }

        // Prevent empty no-op transactions
        if (
          opType === 'FORMAT' &&
          stepsForward.length === 0
        ) {
          return;
        }

        const beforeSel = transaction.docs[0]
          ? Math.max(0, Math.min(diff.position, beforeText.length))
          : 0;
        const afterSel = Math.max(0, diff.position + diff.afterContent.length);

        const pmFrom = transaction.selection.from;
        const pmTo = transaction.selection.to;

        const beforeAttrs = JSON.stringify({
          pmSteps: stepsInverse,
          pmSel: { from: pmFrom, to: pmTo },
          label: opType === 'FORMAT' ? describePmFormatting(stepsForward) : opType,
        });
        const afterAttrs = JSON.stringify({
          pmSteps: stepsForward,
          pmSel: { from: pmFrom, to: pmTo },
          label: opType === 'FORMAT' ? describePmFormatting(stepsForward) : opType,
        });

        const opInput: RecordOperationInput = {
          operation_id: `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          operation_type: opType,
          document_id: docIdRef.current,
          branch_id: branchIdRef.current,
          position: diff.position,
          length:
            opType === 'FORMAT'
              ? Math.max(0, Math.abs(pmTo - pmFrom))
              : diff.beforeContent.length,
          before_content: diff.beforeContent,
          after_content: diff.afterContent,
          before_attributes: beforeAttrs,
          after_attributes: afterAttrs,
          selection_before_start: beforeSel,
          selection_before_end: beforeSel + diff.beforeContent.length,
          selection_after_start: afterSel,
          selection_after_end: afterSel,
          timestamp: Date.now(),
          group_id: 'editor',
        };

        const latestJson = ed.getJSON() as Record<string, unknown>;
        void onRecordOperation(opInput, latestJson, afterText).then((accepted) => {
          if (!accepted && !ed.isDestroyed) {
            isApplyingFromEngineRef.current = true;
            try {
              const rollbackTr = ed.state.tr.replaceWith(
                0,
                ed.state.doc.content.size,
                transaction.before.content
              );
              ed.view.dispatch(rollbackTr);
            } finally {
              isApplyingFromEngineRef.current = false;
            }
          }
        });
      },
    });

    useImperativeHandle(
      ref,
      () => ({
        getEditor: () => editor,
        applyEngineTransition: (action, operation, authoritativeText) => {
          if (!editor || editor.isDestroyed) return;
          isApplyingFromEngineRef.current = true;
          try {
            const attrJson =
              action === 'UNDO' ? operation.before_attributes : operation.after_attributes;
            let appliedPmSteps = false;

            if (attrJson && attrJson !== '{}') {
              try {
                const parsed = JSON.parse(attrJson) as {
                  pmSteps?: Array<Record<string, unknown>>;
                };
                if (Array.isArray(parsed.pmSteps) && parsed.pmSteps.length > 0) {
                  let tr = editor.state.tr;
                  for (const stepRaw of parsed.pmSteps) {
                    const step = Step.fromJSON(editor.schema, stepRaw);
                    tr = tr.step(step);
                  }
                  editor.view.dispatch(tr);
                  appliedPmSteps = true;
                }
              } catch {
                appliedPmSteps = false;
              }
            }

            const renderedText = editor.state.doc.textBetween(
              0,
              editor.state.doc.content.size,
              '\n'
            );

            // Reconcile against authoritative C document text if PM steps were missing or diverged
            if (!appliedPmSteps || renderedText !== authoritativeText) {
              const lines = authoritativeText.split('\n');
              editor.commands.setContent(
                {
                  type: 'doc',
                  content: lines.map((line) =>
                    line.length > 0
                      ? { type: 'paragraph', content: [{ type: 'text', text: line }] }
                      : { type: 'paragraph' }
                  ),
                },
                false
              );
            }

            // Restore cursor position from C Engine operation record
            const targetPos =
              action === 'UNDO'
                ? operation.selection_before_start
                : operation.selection_after_start;
            const docSize = editor.state.doc.content.size;
            const clampedPmPos = Math.max(1, Math.min(docSize, targetPos + 1));
            try {
              const selTr = editor.state.tr.setSelection(
                TextSelection.create(editor.state.doc, clampedPmPos)
              );
              editor.view.dispatch(selTr);
            } catch {
              /* ignore selection bounds edge cases on block boundaries */
            }
          } finally {
            isApplyingFromEngineRef.current = false;
          }
        },
        replaceDocumentContent: (contentJson, plainText) => {
          if (!editor || editor.isDestroyed) return;
          isApplyingFromEngineRef.current = true;
          try {
            if (contentJson && Object.keys(contentJson).length > 0) {
              editor.commands.setContent(contentJson, false);
            } else {
              const lines = plainText.split('\n');
              editor.commands.setContent(
                {
                  type: 'doc',
                  content: lines.map((l) =>
                    l ? { type: 'paragraph', content: [{ type: 'text', text: l }] } : { type: 'paragraph' }
                  ),
                },
                false
              );
            }
          } finally {
            isApplyingFromEngineRef.current = false;
          }
        },
      }),
      [editor]
    );

    useEffect(() => {
      return () => {
        editor?.destroy();
      };
    }, [editor]);

    const widthCls =
      settings.editor_width === 'narrow'
        ? 'max-w-2xl'
        : settings.editor_width === 'wide'
        ? 'max-w-5xl'
        : 'max-w-3xl';

    return (
      <div
        className={`mx-auto w-full ${widthCls} border-3 border-primary-black bg-white p-6 sm:p-10 shadow-brutal-md dark:bg-[#1b1b1b] dark:border-canvas`}
        style={{
          fontFamily: settings.font_family,
          fontSize: `${settings.font_size}px`,
          lineHeight: settings.line_spacing,
        }}
      >
        <EditorContent editor={editor} />
      </div>
    );
  }
);

SmartWriteTipTapEditor.displayName = 'SmartWriteTipTapEditor';
