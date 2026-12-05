import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Cpu,
  GitBranch,
  History as HistoryIcon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
} from 'lucide-react';
import {
  BrutalAlert,
  BrutalBadge,
  BrutalButton,
  BrutalCard,
  BrutalInput,
  BrutalModal,
} from '@/components/ui/BrutalPrimitives';
import {
  SmartWriteTipTapEditor,
  type SmartWriteEditorHandle,
} from '@/components/editor/SmartWriteTipTapEditor';
import { EditorToolbar } from '@/components/toolbar/EditorToolbar';
import { DualStackPanel } from '@/components/stack/StackVisualizer';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/context/ToastContext';
import { stackEngine, type RecordOperationInput } from '@/services/wasm/stackEngine';
import {
  buildTipTapJsonFromPlainText,
  ensureStarterDocument,
  exportDocumentAsJson,
  exportDocumentAsTxt,
  getDocument,
  saveDocument,
} from '@/services/documentService';
import {
  createBranch,
  createCheckpoint,
  listBranches,
  listCheckpoints,
  saveBranchHistory,
  updateBranchSnapshot,
} from '@/services/historyService';
import {
  markSessionCleanExit,
  saveRecoverySnapshot,
} from '@/services/recoveryService';
import type {
  DocumentBranch,
  DocumentCheckpoint,
  HistoryLogEntry,
  SmartWriteDocument,
  StackSnapshot,
} from '@/types/smartwrite';

const EMPTY_STACK: StackSnapshot = {
  name: 'stack',
  top: -1,
  size: 0,
  capacity: 16,
  max_capacity: 512,
  is_empty: true,
  is_full: false,
  items: [],
};

