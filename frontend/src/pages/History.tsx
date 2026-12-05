import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  History as HistoryIcon,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import {
  BrutalBadge,
  BrutalButton,
  BrutalCard,
  BrutalEmptyState,
  BrutalInput,
  BrutalModal,
} from '@/components/ui/BrutalPrimitives';
import { DualStackPanel } from '@/components/stack/StackVisualizer';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  buildTipTapJsonFromPlainText,
  ensureStarterDocument,
  saveDocument,
} from '@/services/documentService';
import {
  createBranch,
  createCheckpoint,
  deleteBranch,
  deleteCheckpoint,
  listBranches,
  listCheckpoints,
  loadBranchHistory,
  renameBranch,
  toggleCheckpointFavorite,
} from '@/services/historyService';
import { stackEngine } from '@/services/wasm/stackEngine';
import type {
  DocumentBranch,
  DocumentCheckpoint,
  HistoryLogEntry,
  OperationType,
  ReplayProjection,
  SmartWriteDocument,
} from '@/types/smartwrite';

export const HistoryPage: React.FC = () => {
  const { docId } = useParams<{ docId?: string }>();
  const { user } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [docs, setDocs] = useState<SmartWriteDocument[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [tab, setTab] = useState<'history' | 'branches' | 'checkpoints' | 'replay'>('history');

  const [branches, setBranches] = useState<DocumentBranch[]>([]);
  const [checkpoints, setCheckpoints] = useState<DocumentCheckpoint[]>([]);
  const [historyEntries, setHistoryEntries] = useState<HistoryLogEntry[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [opFilter, setOpFilter] = useState<OperationType | 'ALL'>('ALL');

  // Branch compare
  const [branchA, setBranchA] = useState('main');
  const [branchB, setBranchB] = useState('main');
  const [newBranchName, setNewBranchName] = useState('');
  const [renameTargetBranch, setRenameTargetBranch] = useState<DocumentBranch | null>(null);
  const [renameBranchInput, setRenameBranchInput] = useState('');

  // Checkpoints
  const [newCpName, setNewCpName] = useState('');
  const [newCpDesc, setNewCpDesc] = useState('');
  const [previewCp, setPreviewCp] = useState<DocumentCheckpoint | null>(null);
  const [compareCpA, setCompareCpA] = useState<string>('');
  const [compareCpB, setCompareCpB] = useState<string>('');

  // Replay Mode (isolated C/WASM projection)
  const [replayIndex, setReplayIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [projection, setProjection] = useState<ReplayProjection | null>(null);

  const selectedDoc = useMemo(
    () => docs.find((d) => d.id === selectedDocId) ?? null,
    [docs, selectedDocId]
  );

  const loadDocData = async (targetDoc: SmartWriteDocument) => {
    const [bs, cps, hist] = await Promise.all([
      listBranches(targetDoc.id),
      listCheckpoints(targetDoc.id),
      loadBranchHistory(targetDoc.id, targetDoc.active_branch_key),
    ]);
    setBranches(bs);
    setCheckpoints(cps);
    setHistoryEntries(hist);
    setBranchA(bs[0]?.branch_key ?? 'main');
    setBranchB(bs[1]?.branch_key ?? bs[0]?.branch_key ?? 'main');
    setCompareCpA(cps[0]?.id ?? '');
    setCompareCpB(cps[1]?.id ?? cps[0]?.id ?? '');
    setReplayIndex(hist.length > 0 ? 0 : -1);
  };

  useEffect(() => {
    if (!user) return;
    ensureStarterDocument(user.id).then((list) => {
      setDocs(list);
      const initial = (docId && list.find((d) => d.id === docId)) || list[0];
      if (initial) {
        setSelectedDocId(initial.id);
        void loadDocData(initial);
      }
    });
  }, [user?.id, docId]);

  const handleSelectDoc = (id: string) => {
    setSelectedDocId(id);
    const found = docs.find((d) => d.id === id);
    if (found) void loadDocData(found);
  };

  const filteredHistory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return historyEntries.filter((e) => {
      if (opFilter !== 'ALL' && e.operation?.operation_type !== opFilter) return false;
      if (q) {
        const hay = `${e.summary} ${e.action_kind} ${e.operation?.after_content ?? ''} ${e.operation?.before_content ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [historyEntries, searchTerm, opFilter]);

  // Isolated Replay computation using temporary C/WASM DocumentState + Stacks
  useEffect(() => {
    if (tab !== 'replay' || !selectedDoc) return;
    let active = true;

    async function computeReplay() {
      await stackEngine.ensureReady();
      // Reset temp replay via C history engine by seeding current branch history in WASM
      await stackEngine.resetDocument(selectedDoc!.id, selectedDoc!.active_branch_key, '');
      for (const entry of historyEntries) {
        if (entry.action_kind === 'EDIT' && entry.operation) {
          await stackEngine.recordOperation({
            ...entry.operation,
          });
        } else if (entry.action_kind === 'UNDO') {
          await stackEngine.undo();
        } else if (entry.action_kind === 'REDO') {
          await stackEngine.redo();
        }
      }
      const proj = await stackEngine.replayProject('', replayIndex);
      if (active) setProjection(proj);
    }

    if (historyEntries.length > 0 && replayIndex >= -1) {
      void computeReplay();
    } else {
      setProjection(null);
    }
    return () => {
      active = false;
    };
  }, [tab, replayIndex, selectedDoc?.id, historyEntries]);

  useEffect(() => {
    if (!isPlaying || historyEntries.length === 0) return;
    const ms = Math.max(150, Math.round(900 / speed));
    const timer = setInterval(() => {
      setReplayIndex((prev) => {
        if (prev >= historyEntries.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, ms);
    return () => clearInterval(timer);
  }, [isPlaying, speed, historyEntries.length]);

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc) return;
    await createBranch({
      documentId: selectedDoc.id,
      userId: selectedDoc.user_id,
      branchName: newBranchName || `Branch ${branches.length + 1}`,
      parentBranchKey: selectedDoc.active_branch_key,
      parentVersion: historyEntries.length,
      snapshotText: selectedDoc.content_text,
      snapshotJson: selectedDoc.content_json,
    });
    setNewBranchName('');
    pushToast({ title: 'Branch Created', tone: 'success' });
    await loadDocData(selectedDoc);
  };

  const handleSwitchBranch = async (branch: DocumentBranch) => {
    if (!selectedDoc) return;
    const saved = await saveDocument({
      ...selectedDoc,
      active_branch_key: branch.branch_key,
      content_text: branch.snapshot_text,
      content_json: branch.snapshot_json,
    });
    setDocs((prev) => prev.map((d) => (d.id === saved.id ? saved : d)));
    pushToast({ title: 'Active Branch Switched', description: branch.branch_name, tone: 'info' });
    await loadDocData(saved);
  };

  const handleDeleteBranch = async (branch: DocumentBranch) => {
    if (!selectedDoc) return;
    try {
      await deleteBranch(selectedDoc.id, branch.branch_key);
      pushToast({ title: 'Branch Deleted', description: branch.branch_name, tone: 'warning' });
      await loadDocData(selectedDoc);
    } catch (err) {
      pushToast({
        title: 'Cannot Delete Branch',
        description: err instanceof Error ? err.message : 'Restricted',
        tone: 'error',
      });
    }
  };

  const handleCreateCheckpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc) return;
    await createCheckpoint({
      documentId: selectedDoc.id,
      userId: selectedDoc.user_id,
      branchKey: selectedDoc.active_branch_key,
      name: newCpName || `Checkpoint #${checkpoints.length + 1}`,
      description: newCpDesc,
      versionNumber: historyEntries.length,
      snapshotText: selectedDoc.content_text,
      snapshotJson: selectedDoc.content_json,
    });
    setNewCpName('');
    setNewCpDesc('');
    pushToast({ title: 'Checkpoint Saved', tone: 'success' });
    await loadDocData(selectedDoc);
  };

  const handleRestoreCheckpoint = async (cp: DocumentCheckpoint) => {
    if (!selectedDoc) return;
    const saved = await saveDocument({
      ...selectedDoc,
      content_text: cp.snapshot_text,
      content_json:
        cp.snapshot_json && Object.keys(cp.snapshot_json).length > 0
          ? cp.snapshot_json
          : buildTipTapJsonFromPlainText(cp.snapshot_text),
    });
    setDocs((prev) => prev.map((d) => (d.id === saved.id ? saved : d)));
    pushToast({ title: 'Checkpoint Restored', description: cp.name, tone: 'success' });
    navigate(`/editor/${saved.id}`);
  };

  const branchObjA = branches.find((b) => b.branch_key === branchA);
  const branchObjB = branches.find((b) => b.branch_key === branchB);
  const cpObjA = checkpoints.find((c) => c.id === compareCpA);
  const cpObjB = checkpoints.find((c) => c.id === compareCpB);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <BrutalBadge tone="blue">Version &amp; Time Control</BrutalBadge>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold uppercase">
            History, Branches &amp; Replay
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select document"
            value={selectedDocId}
            onChange={(e) => handleSelectDoc(e.target.value)}
            className="border-3 border-primary-black bg-white px-3 py-2 font-display text-xs font-bold uppercase text-primary-black"
          >
            {docs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
          {selectedDoc && (
            <Link to={`/editor/${selectedDoc.id}`}>
              <BrutalButton variant="green" size="sm">
                Open Editor
              </BrutalButton>
            </Link>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'history', label: 'Complete History', icon: HistoryIcon },
          { id: 'branches', label: 'Time Branches', icon: GitBranch },
          { id: 'checkpoints', label: 'Named Checkpoints', icon: Bookmark },
          { id: 'replay', label: 'Replay Mode', icon: Play },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 border-3 border-primary-black px-4 py-2.5 font-display text-xs font-bold uppercase ${
                tab === t.id
                  ? 'bg-accent-yellow text-primary-black shadow-brutal-sm'
                  : 'bg-white text-ink hover:bg-surface-high'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Complete Chronological History */}
      {tab === 'history' && (
        <BrutalCard className="p-5 space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end justify-between">
            <div className="flex-1 max-w-sm">
              <BrutalInput
                label="Search History"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter content or action..."
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'INSERT', 'DELETE', 'REPLACE', 'FORMAT', 'PASTE'] as const).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setOpFilter(op)}
                  className={`border-2 border-primary-black px-2.5 py-1.5 font-display text-xs font-bold uppercase ${
                    opFilter === op ? 'bg-accent-yellow text-primary-black' : 'bg-white text-ink'
                  }`}
                >
                  {op}
                </button>
              ))}
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <BrutalEmptyState
              title="No Chronological History Recorded Yet"
              description="Open this document in the SmartWrite Editor and make edits to populate its chronological C operation log."
              action={
                selectedDoc && (
                  <Link to={`/editor/${selectedDoc.id}`}>
                    <BrutalButton variant="green">Edit Document</BrutalButton>
                  </Link>
                )
              }
            />
          ) : (
            <div className="overflow-x-auto border-3 border-primary-black">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-highest border-b-3 border-primary-black font-display text-xs font-bold uppercase">
                  <tr>
                    <th className="p-3">Seq</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Delta Preview</th>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Replay</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((entry, idx) => (
                    <tr
                      key={entry.sequence_number}
                      className="border-b-2 border-primary-black hover:bg-accent-yellow/50 font-mono text-xs"
                    >
                      <td className="p-3 font-bold">#{entry.sequence_number}</td>
                      <td className="p-3">
                        <BrutalBadge tone={entry.action_kind === 'UNDO' ? 'red' : entry.action_kind === 'REDO' ? 'blue' : 'green'}>
                          {entry.action_kind}
                        </BrutalBadge>
                      </td>
                      <td className="p-3">{entry.operation?.operation_type ?? '—'}</td>
                      <td className="p-3 max-w-xs truncate">
                        {entry.operation
                          ? `pos:${entry.operation.position} "${entry.operation.before_content}" → "${entry.operation.after_content}"`
                          : entry.summary}
                      </td>
                      <td className="p-3">
                        {entry.recorded_at ? new Date(entry.recorded_at).toLocaleTimeString() : '—'}
                      </td>
                      <td className="p-3">
                        <BrutalButton
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setReplayIndex(idx);
                            setTab('replay');
                          }}
                        >
                          Replay Here
                        </BrutalButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </BrutalCard>
      )}

      {/* TAB 2: Time Branches */}
      {tab === 'branches' && (
        <div className="space-y-6">
          <BrutalCard className="p-5">
            <h2 className="font-display text-lg font-bold uppercase mb-3">Fork New Time Branch</h2>
            <form onSubmit={handleCreateBranch} className="flex flex-col sm:flex-row gap-3 sm:items-end">
              <div className="flex-1">
                <BrutalInput
                  label="Branch Name"
                  required
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="e.g. Concise Abstract Draft"
                />
              </div>
              <BrutalButton type="submit" variant="blue">
                <GitBranch className="h-4 w-4" />
                Create Branch
              </BrutalButton>
            </form>
          </BrutalCard>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {branches.map((b) => {
              const isActive = selectedDoc?.active_branch_key === b.branch_key;
              return (
                <BrutalCard key={b.id} className="p-5 space-y-3 bg-white dark:bg-[#222222]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BrutalBadge tone={isActive ? 'yellow' : 'neutral'}>
                        {isActive ? 'ACTIVE' : b.branch_key}
                      </BrutalBadge>
                      <h3 className="font-display text-lg font-bold uppercase">{b.branch_name}</h3>
                    </div>
                  </div>
                  <p className="text-xs font-mono text-ink-muted">
                    Parent: {b.parent_branch_key ?? 'root'} (v{b.parent_version}) • Updated:{' '}
                    {new Date(b.updated_at).toLocaleString()}
                  </p>
                  <p className="border-2 border-primary-black bg-canvas p-2.5 text-xs line-clamp-3 dark:bg-[#2b2b2b]">
                    {b.snapshot_text || '(empty branch)'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <BrutalButton
                      size="sm"
                      variant={isActive ? 'outline' : 'green'}
                      disabled={isActive}
                      onClick={() => void handleSwitchBranch(b)}
                    >
                      {isActive ? 'Current Branch' : 'Switch To Branch'}
                    </BrutalButton>
                    <BrutalButton
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setRenameTargetBranch(b);
                        setRenameBranchInput(b.branch_name);
                      }}
                    >
                      Rename
                    </BrutalButton>
                    {b.branch_key !== 'main' && !isActive && (
                      <BrutalButton size="sm" variant="red" onClick={() => void handleDeleteBranch(b)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </BrutalButton>
                    )}
                  </div>
                </BrutalCard>
              );
            })}
          </div>

          {branches.length >= 2 && (
            <BrutalCard className="p-5 space-y-4">
              <h2 className="font-display text-lg font-bold uppercase">Compare Branches</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <select
                  aria-label="Branch A"
                  value={branchA}
                  onChange={(e) => setBranchA(e.target.value)}
                  className="border-3 border-primary-black bg-white p-2 font-display text-xs font-bold uppercase text-primary-black"
                >
                  {branches.map((b) => (
                    <option key={b.branch_key} value={b.branch_key}>
                      {b.branch_name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Branch B"
                  value={branchB}
                  onChange={(e) => setBranchB(e.target.value)}
                  className="border-3 border-primary-black bg-white p-2 font-display text-xs font-bold uppercase text-primary-black"
                >
                  {branches.map((b) => (
                    <option key={b.branch_key} value={b.branch_key}>
                      {b.branch_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="border-3 border-primary-black bg-surface-low p-3">
                  <p className="font-display text-xs font-bold uppercase mb-2">{branchObjA?.branch_name}</p>
                  <pre className="whitespace-pre-wrap font-mono text-xs">{branchObjA?.snapshot_text}</pre>
                </div>
                <div className="border-3 border-primary-black bg-surface-low p-3">
                  <p className="font-display text-xs font-bold uppercase mb-2">{branchObjB?.branch_name}</p>
                  <pre className="whitespace-pre-wrap font-mono text-xs">{branchObjB?.snapshot_text}</pre>
                </div>
              </div>
            </BrutalCard>
          )}
        </div>
      )}

      {/* TAB 3: Named Checkpoints */}
      {tab === 'checkpoints' && (
        <div className="space-y-6">
          <BrutalCard className="p-5">
            <h2 className="font-display text-lg font-bold uppercase mb-3">Save Named Checkpoint</h2>
            <form onSubmit={handleCreateCheckpoint} className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
              <BrutalInput
                label="Checkpoint Name"
                required
                value={newCpName}
                onChange={(e) => setNewCpName(e.target.value)}
                placeholder="e.g. Peer Review Ready"
              />
              <BrutalInput
                label="Description"
                value={newCpDesc}
                onChange={(e) => setNewCpDesc(e.target.value)}
                placeholder="Summary of changes"
              />
              <BrutalButton type="submit" variant="yellow">
                <Bookmark className="h-4 w-4" />
                Save Checkpoint
              </BrutalButton>
            </form>
          </BrutalCard>

          {checkpoints.length === 0 ? (
            <BrutalEmptyState
              title="No Named Checkpoints Yet"
              description="Checkpoints capture permanent document milestones independently of your active Undo/Redo Stacks."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {checkpoints.map((cp) => (
                <BrutalCard key={cp.id} className="p-5 space-y-3 bg-white dark:bg-[#222222]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <BrutalBadge tone="yellow">v{cp.version_number}</BrutalBadge>
                      <h3 className="mt-2 font-display text-lg font-bold uppercase">{cp.name}</h3>
                      {cp.description && <p className="text-xs text-ink-muted">{cp.description}</p>}
                    </div>
                    <button
                      type="button"
                      aria-label="Toggle favorite checkpoint"
                      onClick={() =>
                        void toggleCheckpointFavorite(cp.id).then(() => selectedDoc && loadDocData(selectedDoc))
                      }
                      className={`border-2 border-primary-black p-1.5 ${
                        cp.is_favorite ? 'bg-accent-yellow' : 'bg-white'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${cp.is_favorite ? 'fill-primary-black' : ''}`} />
                    </button>
                  </div>
                  <p className="border-2 border-primary-black bg-canvas p-2.5 text-xs line-clamp-2 dark:bg-[#2a2a2a]">
                    {cp.snapshot_text || '(empty snapshot)'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <BrutalButton size="sm" variant="green" onClick={() => void handleRestoreCheckpoint(cp)}>
                      <RotateCcw className="h-3.5 w-3.5" /> Restore
                    </BrutalButton>
                    <BrutalButton size="sm" variant="outline" onClick={() => setPreviewCp(cp)}>
                      Preview
                    </BrutalButton>
                    <BrutalButton
                      size="sm"
                      variant="red"
                      onClick={() =>
                        void deleteCheckpoint(cp.id).then(() => selectedDoc && loadDocData(selectedDoc))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </BrutalButton>
                  </div>
                </BrutalCard>
              ))}
            </div>
          )}

          {checkpoints.length >= 2 && (
            <BrutalCard className="p-5 space-y-4">
              <h2 className="font-display text-lg font-bold uppercase">Compare Checkpoints</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <select
                  aria-label="Checkpoint A"
                  value={compareCpA}
                  onChange={(e) => setCompareCpA(e.target.value)}
                  className="border-3 border-primary-black bg-white p-2 font-display text-xs font-bold uppercase text-primary-black"
                >
                  {checkpoints.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Checkpoint B"
                  value={compareCpB}
                  onChange={(e) => setCompareCpB(e.target.value)}
                  className="border-3 border-primary-black bg-white p-2 font-display text-xs font-bold uppercase text-primary-black"
                >
                  {checkpoints.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="border-3 border-primary-black bg-surface-low p-3">
                  <p className="font-display text-xs font-bold uppercase mb-1">{cpObjA?.name}</p>
                  <pre className="whitespace-pre-wrap font-mono text-xs">{cpObjA?.snapshot_text}</pre>
                </div>
                <div className="border-3 border-primary-black bg-surface-low p-3">
                  <p className="font-display text-xs font-bold uppercase mb-1">{cpObjB?.name}</p>
                  <pre className="whitespace-pre-wrap font-mono text-xs">{cpObjB?.snapshot_text}</pre>
                </div>
              </div>
            </BrutalCard>
          )}
        </div>
      )}

      {/* TAB 4: Isolated Replay Mode */}
      {tab === 'replay' && (
        <div className="space-y-6">
          <BrutalCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <BrutalBadge tone="yellow">Isolated C Projection</BrutalBadge>
                <h2 className="mt-1 font-display text-xl font-bold uppercase">
                  Operation-by-Operation Replay
                </h2>
                <p className="text-xs text-ink-muted">
                  Executes inside temporary C DocumentState &amp; Stacks without altering your live document.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <BrutalButton
                  size="sm"
                  variant="outline"
                  disabled={replayIndex <= -1}
                  onClick={() => {
                    setIsPlaying(false);
                    setReplayIndex((i) => Math.max(-1, i - 1));
                  }}
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </BrutalButton>
                <BrutalButton
                  size="sm"
                  variant={isPlaying ? 'red' : 'green'}
                  disabled={historyEntries.length === 0}
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPlaying ? 'Pause' : 'Play'}
                </BrutalButton>
                <BrutalButton
                  size="sm"
                  variant="outline"
                  disabled={replayIndex >= historyEntries.length - 1}
                  onClick={() => {
                    setIsPlaying(false);
                    setReplayIndex((i) => Math.min(historyEntries.length - 1, i + 1));
                  }}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </BrutalButton>
                <select
                  aria-label="Playback Speed"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="border-3 border-primary-black bg-white px-2 py-1.5 font-display text-xs font-bold uppercase text-primary-black"
                >
                  <option value={0.5}>0.5x</option>
                  <option value={1}>1x</option>
                  <option value={2}>2x</option>
                  <option value={4}>4x</option>
                </select>
              </div>
            </div>

            {historyEntries.length > 0 ? (
              <div className="space-y-2">
                <input
                  type="range"
                  aria-label="Replay Timeline Slider"
                  min={-1}
                  max={historyEntries.length - 1}
                  value={replayIndex}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setReplayIndex(Number(e.target.value));
                  }}
                  className="w-full accent-action-blue"
                />
                <div className="flex justify-between font-mono text-xs text-ink-muted">
                  <span>
                    Operation {replayIndex + 1} / {historyEntries.length}
                  </span>
                  <span>
                    {projection?.active_operation
                      ? `${projection.active_operation.operation_type} @ pos ${projection.active_operation.position}`
                      : 'Initial Empty Document'}
                  </span>
                </div>
              </div>
            ) : (
              <BrutalEmptyState
                title="Nothing to Replay Yet"
                description="Make edits inside the SmartWrite Editor first, then return here to scrub through your document's evolution."
              />
            )}
          </BrutalCard>

          {projection && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <BrutalCard className="lg:col-span-7 p-6 space-y-3 bg-white dark:bg-[#1e1e1e]">
                <h3 className="font-display text-sm font-bold uppercase">
                  Projected Historical Document (v{projection.document.version})
                </h3>
                <div className="min-h-[240px] border-3 border-primary-black bg-canvas p-4 font-sans text-base whitespace-pre-wrap dark:bg-[#262626]">
                  {projection.document.text || (
                    <span className="italic text-ink-muted">(empty document)</span>
                  )}
                </div>
              </BrutalCard>
              <div className="lg:col-span-5">
                <DualStackPanel
                  undoStack={projection.undo_stack}
                  redoStack={projection.redo_stack}
                  showDetails={false}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preview Checkpoint Modal */}
      <BrutalModal
        open={Boolean(previewCp)}
        onClose={() => setPreviewCp(null)}
        title={previewCp?.name ?? 'Checkpoint Preview'}
      >
        {previewCp && (
          <div className="space-y-4">
            <p className="font-mono text-xs text-ink-muted">
              Version {previewCp.version_number} • {new Date(previewCp.created_at).toLocaleString()}
            </p>
            <div className="max-h-72 overflow-y-auto border-3 border-primary-black bg-canvas p-4 text-sm whitespace-pre-wrap">
              {previewCp.snapshot_text || '(empty)'}
            </div>
            <div className="flex justify-end gap-2">
              <BrutalButton variant="outline" onClick={() => setPreviewCp(null)}>
                Close
              </BrutalButton>
              <BrutalButton variant="green" onClick={() => void handleRestoreCheckpoint(previewCp)}>
                Restore This Checkpoint
              </BrutalButton>
            </div>
          </div>
        )}
      </BrutalModal>

      {/* Rename Branch Modal */}
      <BrutalModal
        open={Boolean(renameTargetBranch)}
        onClose={() => setRenameTargetBranch(null)}
        title="Rename Branch"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!selectedDoc || !renameTargetBranch) return;
            await renameBranch(selectedDoc.id, renameTargetBranch.branch_key, renameBranchInput);
            setRenameTargetBranch(null);
            await loadDocData(selectedDoc);
          }}
          className="space-y-4"
        >
          <BrutalInput
            label="Branch Name"
            required
            value={renameBranchInput}
            onChange={(e) => setRenameBranchInput(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <BrutalButton type="button" variant="outline" onClick={() => setRenameTargetBranch(null)}>
              Cancel
            </BrutalButton>
            <BrutalButton type="submit" variant="blue">
              Save Branch Name
            </BrutalButton>
          </div>
        </form>
      </BrutalModal>
    </div>
  );
};
