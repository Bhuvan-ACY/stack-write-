import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  Bookmark,
  Copy,
  Edit3,
  FilePlus2,
  FolderOpen,
  GitBranch,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  BrutalAlert,
  BrutalBadge,
  BrutalButton,
  BrutalCard,
  BrutalEmptyState,
  BrutalInput,
  BrutalModal,
} from '@/components/ui/BrutalPrimitives';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  archiveDocument,
  createDocument,
  deleteDocument,
  duplicateDocument,
  ensureStarterDocument,
  renameDocument,
} from '@/services/documentService';
import { listPendingRecoveries, type VerifiedRecoveryRecord } from '@/services/recoveryService';
import { listBranches, listCheckpoints } from '@/services/historyService';
import type { SmartWriteDocument } from '@/types/smartwrite';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [docs, setDocs] = useState<SmartWriteDocument[]>([]);
  const [recoveries, setRecoveries] = useState<VerifiedRecoveryRecord[]>([]);
  const [branchTotal, setBranchTotal] = useState(0);
  const [checkpointTotal, setCheckpointTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'active' | 'archived' | 'all'>('active');
  const [sortBy, setSortBy] = useState<'updated' | 'created' | 'name'>('updated');

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const [renameTarget, setRenameTarget] = useState<SmartWriteDocument | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const loadAll = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await ensureStarterDocument(user.id);
      setDocs(list);
      const pending = await listPendingRecoveries();
      setRecoveries(pending);

      let bCount = 0;
      let cCount = 0;
      for (const d of list) {
        const [bs, cps] = await Promise.all([listBranches(d.id), listCheckpoints(d.id)]);
        bCount += bs.length;
        cCount += cps.length;
      }
      setBranchTotal(bCount);
      setCheckpointTotal(cCount);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [user?.id]);

  const stats = useMemo(() => {
    return docs.reduce(
      (acc, d) => {
        acc.words += d.word_count;
        acc.ops += d.total_operations;
        acc.undos += d.total_undos;
        acc.redos += d.total_redos;
        return acc;
      },
      { words: 0, ops: 0, undos: 0, redos: 0 }
    );
  }, [docs]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs
      .filter((d) => {
        if (filterMode === 'active' && d.is_archived) return false;
        if (filterMode === 'archived' && !d.is_archived) return false;
        if (q && !d.title.toLowerCase().includes(q) && !d.content_text.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.title.localeCompare(b.title);
        if (sortBy === 'created') {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      });
  }, [docs, search, filterMode, sortBy]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const created = await createDocument(user.id, newTitle || 'Untitled Document', '');
    setCreateOpen(false);
    setNewTitle('');
    pushToast({ title: 'Document Created', description: created.title, tone: 'success' });
    navigate(`/editor/${created.id}`);
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    await renameDocument(renameTarget.id, renameValue);
    setRenameTarget(null);
    pushToast({ title: 'Document Renamed', tone: 'info' });
    await loadAll();
  };

  const handleDuplicate = async (doc: SmartWriteDocument) => {
    await duplicateDocument(doc.id);
    pushToast({ title: 'Document Duplicated', description: `${doc.title} (Copy)`, tone: 'success' });
    await loadAll();
  };

  const handleArchive = async (doc: SmartWriteDocument) => {
    await archiveDocument(doc.id, !doc.is_archived);
    pushToast({
      title: doc.is_archived ? 'Document Restored' : 'Document Archived',
      tone: 'warning',
    });
    await loadAll();
  };

  const handleDelete = async (doc: SmartWriteDocument) => {
    await deleteDocument(doc.id);
    pushToast({ title: 'Document Deleted', description: doc.title, tone: 'error' });
    await loadAll();
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <BrutalBadge tone="yellow">Workspace Overview</BrutalBadge>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold uppercase">
            Welcome back, {user?.display_name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <BrutalButton variant="green" onClick={() => setCreateOpen(true)}>
            <FilePlus2 className="h-4 w-4" />
            Create New Document
          </BrutalButton>
          <Link to="/stack-lab">
            <BrutalButton variant="yellow">Stack Lab</BrutalButton>
          </Link>
        </div>
      </div>

      {/* Recovery Notification */}
      {recoveries.length > 0 && (
        <BrutalAlert
          hazard
          tone="warning"
          title={`${recoveries.length} Interrupted Editing Session(s) Detected`}
          description="Crash snapshots are stored safely in IndexedDB outside WASM memory. Review and restore them in the Recovery Center."
          action={
            <Link to="/recovery">
              <BrutalButton variant="red" size="sm">
                <ShieldAlert className="h-4 w-4" />
                Open Recovery Center
              </BrutalButton>
            </Link>
          }
        />
      )}

      {/* Statistics Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Documents', value: docs.length, tone: 'bg-accent-yellow text-primary-black' },
          { label: 'Words Written', value: stats.words, tone: 'bg-white text-primary-black' },
          { label: 'Edit Ops', value: stats.ops, tone: 'bg-action-green text-white' },
          { label: 'Undos', value: stats.undos, tone: 'bg-white text-primary-black' },
          { label: 'Redos', value: stats.redos, tone: 'bg-action-blue text-white' },
          {
            label: 'Branches / CPs',
            value: `${branchTotal} / ${checkpointTotal}`,
            tone: 'bg-surface-high text-primary-black',
          },
        ].map((stat) => (
          <BrutalCard key={stat.label} shadow="sm" className={`p-4 ${stat.tone}`}>
            <p className="font-display text-[11px] font-bold uppercase opacity-80">{stat.label}</p>
            <p className="mt-1 font-mono text-2xl font-bold">{stat.value}</p>
          </BrutalCard>
        ))}
      </div>

      {/* Quick Links Bar */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <BrutalCard shadow="sm" className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center border-2 border-primary-black bg-action-blue text-white">
              <GitBranch className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold uppercase">Time Branches &amp; Replay</h2>
              <p className="text-xs text-ink-muted">
                Fork independent branches and scrub chronological history.
              </p>
            </div>
          </div>
          <Link to="/history">
            <BrutalButton size="sm" variant="outline">
              Open History
            </BrutalButton>
          </Link>
        </BrutalCard>

        <BrutalCard shadow="sm" className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center border-2 border-primary-black bg-accent-yellow text-primary-black">
              <Bookmark className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold uppercase">Named Checkpoints</h2>
              <p className="text-xs text-ink-muted">
                {checkpointTotal} milestone snapshot(s) preserved outside active Stacks.
              </p>
            </div>
          </div>
          <Link to="/history">
            <BrutalButton size="sm" variant="outline">
              Manage CPs
            </BrutalButton>
          </Link>
        </BrutalCard>
      </div>

      {/* Document Management Controls */}
      <BrutalCard className="p-5 space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <BrutalInput
                label="Search Documents"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or content..."
              />
              <Search className="pointer-events-none absolute right-3 bottom-3 h-4 w-4 text-ink-muted" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['active', 'archived', 'all'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilterMode(mode)}
                className={`border-3 border-primary-black px-3 py-2 font-display text-xs font-bold uppercase ${
                  filterMode === mode
                    ? 'bg-accent-yellow text-primary-black shadow-brutal-sm'
                    : 'bg-white text-ink hover:bg-surface-high'
                }`}
              >
                {mode}
              </button>
            ))}

            <select
              aria-label="Sort documents"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'updated' | 'created' | 'name')}
              className="border-3 border-primary-black bg-white px-3 py-2 font-display text-xs font-bold uppercase text-primary-black"
            >
              <option value="updated">Sort: Last Modified</option>
              <option value="created">Sort: Created Date</option>
              <option value="name">Sort: Title (A–Z)</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-44 border-3 border-primary-black bg-surface-highest animate-pulse"
              />
            ))}
          </div>
        ) : filteredDocs.length === 0 ? (
          <BrutalEmptyState
            title="No Documents Match"
            description="Create a new SmartWrite document or clear your active search and archive filters."
            action={
              <BrutalButton variant="green" onClick={() => setCreateOpen(true)}>
                <FilePlus2 className="h-4 w-4" />
                Create Document
              </BrutalButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredDocs.map((doc) => (
              <BrutalCard key={doc.id} className="flex flex-col justify-between p-5 bg-white dark:bg-[#222222]">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <BrutalBadge tone="blue">{doc.active_branch_key}</BrutalBadge>
                      {doc.is_archived && <BrutalBadge tone="red">Archived</BrutalBadge>}
                    </div>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {doc.word_count} words
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-xl font-bold uppercase line-clamp-1">
                    {doc.title}
                  </h3>
                  <p className="mt-2 text-sm text-ink-muted line-clamp-3 min-h-[60px]">
                    {doc.content_text || 'Empty document — open editor to start writing.'}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t-2 border-primary-black pt-3">
                  <div className="flex justify-between font-mono text-[11px] text-ink-muted">
                    <span>Modified: {new Date(doc.updated_at).toLocaleDateString()}</span>
                    <span>
                      Ops: {doc.total_operations} | U:{doc.total_undos}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Link to={`/editor/${doc.id}`} className="flex-1">
                      <BrutalButton variant="green" size="sm" className="w-full">
                        <FolderOpen className="h-3.5 w-3.5" />
                        Open
                      </BrutalButton>
                    </Link>
                    <BrutalButton
                      variant="outline"
                      size="sm"
                      title="Rename"
                      onClick={() => {
                        setRenameTarget(doc);
                        setRenameValue(doc.title);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </BrutalButton>
                    <BrutalButton
                      variant="outline"
                      size="sm"
                      title="Duplicate"
                      onClick={() => handleDuplicate(doc)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </BrutalButton>
                    <BrutalButton
                      variant="yellow"
                      size="sm"
                      title={doc.is_archived ? 'Restore' : 'Archive'}
                      onClick={() => handleArchive(doc)}
                    >
                      {doc.is_archived ? (
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      ) : (
                        <Archive className="h-3.5 w-3.5" />
                      )}
                    </BrutalButton>
                    <BrutalButton
                      variant="red"
                      size="sm"
                      title="Delete"
                      onClick={() => handleDelete(doc)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </BrutalButton>
                  </div>
                </div>
              </BrutalCard>
            ))}
          </div>
        )}
      </BrutalCard>

      {/* Create Modal */}
      <BrutalModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Document"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <BrutalInput
            label="Document Title"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. Data Structures Lecture Notes"
          />
          <div className="flex justify-end gap-2">
            <BrutalButton type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </BrutalButton>
            <BrutalButton type="submit" variant="green">
              Create &amp; Open Editor
            </BrutalButton>
          </div>
        </form>
      </BrutalModal>

      {/* Rename Modal */}
      <BrutalModal
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Document"
      >
        <form onSubmit={handleRename} className="space-y-4">
          <BrutalInput
            label="New Title"
            required
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <BrutalButton type="button" variant="outline" onClick={() => setRenameTarget(null)}>
              Cancel
            </BrutalButton>
            <BrutalButton type="submit" variant="blue">
              Save Title
            </BrutalButton>
          </div>
        </form>
      </BrutalModal>
    </div>
  );
};
