import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, RotateCcw, ShieldAlert, Trash2 } from 'lucide-react';
import {
  BrutalAlert,
  BrutalBadge,
  BrutalButton,
  BrutalCard,
  BrutalEmptyState,
  BrutalModal,
} from '@/components/ui/BrutalPrimitives';
import { useToast } from '@/context/ToastContext';
import { buildTipTapJsonFromPlainText, getDocument, saveDocument } from '@/services/documentService';
import {
  deleteRecoveryRecord,
  listRecoveryRecords,
  updateRecoveryStatus,
  type VerifiedRecoveryRecord,
} from '@/services/recoveryService';

export const RecoveryPage: React.FC = () => {
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [records, setRecords] = useState<VerifiedRecoveryRecord[]>([]);
  const [preview, setPreview] = useState<VerifiedRecoveryRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const list = await listRecoveryRecords();
      setRecords(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRecords();
  }, []);

  const actionable = records.filter((r) => r.status === 'active' || r.status === 'interrupted');

  const handleRestore = async (rec: VerifiedRecoveryRecord) => {
    if (!rec.checksumValid) {
      pushToast({
        title: 'Corrupted Snapshot Blocked',
        description: 'C FNV-1a checksum verification failed for this snapshot.',
        tone: 'error',
      });
      return;
    }
    const existing = await getDocument(rec.document_id);
    if (existing) {
      await saveDocument({
        ...existing,
        content_text: rec.content_text,
        content_json:
          rec.content_json && Object.keys(rec.content_json).length > 0
            ? rec.content_json
            : buildTipTapJsonFromPlainText(rec.content_text),
      });
    }
    await updateRecoveryStatus(rec.id, 'recovered');
    setPreview(null);
    pushToast({
      title: 'Document Restored from Crash Snapshot',
      description: rec.document_title,
      tone: 'success',
    });
    navigate(`/editor/${rec.document_id}`);
  };

  const handleDiscard = async (rec: VerifiedRecoveryRecord) => {
    await updateRecoveryStatus(rec.id, 'discarded');
    pushToast({ title: 'Recovery Snapshot Discarded', tone: 'warning' });
    await loadRecords();
  };

  const handleDelete = async (rec: VerifiedRecoveryRecord) => {
    await deleteRecoveryRecord(rec.id);
    await loadRecords();
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <BrutalBadge tone="red">IndexedDB + C FNV-1a Integrity</BrutalBadge>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold uppercase">
          Crash Recovery Center
        </h1>
        <p className="text-sm text-ink-muted">
          Recovery data persists in IndexedDB outside WASM volatile memory and is validated by C checksums.
        </p>
      </div>

      {actionable.length > 0 ? (
        <BrutalAlert
          hazard
          tone="warning"
          title={`${actionable.length} Recoverable Session(s) Ready`}
          description="Inspect preview and C checksum validity before restoring or discarding unsaved work."
        />
      ) : (
        <BrutalAlert
          tone="success"
          title="No Interrupted Sessions Pending"
          description="All editing sessions exited cleanly or have already been recovered."
        />
      )}

      {loading ? (
        <div className="h-40 border-3 border-primary-black bg-surface-highest animate-pulse" />
      ) : records.length === 0 ? (
        <BrutalEmptyState
          title="No Recovery Snapshots Recorded"
          description="Open the SmartWrite Editor and type to automatically write recovery journals and periodic snapshots to IndexedDB."
        />
      ) : (
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold uppercase">Recovery Snapshots &amp; History</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {records.map((rec) => (
              <BrutalCard key={rec.id} className="p-5 space-y-3 bg-white dark:bg-[#222222]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <BrutalBadge
                      tone={
                        rec.status === 'interrupted' || rec.status === 'active'
                          ? 'red'
                          : rec.status === 'recovered'
                          ? 'green'
                          : 'neutral'
                      }
                    >
                      {rec.status}
                    </BrutalBadge>
                    <BrutalBadge tone={rec.checksumValid ? 'green' : 'red'}>
                      {rec.checksumValid ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Valid C Checksum
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="h-3 w-3" /> Corrupt Snapshot
                        </>
                      )}
                    </BrutalBadge>
                  </div>
                  <span className="font-mono text-[10px] text-ink-muted">
                    #{rec.checksum}
                  </span>
                </div>

                <h3 className="font-display text-lg font-bold uppercase">{rec.document_title}</h3>
                <p className="font-mono text-[11px] text-ink-muted">
                  Branch: {rec.branch_key} • Ops: {rec.op_count} • Snapshot:{' '}
                  {new Date(rec.created_at).toLocaleString()}
                </p>
                <p className="border-2 border-primary-black bg-canvas p-2.5 text-xs line-clamp-3 dark:bg-[#2a2a2a]">
                  {rec.content_text || '(empty)'}
                </p>

                <div className="flex flex-wrap gap-2">
                  <BrutalButton
                    size="sm"
                    variant="green"
                    disabled={!rec.checksumValid}
                    onClick={() => void handleRestore(rec)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restore
                  </BrutalButton>
                  <BrutalButton size="sm" variant="outline" onClick={() => setPreview(rec)}>
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </BrutalButton>
                  {(rec.status === 'active' || rec.status === 'interrupted') && (
                    <BrutalButton size="sm" variant="yellow" onClick={() => void handleDiscard(rec)}>
                      Discard
                    </BrutalButton>
                  )}
                  <BrutalButton size="sm" variant="red" onClick={() => void handleDelete(rec)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </BrutalButton>
                </div>
              </BrutalCard>
            ))}
          </div>
        </div>
      )}

      <BrutalModal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={`Recovery Preview — ${preview?.document_title ?? ''}`}
      >
        {preview && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 font-mono text-xs">
              <BrutalBadge tone={preview.checksumValid ? 'green' : 'red'}>
                FNV-1a: {preview.checksum} ({preview.checksumValid ? 'VERIFIED' : 'CORRUPT'})
              </BrutalBadge>
              <BrutalBadge tone="blue">Last Saved: {new Date(preview.last_saved_at).toLocaleTimeString()}</BrutalBadge>
            </div>
            <div className="max-h-72 overflow-y-auto border-3 border-primary-black bg-canvas p-4 text-sm whitespace-pre-wrap">
              {preview.content_text || '(empty)'}
            </div>
            <div className="flex justify-end gap-2">
              <BrutalButton variant="outline" onClick={() => setPreview(null)}>
                Close
              </BrutalButton>
              <BrutalButton
                variant="green"
                disabled={!preview.checksumValid}
                onClick={() => void handleRestore(preview)}
              >
                Restore Recovered Content
              </BrutalButton>
            </div>
          </div>
        )}
      </BrutalModal>
    </div>
  );
};
