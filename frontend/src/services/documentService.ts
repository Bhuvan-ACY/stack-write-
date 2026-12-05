import { idbDelete, idbGet, idbGetAll, idbPut } from './indexedDb';
import { getAuthedSupabase } from './supabase/client';
import type { DocumentBranch, SmartWriteDocument } from '@/types/smartwrite';

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function extractPlainTextFromTipTap(json: Record<string, unknown>): string {
  const content = json.content as Array<Record<string, unknown>> | undefined;
  if (!Array.isArray(content)) return '';

  const walk = (node: Record<string, unknown>): string => {
    if (typeof node.text === 'string') return node.text;
    const children = node.content as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(children)) return '';
    return children.map(walk).join('');
  };

  return content.map(walk).join('\n');
}

export function buildTipTapJsonFromPlainText(text: string): Record<string, unknown> {
  const lines = text.split('\n');
  return {
    type: 'doc',
    content: lines.map((line) =>
      line.length > 0
        ? { type: 'paragraph', content: [{ type: 'text', text: line }] }
        : { type: 'paragraph' }
    ),
  };
}

export async function listDocuments(userId: string): Promise<SmartWriteDocument[]> {
  const cloud = await getAuthedSupabase();
  if (cloud && cloud.userId === userId) {
    const { data, error } = await cloud.supabase
      .from('documents')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    if (!error && data) {
      for (const d of data) {
        await idbPut('documents', d as SmartWriteDocument);
      }
      return data as SmartWriteDocument[];
    }
  }

  const all = await idbGetAll<SmartWriteDocument>('documents');
  const mine = all.filter((d) => d.user_id === userId);
  mine.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  return mine;
}

export async function getDocument(id: string): Promise<SmartWriteDocument | null> {
  const cloud = await getAuthedSupabase();
  if (cloud) {
    const { data, error } = await cloud.supabase
      .from('documents')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (!error && data) {
      await idbPut('documents', data as SmartWriteDocument);
      return data as SmartWriteDocument;
    }
  }
  return idbGet<SmartWriteDocument>('documents', id);
}

export async function createDocument(
  userId: string,
  title = 'Untitled Document',
  initialText = ''
): Promise<SmartWriteDocument> {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const contentJson = buildTipTapJsonFromPlainText(initialText);

  const doc: SmartWriteDocument = {
    id,
    user_id: userId,
    title: title.trim() || 'Untitled Document',
    content_text: initialText,
    content_json: contentJson,
    active_branch_key: 'main',
    word_count: countWords(initialText),
    char_count: initialText.length,
    total_operations: 0,
    total_undos: 0,
    total_redos: 0,
    is_archived: false,
    last_saved_at: now,
    created_at: now,
    updated_at: now,
  };

  await idbPut('documents', doc);

  const mainBranch: DocumentBranch = {
    id: `${id}:main`,
    document_id: id,
    branch_key: 'main',
    branch_name: 'Main Branch',
    parent_branch_key: null,
    parent_version: 0,
    snapshot_text: initialText,
    snapshot_json: contentJson,
    operation_count: 0,
    created_at: now,
    updated_at: now,
  };
  await idbPut('branches', mainBranch);

  const cloud = await getAuthedSupabase();
  if (cloud && cloud.userId === userId) {
    await cloud.supabase.from('documents').insert(doc);
    await cloud.supabase.from('branches').insert({
      document_id: id,
      user_id: userId,
      branch_key: 'main',
      branch_name: 'Main Branch',
      parent_branch_key: null,
      parent_version: 0,
      snapshot_text: initialText,
      snapshot_json: contentJson,
      operation_count: 0,
    });
    await cloud.supabase.from('document_versions').insert({
      document_id: id,
      user_id: userId,
      branch_key: 'main',
      version_number: 1,
      content_text: initialText,
      content_json: contentJson,
    });
  }

  return doc;
}

export async function ensureStarterDocument(userId: string): Promise<SmartWriteDocument[]> {
  const docs = await listDocuments(userId);
  if (docs.length > 0) return docs;

  const starterText =
    'Welcome to SmartWrite! Every edit you type here pushes a real EditOperation onto our C-compiled WebAssembly Undo Stack. Press Ctrl+Z to Pop from Undo Stack and Push to Redo Stack.';
  const created = await createDocument(userId, 'SmartWrite Quickstart Draft', starterText);
  return [created];
}

export async function saveDocument(doc: SmartWriteDocument): Promise<SmartWriteDocument> {
  const now = new Date().toISOString();
  const updated: SmartWriteDocument = {
    ...doc,
    word_count: countWords(doc.content_text),
    char_count: doc.content_text.length,
    last_saved_at: now,
    updated_at: now,
  };

  await idbPut('documents', updated);

  const cloud = await getAuthedSupabase();
  if (cloud && cloud.userId === updated.user_id) {
    await cloud.supabase.from('documents').upsert(updated);
    await cloud.supabase.from('document_versions').insert({
      document_id: updated.id,
      user_id: updated.user_id,
      branch_key: updated.active_branch_key,
      version_number: updated.total_operations + 1,
      content_text: updated.content_text,
      content_json: updated.content_json,
    });
  }

  return updated;
}

export async function renameDocument(id: string, newTitle: string): Promise<SmartWriteDocument | null> {
  const doc = await getDocument(id);
  if (!doc) return null;
  return saveDocument({ ...doc, title: newTitle.trim() || 'Untitled Document' });
}

export async function duplicateDocument(id: string): Promise<SmartWriteDocument | null> {
  const doc = await getDocument(id);
  if (!doc) return null;
  const copy = await createDocument(doc.user_id, `${doc.title} (Copy)`, doc.content_text);
  return saveDocument({
    ...copy,
    content_json: doc.content_json,
    content_text: doc.content_text,
  });
}

export async function archiveDocument(id: string, archived: boolean): Promise<SmartWriteDocument | null> {
  const doc = await getDocument(id);
  if (!doc) return null;
  return saveDocument({ ...doc, is_archived: archived });
}

export async function deleteDocument(id: string): Promise<void> {
  await idbDelete('documents', id);
  const cloud = await getAuthedSupabase();
  if (cloud) {
    await cloud.supabase.from('documents').delete().eq('id', id);
  }
}

export function exportDocumentAsTxt(doc: SmartWriteDocument): void {
  const blob = new Blob([`${doc.title}\n${'='.repeat(doc.title.length)}\n\n${doc.content_text}`], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${doc.title.replace(/[^a-z0-9-_]+/gi, '_') || 'smartwrite'}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportDocumentAsJson(doc: SmartWriteDocument): void {
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${doc.title.replace(/[^a-z0-9-_]+/gi, '_') || 'smartwrite'}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
