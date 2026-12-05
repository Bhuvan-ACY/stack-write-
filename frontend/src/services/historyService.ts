import { idbDelete, idbGetAll, idbPut } from './indexedDb';
import { getAuthedSupabase } from './supabase/client';
import type {
  DocumentBranch,
  DocumentCheckpoint,
  HistoryLogEntry,
  OperationType,
} from '@/types/smartwrite';

export interface StoredHistoryRecord {
  id: string;
  document_id: string;
  user_id: string;
  branch_key: string;
  entries: HistoryLogEntry[];
  updated_at: string;
}

function safeJsonParse(raw: string): Record<string, unknown> {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function saveBranchHistory(
  documentId: string,
  userId: string,
  branchKey: string,
  entries: HistoryLogEntry[]
): Promise<void> {
  const rec: StoredHistoryRecord = {
    id: `${documentId}:${branchKey}`,
    document_id: documentId,
    user_id: userId,
    branch_key: branchKey,
    entries,
    updated_at: new Date().toISOString(),
  };
  await idbPut('history', rec);

  const cloud = await getAuthedSupabase();
  if (cloud && cloud.userId === userId && entries.length > 0) {
    const latest = entries[entries.length - 1];
    if (latest.operation) {
      await cloud.supabase.from('edit_history').insert({
        document_id: documentId,
        user_id: userId,
        branch_key: branchKey,
        sequence_number: latest.sequence_number,
        action_kind: latest.action_kind,
        operation_id: latest.operation.operation_id,
        operation_type: latest.operation.operation_type,
        position: latest.operation.position,
        length: latest.operation.length,
        before_content: latest.operation.before_content,
        after_content: latest.operation.after_content,
        before_attributes: safeJsonParse(latest.operation.before_attributes),
        after_attributes: safeJsonParse(latest.operation.after_attributes),
        selection_before_start: latest.operation.selection_before_start,
        selection_before_end: latest.operation.selection_before_end,
        selection_after_start: latest.operation.selection_after_start,
        selection_after_end: latest.operation.selection_after_end,
        group_id: latest.operation.group_id,
        occurred_at: new Date(latest.recorded_at || Date.now()).toISOString(),
      });
    }
  }
}

export async function loadBranchHistory(
  documentId: string,
  branchKey: string
): Promise<HistoryLogEntry[]> {
  const cloud = await getAuthedSupabase();
  if (cloud) {
    const { data, error } = await cloud.supabase
      .from('edit_history')
      .select('*')
      .eq('document_id', documentId)
      .eq('branch_key', branchKey)
      .order('sequence_number', { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map((row) => ({
        sequence_number: Number(row.sequence_number),
        action_kind: row.action_kind as HistoryLogEntry['action_kind'],
        recorded_at: new Date(row.occurred_at as string).getTime(),
        summary: `${row.action_kind} ${row.operation_type}`,
        operation: {
          operation_id: String(row.operation_id),
          operation_type: row.operation_type as OperationType,
          document_id: String(row.document_id),
          branch_id: String(row.branch_key),
          position: Number(row.position),
          length: Number(row.length),
          before_content: String(row.before_content ?? ''),
          after_content: String(row.after_content ?? ''),
          before_attributes: JSON.stringify(row.before_attributes ?? {}),
          after_attributes: JSON.stringify(row.after_attributes ?? {}),
          selection_before_start: Number(row.selection_before_start ?? 0),
          selection_before_end: Number(row.selection_before_end ?? 0),
          selection_after_start: Number(row.selection_after_start ?? 0),
          selection_after_end: Number(row.selection_after_end ?? 0),
          timestamp: new Date(row.occurred_at as string).getTime(),
          group_id: String(row.group_id ?? ''),
        },
      }));
    }
  }

  const all = await idbGetAll<StoredHistoryRecord>('history');
  const match = all.find((h) => h.document_id === documentId && h.branch_key === branchKey);
  return match?.entries ?? [];
}

/* ---------------- Time Branches ---------------- */

export async function listBranches(documentId: string): Promise<DocumentBranch[]> {
  const cloud = await getAuthedSupabase();
  if (cloud) {
    const { data, error } = await cloud.supabase
      .from('branches')
      .select('*')
      .eq('document_id', documentId)
      .order('created_at', { ascending: true });
    if (!error && data && data.length > 0) {
      const normalized = data.map((row) => ({
        id: `${row.document_id}:${row.branch_key}`,
        document_id: String(row.document_id),
        branch_key: String(row.branch_key),
        branch_name: String(row.branch_name),
        parent_branch_key: (row.parent_branch_key as string | null) ?? null,
        parent_version: Number(row.parent_version ?? 0),
        snapshot_text: String(row.snapshot_text ?? ''),
        snapshot_json: (row.snapshot_json as Record<string, unknown>) ?? {},
        operation_count: Number(row.operation_count ?? 0),
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
      }));
      for (const b of normalized) {
        await idbPut('branches', b);
      }
      return normalized;
    }
  }

  const all = await idbGetAll<DocumentBranch>('branches');
  const list = all.filter((b) => b.document_id === documentId);
  if (list.length === 0) {
    const now = new Date().toISOString();
    const main: DocumentBranch = {
      id: `${documentId}:main`,
      document_id: documentId,
      branch_key: 'main',
      branch_name: 'Main Branch',
      parent_branch_key: null,
      parent_version: 0,
      snapshot_text: '',
      snapshot_json: { type: 'doc', content: [{ type: 'paragraph' }] },
      operation_count: 0,
      created_at: now,
      updated_at: now,
    };
    await idbPut('branches', main);
    return [main];
  }
  return list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

export async function createBranch(params: {
  documentId: string;
  userId: string;
  branchName: string;
  parentBranchKey: string;
  parentVersion: number;
  snapshotText: string;
  snapshotJson: Record<string, unknown>;
}): Promise<DocumentBranch> {
  const now = new Date().toISOString();
  const branchKey = `branch-${Date.now().toString(36)}`;
  const branch: DocumentBranch = {
    id: `${params.documentId}:${branchKey}`,
    document_id: params.documentId,
    branch_key: branchKey,
    branch_name: params.branchName.trim() || branchKey,
    parent_branch_key: params.parentBranchKey,
    parent_version: params.parentVersion,
    snapshot_text: params.snapshotText,
    snapshot_json: params.snapshotJson,
    operation_count: 0,
    created_at: now,
    updated_at: now,
  };
  await idbPut('branches', branch);

  const cloud = await getAuthedSupabase();
  if (cloud && cloud.userId === params.userId) {
    await cloud.supabase.from('branches').insert({
      document_id: params.documentId,
      user_id: params.userId,
      branch_key: branch.branch_key,
      branch_name: branch.branch_name,
      parent_branch_key: branch.parent_branch_key,
      parent_version: branch.parent_version,
      snapshot_text: branch.snapshot_text,
      snapshot_json: branch.snapshot_json,
      operation_count: 0,
    });
  }

  return branch;
}

export async function updateBranchSnapshot(
  documentId: string,
  branchKey: string,
  snapshotText: string,
  snapshotJson: Record<string, unknown>,
  operationCount?: number
): Promise<void> {
  const list = await listBranches(documentId);
  const target = list.find((b) => b.branch_key === branchKey);
  if (!target) return;
  const updatedAt = new Date().toISOString();
  await idbPut('branches', {
    ...target,
    snapshot_text: snapshotText,
    snapshot_json: snapshotJson,
    operation_count: operationCount ?? target.operation_count,
    updated_at: updatedAt,
  });

  const cloud = await getAuthedSupabase();
  if (cloud) {
    await cloud.supabase
      .from('branches')
      .update({
        snapshot_text: snapshotText,
        snapshot_json: snapshotJson,
        operation_count: operationCount ?? target.operation_count,
        updated_at: updatedAt,
      })
      .eq('document_id', documentId)
      .eq('branch_key', branchKey);
  }
}

export async function renameBranch(
  documentId: string,
  branchKey: string,
  newName: string
): Promise<void> {
  const list = await listBranches(documentId);
  const target = list.find((b) => b.branch_key === branchKey);
  if (!target) return;
  const cleanName = newName.trim() || target.branch_name;
  const updatedAt = new Date().toISOString();
  await idbPut('branches', {
    ...target,
    branch_name: cleanName,
    updated_at: updatedAt,
  });

  const cloud = await getAuthedSupabase();
  if (cloud) {
    await cloud.supabase
      .from('branches')
      .update({ branch_name: cleanName, updated_at: updatedAt })
      .eq('document_id', documentId)
      .eq('branch_key', branchKey);
  }
}

export async function deleteBranch(documentId: string, branchKey: string): Promise<void> {
  if (branchKey === 'main') {
    throw new Error('Cannot delete the main branch.');
  }
  await idbDelete('branches', `${documentId}:${branchKey}`);
  const cloud = await getAuthedSupabase();
  if (cloud) {
    await cloud.supabase
      .from('branches')
      .delete()
      .eq('document_id', documentId)
      .eq('branch_key', branchKey);
  }
}

/* ---------------- Named Checkpoints ---------------- */

export async function listCheckpoints(documentId: string): Promise<DocumentCheckpoint[]> {
  const cloud = await getAuthedSupabase();
  if (cloud) {
    const { data, error } = await cloud.supabase
      .from('checkpoints')
      .select('*')
      .eq('document_id', documentId)
      .order('created_at', { ascending: false });
    if (!error && data) {
      for (const cp of data) {
        await idbPut('checkpoints', cp as DocumentCheckpoint);
      }
      return data as DocumentCheckpoint[];
    }
  }

  const all = await idbGetAll<DocumentCheckpoint>('checkpoints');
  return all
    .filter((c) => c.document_id === documentId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function createCheckpoint(params: {
  documentId: string;
  userId: string;
  branchKey: string;
  name: string;
  description: string;
  versionNumber: number;
  snapshotText: string;
  snapshotJson: Record<string, unknown>;
  isAutomatic?: boolean;
}): Promise<DocumentCheckpoint> {
  const now = new Date().toISOString();
  const cp: DocumentCheckpoint = {
    id: crypto.randomUUID(),
    document_id: params.documentId,
    branch_key: params.branchKey,
    name: params.name.trim() || `Checkpoint v${params.versionNumber}`,
    description: params.description.trim(),
    version_number: params.versionNumber,
    snapshot_text: params.snapshotText,
    snapshot_json: params.snapshotJson,
    is_favorite: false,
    is_automatic: Boolean(params.isAutomatic),
    created_at: now,
  };
  await idbPut('checkpoints', cp);

  const cloud = await getAuthedSupabase();
  if (cloud && cloud.userId === params.userId) {
    await cloud.supabase.from('checkpoints').insert({
      id: cp.id,
      document_id: cp.document_id,
      user_id: params.userId,
      branch_key: cp.branch_key,
      name: cp.name,
      description: cp.description,
      version_number: cp.version_number,
      snapshot_text: cp.snapshot_text,
      snapshot_json: cp.snapshot_json,
      is_favorite: cp.is_favorite,
      is_automatic: cp.is_automatic,
    });
  }

  return cp;
}

export async function renameCheckpoint(
  id: string,
  name: string,
  description: string
): Promise<void> {
  const all = await idbGetAll<DocumentCheckpoint>('checkpoints');
  const cp = all.find((c) => c.id === id);
  if (!cp) return;
  const cleanName = name.trim() || cp.name;
  const cleanDesc = description.trim();
  await idbPut('checkpoints', {
    ...cp,
    name: cleanName,
    description: cleanDesc,
  });

  const cloud = await getAuthedSupabase();
  if (cloud) {
    await cloud.supabase
      .from('checkpoints')
      .update({ name: cleanName, description: cleanDesc })
      .eq('id', id);
  }
}

export async function toggleCheckpointFavorite(id: string): Promise<void> {
  const all = await idbGetAll<DocumentCheckpoint>('checkpoints');
  const cp = all.find((c) => c.id === id);
  if (!cp) return;
  const nextFav = !cp.is_favorite;
  await idbPut('checkpoints', { ...cp, is_favorite: nextFav });

  const cloud = await getAuthedSupabase();
  if (cloud) {
    await cloud.supabase.from('checkpoints').update({ is_favorite: nextFav }).eq('id', id);
  }
}

export async function deleteCheckpoint(id: string): Promise<void> {
  await idbDelete('checkpoints', id);
  const cloud = await getAuthedSupabase();
  if (cloud) {
    await cloud.supabase.from('checkpoints').delete().eq('id', id);
  }
}
