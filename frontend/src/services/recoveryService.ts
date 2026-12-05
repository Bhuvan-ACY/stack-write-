import { idbDelete, idbGet, idbGetAll, idbPut } from './indexedDb';
import { getAuthedSupabase } from './supabase/client';
import { stackEngine } from './wasm/stackEngine';
import type { RecoveryRecord } from '@/types/smartwrite';

export interface VerifiedRecoveryRecord extends RecoveryRecord {
  checksumValid: boolean;
}

export async function saveRecoverySnapshot(params: {
  sessionId: string;
  documentId: string;
  documentTitle: string;
  branchKey: string;
  contentText: string;
  contentJson: Record<string, unknown>;
  opCount: number;
  lastSavedAt: string;
  status?: RecoveryRecord['status'];
}): Promise<RecoveryRecord> {
  const serializedAttrs = JSON.stringify(params.contentJson);
  const checksum = await stackEngine.computeChecksum(params.contentText, serializedAttrs);
  const now = new Date().toISOString();

  const record: RecoveryRecord = {
    id: `${params.documentId}:${params.sessionId}`,
    session_id: params.sessionId,
    document_id: params.documentId,
    document_title: params.documentTitle,
    branch_key: params.branchKey,
    content_text: params.contentText,
    content_json: params.contentJson,
    checksum,
    op_count: params.opCount,
    status: params.status ?? 'active',
    last_saved_at: params.lastSavedAt,
    created_at: now,
  };

  await idbPut('recovery_records', record);

  const cloud = await getAuthedSupabase();
  if (cloud) {
    const { data: sessionRow } = await cloud.supabase
      .from('recovery_sessions')
      .upsert(
        {
          user_id: cloud.userId,
          document_id: params.documentId,
          session_token: params.sessionId,
          status: record.status,
          last_heartbeat: now,
        },
        { onConflict: 'session_token' }
      )
      .select('id')
      .maybeSingle();

    if (sessionRow?.id) {
      await cloud.supabase.from('recovery_snapshots').insert({
        session_id: sessionRow.id,
        document_id: params.documentId,
        user_id: cloud.userId,
        branch_key: params.branchKey,
        content_text: params.contentText,
        content_json: params.contentJson,
        checksum,
        op_count: params.opCount,
        last_saved_at: params.lastSavedAt,
      });
    }
  }

  return record;
}

export async function markSessionCleanExit(documentId: string, sessionId: string): Promise<void> {
  const existing = await idbGet<RecoveryRecord>('recovery_records', `${documentId}:${sessionId}`);
  if (!existing) return;
  await idbPut('recovery_records', {
    ...existing,
    status: 'clean_exit',
  });

  const cloud = await getAuthedSupabase();
  if (cloud) {
    await cloud.supabase
      .from('recovery_sessions')
      .update({ status: 'clean_exit', closed_at: new Date().toISOString() })
      .eq('session_token', sessionId);
  }
}

export async function listRecoveryRecords(): Promise<VerifiedRecoveryRecord[]> {
  const all = await idbGetAll<RecoveryRecord>('recovery_records');
  const sorted = [...all].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const verified: VerifiedRecoveryRecord[] = [];
  for (const rec of sorted) {
    const valid = await stackEngine.verifyChecksum(
      rec.content_text,
      JSON.stringify(rec.content_json),
      rec.checksum
    );
    verified.push({ ...rec, checksumValid: valid });
  }
  return verified;
}

export async function listPendingRecoveries(currentSessionId?: string): Promise<VerifiedRecoveryRecord[]> {
  const all = await listRecoveryRecords();
  const seenDocs = new Set<string>();
  const pending: VerifiedRecoveryRecord[] = [];

  for (const rec of all) {
    if (rec.session_id === currentSessionId) continue;
    if (rec.status !== 'active' && rec.status !== 'interrupted') continue;
    if (seenDocs.has(rec.document_id)) continue;
    seenDocs.add(rec.document_id);
    pending.push(rec);
  }
  return pending;
}

export async function updateRecoveryStatus(
  id: string,
  status: RecoveryRecord['status']
): Promise<void> {
  const rec = await idbGet<RecoveryRecord>('recovery_records', id);
  if (!rec) return;
  await idbPut('recovery_records', { ...rec, status });

  const cloud = await getAuthedSupabase();
  if (cloud) {
    await cloud.supabase
      .from('recovery_sessions')
      .update({ status })
      .eq('session_token', rec.session_id);
  }
}

export async function deleteRecoveryRecord(id: string): Promise<void> {
  await idbDelete('recovery_records', id);
}