export const EditorPage: React.FC = () => {
  const { docId } = useParams<{ docId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { settings } = useSettings();
  const { pushToast } = useToast();

  const editorHandleRef = useRef<SmartWriteEditorHandle | null>(null);
  const sessionIdRef = useRef<string>(crypto.randomUUID());
  const dirtyRef = useRef(false);

  const [doc, setDoc] = useState<SmartWriteDocument | null>(null);
  const [branches, setBranches] = useState<DocumentBranch[]>([]);
  const [checkpoints, setCheckpoints] = useState<DocumentCheckpoint[]>([]);
  const [timeline, setTimeline] = useState<HistoryLogEntry[]>([]);

  const [undoStack, setUndoStack] = useState<StackSnapshot>(EMPTY_STACK);
  const [redoStack, setRedoStack] = useState<StackSnapshot>(EMPTY_STACK);
  const [lastSignal, setLastSignal] = useState<string>('WASM Ready');
  const [docVersion, setDocVersion] = useState<number>(0);

  const [wasmReady, setWasmReady] = useState(false);
  const [wasmError, setWasmError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'dirty' | 'saving'>('saved');

  const [cursorInfo, setCursorInfo] = useState({ pos: 0, selEnd: 0, words: 0, chars: 0 });
  const [leftOpen, setLeftOpen] = useState(true);

  const [titleDraft, setTitleDraft] = useState('');
  const [cpModalOpen, setCpModalOpen] = useState(false);
  const [cpName, setCpName] = useState('');
  const [cpDesc, setCpDesc] = useState('');

  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [branchName, setBranchName] = useState('');

  const docRef = useRef<SmartWriteDocument | null>(null);
  docRef.current = doc;

  const syncFromEngine = useCallback(async () => {
    const snap = await stackEngine.getSnapshot();
    setUndoStack(snap.undoStack);
    setRedoStack(snap.redoStack);
    setDocVersion(snap.document.version);
    const hist = await stackEngine.getHistory();
    setTimeline(hist);
    if (docRef.current) {
      await saveBranchHistory(
        docRef.current.id,
        docRef.current.user_id,
        docRef.current.active_branch_key,
        hist
      );
    }
  }, []);

  // Load document & initialize C/WASM engine
  useEffect(() => {
    let active = true;
    async function init() {
      if (!user) return;
      try {
        let target: SmartWriteDocument | null = null;
        if (docId) {
          target = await getDocument(docId);
        }
        if (!target) {
          const docs = await ensureStarterDocument(user.id);
          target = docs[0];
          if (!docId && target) {
            navigate(`/editor/${target.id}`, { replace: true });
          }
        }
        if (!target || !active) return;

        setDoc(target);
        setTitleDraft(target.title);

        const [bs, cps] = await Promise.all([
          listBranches(target.id),
          listCheckpoints(target.id),
        ]);
        if (!active) return;
        setBranches(bs);
        setCheckpoints(cps);

        await stackEngine.ensureReady();
        await stackEngine.configure({
          maxCapacity: settings.stack_max_capacity,
          groupingIntervalMs: settings.grouping_interval_ms,
        });
        await stackEngine.resetDocument(
          target.id,
          target.active_branch_key,
          target.content_text
        );
        await syncFromEngine();

        if (!active) return;
        setWasmReady(true);
        setWasmError(null);

        const words = target.content_text.trim()
          ? target.content_text.trim().split(/\s+/).length
          : 0;
        setCursorInfo({ pos: 0, selEnd: 0, words, chars: target.content_text.length });

        await saveRecoverySnapshot({
          sessionId: sessionIdRef.current,
          documentId: target.id,
          documentTitle: target.title,
          branchKey: target.active_branch_key,
          contentText: target.content_text,
          contentJson: target.content_json,
          opCount: 0,
          lastSavedAt: target.last_saved_at,
          status: 'active',
        });
      } catch (err) {
        if (active) {
          setWasmError(err instanceof Error ? err.message : 'WASM initialization error');
        }
      }
    }

    void init();

    return () => {
      active = false;
      if (docRef.current) {
        void markSessionCleanExit(docRef.current.id, sessionIdRef.current);
      }
    };
  }, [docId, user?.id]);

  // Update C grouping / capacity settings dynamically
  useEffect(() => {
    if (!wasmReady) return;
    void stackEngine.configure({
      maxCapacity: settings.stack_max_capacity,
      groupingIntervalMs: settings.grouping_interval_ms,
    });
  }, [wasmReady, settings.stack_max_capacity, settings.grouping_interval_ms]);

  const handleSave = useCallback(async () => {
    const current = docRef.current;
    if (!current) return;
    setSaveState('saving');
    const saved = await saveDocument({
      ...current,
      title: titleDraft.trim() || current.title,
    });
    setDoc(saved);
    await updateBranchSnapshot(
      saved.id,
      saved.active_branch_key,
      saved.content_text,
      saved.content_json,
      timeline.length
    );
    dirtyRef.current = false;
    setSaveState('saved');
    pushToast({ title: 'Document Saved', description: saved.title, tone: 'success' });
  }, [titleDraft, timeline.length, pushToast]);

  // Autosave interval + Recovery snapshot heartbeat
  useEffect(() => {
    if (!doc || !wasmReady) return;

    const autoTimer = setInterval(() => {
      if (dirtyRef.current && docRef.current) {
        void saveDocument(docRef.current).then((saved) => {
          setDoc(saved);
          dirtyRef.current = false;
          setSaveState('saved');
        });
      }
    }, Math.max(3, settings.autosave_interval_sec) * 1000);

    const recTimer = setInterval(() => {
      if (docRef.current) {
        void saveRecoverySnapshot({
          sessionId: sessionIdRef.current,
          documentId: docRef.current.id,
          documentTitle: docRef.current.title,
          branchKey: docRef.current.active_branch_key,
          contentText: docRef.current.content_text,
          contentJson: docRef.current.content_json,
          opCount: timeline.length,
          lastSavedAt: docRef.current.last_saved_at,
          status: 'active',
        });
      }
    }, Math.max(2, settings.recovery_interval_sec) * 1000);

    const handleBeforeUnload = () => {
      if (dirtyRef.current && docRef.current) {
        void saveRecoverySnapshot({
          sessionId: sessionIdRef.current,
          documentId: docRef.current.id,
          documentTitle: docRef.current.title,
          branchKey: docRef.current.active_branch_key,
          contentText: docRef.current.content_text,
          contentJson: docRef.current.content_json,
          opCount: timeline.length,
          lastSavedAt: docRef.current.last_saved_at,
          status: 'interrupted',
        });
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      clearInterval(autoTimer);
      clearInterval(recTimer);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [doc?.id, wasmReady, settings.autosave_interval_sec, settings.recovery_interval_sec, timeline.length]);

  const handleRecordOperation = useCallback(
    async (
      input: RecordOperationInput,
      latestJson: Record<string, unknown>,
      latestText: string
    ): Promise<boolean> => {
      if (!wasmReady) return false;
      const outcome = await stackEngine.recordOperation(input);
      if (!outcome.ok) {
        pushToast({
          title: 'C Engine Rejected Edit',
          description: outcome.message,
          tone: 'error',
        });
        setLastSignal(`ERR (${outcome.code}): ${outcome.message}`);
        return false;
      }

      setUndoStack(outcome.undoStack);
      setRedoStack(outcome.redoStack);
      setLastSignal(`PUSH → Undo Stack (${input.operation_type})`);
      if (outcome.transition) {
        setDocVersion(outcome.transition.document.version);
      }

      dirtyRef.current = true;
      setSaveState('dirty');

      setDoc((prev) =>
        prev
          ? {
              ...prev,
              content_text: latestText,
              content_json: latestJson,
              total_operations: prev.total_operations + 1,
            }
          : prev
      );

      const hist = await stackEngine.getHistory();
      setTimeline(hist);
      if (docRef.current) {
        await saveBranchHistory(
          docRef.current.id,
          docRef.current.user_id,
          docRef.current.active_branch_key,
          hist
        );
        await saveRecoverySnapshot({
          sessionId: sessionIdRef.current,
          documentId: docRef.current.id,
          documentTitle: docRef.current.title,
          branchKey: docRef.current.active_branch_key,
          contentText: latestText,
          contentJson: latestJson,
          opCount: hist.length,
          lastSavedAt: docRef.current.last_saved_at,
          status: 'active',
        });
      }
      return true;
    },
    [wasmReady, pushToast]
  );

  const handleUndo = useCallback(async () => {
    if (!wasmReady) return;
    const outcome = await stackEngine.undo();
    if (!outcome.ok || !outcome.transition || !outcome.transition.operation) {
      setLastSignal(outcome.message);
      pushToast({ title: 'Undo Unavailable', description: outcome.message, tone: 'warning' });
      return;
    }

    editorHandleRef.current?.applyEngineTransition(
      'UNDO',
      outcome.transition.operation,
      outcome.transition.document.text
    );

    const ed = editorHandleRef.current?.getEditor();
    const updatedJson = (ed?.getJSON() as Record<string, unknown> | undefined) ??
      buildTipTapJsonFromPlainText(outcome.transition.document.text);

    setUndoStack(outcome.undoStack);
    setRedoStack(outcome.redoStack);
    setDocVersion(outcome.transition.document.version);
    setLastSignal(`POP Undo → PUSH Redo (${outcome.transition.operation.operation_type})`);

    dirtyRef.current = true;
    setSaveState('dirty');
    setDoc((prev) =>
      prev
        ? {
            ...prev,
            content_text: outcome.transition!.document.text,
            content_json: updatedJson,
            total_undos: prev.total_undos + 1,
          }
        : prev
    );

    const hist = await stackEngine.getHistory();
    setTimeline(hist);
  }, [wasmReady, pushToast]);

  const handleRedo = useCallback(async () => {
    if (!wasmReady) return;
    const outcome = await stackEngine.redo();
    if (!outcome.ok || !outcome.transition || !outcome.transition.operation) {
      setLastSignal(outcome.message);
      pushToast({ title: 'Redo Unavailable', description: outcome.message, tone: 'warning' });
      return;
    }

    editorHandleRef.current?.applyEngineTransition(
      'REDO',
      outcome.transition.operation,
      outcome.transition.document.text
    );

    const ed = editorHandleRef.current?.getEditor();
    const updatedJson = (ed?.getJSON() as Record<string, unknown> | undefined) ??
      buildTipTapJsonFromPlainText(outcome.transition.document.text);

    setUndoStack(outcome.undoStack);
    setRedoStack(outcome.redoStack);
    setDocVersion(outcome.transition.document.version);
    setLastSignal(`POP Redo → PUSH Undo (${outcome.transition.operation.operation_type})`);

    dirtyRef.current = true;
    setSaveState('dirty');
    setDoc((prev) =>
      prev
        ? {
            ...prev,
            content_text: outcome.transition!.document.text,
            content_json: updatedJson,
            total_redos: prev.total_redos + 1,
          }
        : prev
    );

    const hist = await stackEngine.getHistory();
    setTimeline(hist);
  }, [wasmReady, pushToast]);

  const handleClearStacks = async () => {
    await stackEngine.clearHistory();
    await syncFromEngine();
    setLastSignal('CLEAR Undo & Redo Stacks');
    pushToast({ title: 'C Stacks Cleared', tone: 'warning' });
  };

  const handleCreateCheckpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc) return;
    const ed = editorHandleRef.current?.getEditor();
    const json = (ed?.getJSON() as Record<string, unknown> | undefined) ?? doc.content_json;
    const cp = await createCheckpoint({
      documentId: doc.id,
      userId: doc.user_id,
      branchKey: doc.active_branch_key,
      name: cpName || `Checkpoint v${docVersion}`,
      description: cpDesc,
      versionNumber: docVersion,
      snapshotText: doc.content_text,
      snapshotJson: json,
    });
    setCheckpoints((prev) => [cp, ...prev]);
    setCpModalOpen(false);
    setCpName('');
    setCpDesc('');
    pushToast({ title: 'Checkpoint Saved', description: cp.name, tone: 'success' });
  };

  const handleRestoreCheckpoint = async (cp: DocumentCheckpoint) => {
    if (!doc) return;
    await stackEngine.resetDocument(doc.id, doc.active_branch_key, cp.snapshot_text);
    editorHandleRef.current?.replaceDocumentContent(cp.snapshot_json, cp.snapshot_text);
    const saved = await saveDocument({
      ...doc,
      content_text: cp.snapshot_text,
      content_json: cp.snapshot_json,
    });
    setDoc(saved);
    await syncFromEngine();
    setLastSignal(`RESTORE CP "${cp.name}"`);
    pushToast({ title: 'Checkpoint Restored', description: cp.name, tone: 'info' });
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc) return;
    await updateBranchSnapshot(
      doc.id,
      doc.active_branch_key,
      doc.content_text,
      doc.content_json,
      timeline.length
    );
    const created = await createBranch({
      documentId: doc.id,
      userId: doc.user_id,
      branchName: branchName || `Branch ${branches.length + 1}`,
      parentBranchKey: doc.active_branch_key,
      parentVersion: docVersion,
      snapshotText: doc.content_text,
      snapshotJson: doc.content_json,
    });
    setBranches((prev) => [...prev, created]);
    const saved = await saveDocument({ ...doc, active_branch_key: created.branch_key });
    setDoc(saved);
    await stackEngine.resetDocument(saved.id, created.branch_key, created.snapshot_text);
    await syncFromEngine();
    setBranchModalOpen(false);
    setBranchName('');
    pushToast({
      title: 'Branch Created & Activated',
      description: created.branch_name,
      tone: 'success',
    });
  };

  const handleSwitchBranch = async (targetBranchKey: string) => {
    if (!doc || targetBranchKey === doc.active_branch_key) return;
    await updateBranchSnapshot(
      doc.id,
      doc.active_branch_key,
      doc.content_text,
      doc.content_json,
      timeline.length
    );
    const target = branches.find((b) => b.branch_key === targetBranchKey);
    if (!target) return;

    await stackEngine.resetDocument(doc.id, target.branch_key, target.snapshot_text);
    editorHandleRef.current?.replaceDocumentContent(target.snapshot_json, target.snapshot_text);
    const saved = await saveDocument({
      ...doc,
      active_branch_key: target.branch_key,
      content_text: target.snapshot_text,
      content_json: target.snapshot_json,
    });
    setDoc(saved);
    await syncFromEngine();
    setLastSignal(`SWITCH BRANCH → ${target.branch_name}`);
    pushToast({ title: 'Switched Branch', description: target.branch_name, tone: 'info' });
  };

  if (!doc) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <BrutalCard className="p-8 text-center">
          <p className="font-display text-lg font-bold uppercase">Loading SmartWrite Workspace...</p>
        </BrutalCard>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[calc(100vh-132px)]">
      {/* Editor Top Sub-Header */}
      <div className="border-b-3 border-primary-black bg-white px-4 py-2.5 dark:bg-[#1e1e1e] no-print">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setLeftOpen((v) => !v)}
              aria-label="Toggle Left History Drawer"
              className="border-2 border-primary-black bg-surface-low p-2 hover:bg-accent-yellow"
            >
              {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            </button>

            <input
              aria-label="Document Title"
              value={titleDraft}
              onChange={(e) => {
                setTitleDraft(e.target.value);
                dirtyRef.current = true;
                setSaveState('dirty');
              }}
              onBlur={() => void handleSave()}
              className="border-b-3 border-primary-black bg-transparent px-1 py-0.5 font-display text-lg font-bold uppercase focus:outline-none focus:border-action-blue max-w-[260px] sm:max-w-sm"
            />

            <div className="flex items-center gap-1.5">
              <GitBranch className="h-4 w-4 text-action-blue" />
              <select
                aria-label="Active Time Branch"
                value={doc.active_branch_key}
                onChange={(e) => void handleSwitchBranch(e.target.value)}
                className="border-2 border-primary-black bg-accent-yellow px-2 py-1 font-display text-xs font-bold uppercase text-primary-black"
              >
                {branches.map((b) => (
                  <option key={b.branch_key} value={b.branch_key}>
                    {b.branch_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <BrutalBadge tone={saveState === 'saved' ? 'green' : saveState === 'saving' ? 'blue' : 'yellow'}>
              <CheckCircle2 className="h-3 w-3" />
              {saveState === 'saved' ? 'Saved' : saveState === 'saving' ? 'Saving...' : 'Unsaved Edits'}
            </BrutalBadge>

            <BrutalBadge tone={wasmReady ? 'black' : 'red'}>
              <Cpu className="h-3 w-3" />
              {wasmReady ? `WASM v${docVersion}` : 'WASM Offline'}
            </BrutalBadge>

            <Link to={`/history/${doc.id}`}>
              <BrutalButton size="sm" variant="outline">
                <HistoryIcon className="h-3.5 w-3.5" />
                Full History / Replay
              </BrutalButton>
            </Link>
          </div>
        </div>
      </div>

      {wasmError && (
        <div className="p-4">
          <BrutalAlert tone="error" title="WASM Bridge Error" description={wasmError} />
        </div>
      )}

      {/* Formatting Toolbar */}
      <EditorToolbar
        editor={editorHandleRef.current?.getEditor() ?? null}
        canUndo={!undoStack.is_empty}
        canRedo={!redoStack.is_empty}
        undoCount={undoStack.size}
        redoCount={redoStack.size}
        onUndo={() => void handleUndo()}
        onRedo={() => void handleRedo()}
        onSave={() => void handleSave()}
        onCreateCheckpoint={() => setCpModalOpen(true)}
        onCreateBranch={() => setBranchModalOpen(true)}
        onExportTxt={() => exportDocumentAsTxt(doc)}
        onExportJson={() => exportDocumentAsJson(doc)}
        onPrintPdf={() => window.print()}
        onClearStacks={() => void handleClearStacks()}
      />

      {/* Three-Pane Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Panel: Checkpoints, Branches & Timeline */}
        {leftOpen && (
          <aside className="lg:col-span-3 border-b-3 lg:border-b-0 lg:border-r-3 border-primary-black bg-surface-low p-4 space-y-5 dark:bg-[#1b1b1b] no-print">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Bookmark className="h-3.5 w-3.5 text-action-blue" />
                  Named Checkpoints ({checkpoints.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setCpModalOpen(true)}
                  className="border border-primary-black bg-accent-yellow px-1.5 py-0.5 font-display text-[10px] font-bold uppercase"
                >
                  + New
                </button>
              </div>
              <div className="space-y-2 max-h-[180px] overflow-y-auto">
                {checkpoints.length === 0 ? (
                  <p className="text-xs text-ink-muted border-2 border-dashed border-primary-black/30 p-2">
                    No checkpoints yet.
                  </p>
                ) : (
                  checkpoints.map((cp) => (
                    <div
                      key={cp.id}
                      className="border-2 border-primary-black bg-white p-2 flex items-center justify-between gap-2 dark:bg-[#242424]"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold uppercase truncate">{cp.name}</p>
                        <p className="font-mono text-[10px] text-ink-muted">
                          v{cp.version_number} • {new Date(cp.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        title="Restore checkpoint"
                        onClick={() => void handleRestoreCheckpoint(cp)}
                        className="border-2 border-primary-black bg-action-green px-2 py-1 font-display text-[10px] font-bold uppercase text-white hover:bg-[#1f8a38]"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h2 className="font-display text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mb-2">
                <Clock className="h-3.5 w-3.5 text-action-green" />
                Live C Timeline ({timeline.length})
              </h2>
              <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
                {[...timeline].reverse().slice(0, 20).map((entry) => (
                  <div
                    key={entry.sequence_number}
                    className="border-2 border-primary-black bg-white px-2.5 py-1.5 text-xs dark:bg-[#242424]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold">
                        #{entry.sequence_number} {entry.action_kind}
                      </span>
                      <span className="font-mono text-[10px] text-ink-muted">
                        {entry.operation?.operation_type ?? ''}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] truncate text-ink-muted">{entry.summary}</p>
                  </div>
                ))}
                {timeline.length === 0 && (
                  <p className="text-xs text-ink-muted border-2 border-dashed border-primary-black/30 p-2">
                    Start typing to stream operations through C/WASM.
                  </p>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* Center Rich-Text Editing Area */}
        <section
          className={`${
            leftOpen ? 'lg:col-span-6' : 'lg:col-span-8'
          } p-4 sm:p-6 lg:p-8 bg-canvas brutal-grid-bg overflow-y-auto dark:bg-[#141414]`}
        >
          <SmartWriteTipTapEditor
            key={`${doc.id}:${doc.active_branch_key}`}
            ref={editorHandleRef}
            documentId={doc.id}
            branchId={doc.active_branch_key}
            initialContentJson={doc.content_json}
            settings={settings}
            onRecordOperation={handleRecordOperation}
            onUndoShortcut={() => void handleUndo()}
            onRedoShortcut={() => void handleRedo()}
            onSaveShortcut={() => void handleSave()}
            onCursorChange={(pos, selEnd, words, chars) =>
              setCursorInfo({ pos, selEnd, words, chars })
            }
          />
        </section>

        {/* Right Panel: Real-time C Undo & Redo Stack Visualization */}
        <aside
          className={`${
            leftOpen ? 'lg:col-span-3' : 'lg:col-span-4'
          } border-t-3 lg:border-t-0 lg:border-l-3 border-primary-black bg-surface-low p-4 overflow-y-auto dark:bg-[#1b1b1b] no-print`}
        >
          <DualStackPanel
            undoStack={undoStack}
            redoStack={redoStack}
            showDetails={settings.show_stack_details}
            lastAction={lastSignal}
          />
        </aside>
      </div>

      {/* Bottom Status Bar */}
      <footer className="border-t-3 border-primary-black bg-primary-black px-4 py-2 text-white font-mono text-xs flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-4">
          <span>WORDS: {cursorInfo.words}</span>
          <span>CHARS: {cursorInfo.chars}</span>
          <span>
            CURSOR: {cursorInfo.pos}
            {cursorInfo.selEnd !== cursorInfo.pos ? `..${cursorInfo.selEnd}` : ''}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-accent-yellow">
          <span>TIPTAP HISTORY: DISABLED</span>
          <span>
            GROUPING: {settings.grouping_interval_ms === 0 ? 'OFF (1:1)' : `${settings.grouping_interval_ms}ms`}
          </span>
        </div>
      </footer>

      {/* Create Checkpoint Modal */}
      <BrutalModal
        open={cpModalOpen}
        onClose={() => setCpModalOpen(false)}
        title="Create Named Checkpoint"
      >
        <form onSubmit={handleCreateCheckpoint} className="space-y-4">
          <BrutalInput
            label="Checkpoint Name"
            required
            value={cpName}
            onChange={(e) => setCpName(e.target.value)}
            placeholder="e.g. First Draft Complete"
          />
          <BrutalInput
            label="Description"
            value={cpDesc}
            onChange={(e) => setCpDesc(e.target.value)}
            placeholder="Notes about this milestone..."
          />
          <div className="flex justify-end gap-2">
            <BrutalButton type="button" variant="outline" onClick={() => setCpModalOpen(false)}>
              Cancel
            </BrutalButton>
            <BrutalButton type="submit" variant="yellow">
              Save Checkpoint
            </BrutalButton>
          </div>
        </form>
      </BrutalModal>

      {/* Create Branch Modal */}
      <BrutalModal
        open={branchModalOpen}
        onClose={() => setBranchModalOpen(false)}
        title="Create Time Branch"
      >
        <form onSubmit={handleCreateBranch} className="space-y-4">
          <p className="text-xs text-ink-muted">
            Forks a new independent branch from <strong>{doc.active_branch_key}</strong> without
            altering the parent branch.
          </p>
          <BrutalInput
            label="Branch Name"
            required
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            placeholder="e.g. Alternative Conclusion"
          />
          <div className="flex justify-end gap-2">
            <BrutalButton type="button" variant="outline" onClick={() => setBranchModalOpen(false)}>
              Cancel
            </BrutalButton>
            <BrutalButton type="submit" variant="blue">
              Create &amp; Switch Branch
            </BrutalButton>
          </div>
        </form>
      </BrutalModal>
    </div>
  );
};
