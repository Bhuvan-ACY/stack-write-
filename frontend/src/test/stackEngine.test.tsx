import { beforeEach, describe, expect, it } from 'vitest';
import { stackEngine } from '@/services/wasm/stackEngine';
import {
  listPendingRecoveries,
  saveRecoverySnapshot,
} from '@/services/recoveryService';
import { idbPut } from '@/services/indexedDb';

describe('C/WASM SmartWrite Stack Engine Bridge', () => {
  beforeEach(async () => {
    await stackEngine.ensureReady();
    await stackEngine.resetDocument('vitest-doc', 'main', '');
  });

  it('executes Insert A, B, C -> Undo -> Insert D => ABD and clears Redo Stack in C', async () => {
    const mk = (id: string, pos: number, after: string) => ({
      operation_id: id,
      operation_type: 'INSERT' as const,
      document_id: 'vitest-doc',
      branch_id: 'main',
      position: pos,
      length: 0,
      before_content: '',
      after_content: after,
      selection_before_start: pos,
      selection_before_end: pos,
      selection_after_start: pos + after.length,
      selection_after_end: pos + after.length,
      timestamp: Date.now(),
      group_id: 'g',
    });

    await stackEngine.recordOperation(mk('1', 0, 'A'));
    await stackEngine.recordOperation(mk('2', 1, 'B'));
    await stackEngine.recordOperation(mk('3', 2, 'C'));

    let snap = await stackEngine.getSnapshot();
    expect(snap.document.text).toBe('ABC');
    expect(snap.undoStack.size).toBe(3);
    expect(snap.redoStack.size).toBe(0);

    const undoRes = await stackEngine.undo();
    expect(undoRes.ok).toBe(true);
    expect(undoRes.transition?.document.text).toBe('AB');
    expect(undoRes.undoStack.size).toBe(2);
    expect(undoRes.redoStack.size).toBe(1);

    const insertD = await stackEngine.recordOperation(mk('4', 2, 'D'));
    expect(insertD.ok).toBe(true);
    expect(insertD.transition?.document.text).toBe('ABD');
    expect(insertD.undoStack.size).toBe(3);
    expect(insertD.redoStack.is_empty).toBe(true);

    const redoAfterD = await stackEngine.redo();
    expect(redoAfterD.ok).toBe(false);
    expect(redoAfterD.code).toBe(-4);
  });

  it('projects isolated Replay state without mutating active C Stacks', async () => {
    await stackEngine.recordOperation({
      operation_id: 'r1',
      operation_type: 'INSERT',
      document_id: 'vitest-doc',
      branch_id: 'main',
      position: 0,
      length: 0,
      before_content: '',
      after_content: 'Hello',
      selection_before_start: 0,
      selection_before_end: 0,
      selection_after_start: 5,
      selection_after_end: 5,
      timestamp: 100,
      group_id: 'r',
    });
    await stackEngine.recordOperation({
      operation_id: 'r2',
      operation_type: 'INSERT',
      document_id: 'vitest-doc',
      branch_id: 'main',
      position: 5,
      length: 0,
      before_content: '',
      after_content: ' World',
      selection_before_start: 5,
      selection_before_end: 5,
      selection_after_start: 11,
      selection_after_end: 11,
      timestamp: 200,
      group_id: 'r',
    });

    const proj0 = await stackEngine.replayProject('', 0);
    expect(proj0.document.text).toBe('Hello');
    expect(proj0.undo_stack.size).toBe(1);

    // Live engine remains untouched at "Hello World" with 2 undo frames
    const live = await stackEngine.getSnapshot();
    expect(live.document.text).toBe('Hello World');
    expect(live.undoStack.size).toBe(2);
  });

  it('executes C Lab Stack Push, Pop, Peek, Overflow, and Underflow', async () => {
    const initSnap = await stackEngine.labInit(2);
    expect(initSnap.is_empty).toBe(true);
    expect(initSnap.max_capacity).toBe(2);

    const p1 = await stackEngine.labPush('Node 1', 'INSERT');
    expect(p1.ok).toBe(true);
    expect(p1.stack.size).toBe(1);

    const p2 = await stackEngine.labPush('Node 2', 'FORMAT');
    expect(p2.ok).toBe(true);
    expect(p2.stack.is_full).toBe(true);

    const overflow = await stackEngine.labPush('Node 3', 'DELETE');
    expect(overflow.ok).toBe(false);
    expect(overflow.code).toBe(-5);

    const peek = await stackEngine.labPeek();
    expect(peek.ok).toBe(true);
    expect(peek.top?.after_content).toBe('Node 2');

    const pop = await stackEngine.labPop();
    expect(pop.ok).toBe(true);
    expect(pop.popped?.after_content).toBe('Node 2');
    expect(pop.stack.size).toBe(1);
  });

  it('detects snapshot corruption via C FNV-1a checksums in recoveryService', async () => {
    const rec = await saveRecoverySnapshot({
      sessionId: 'crashed-session-1',
      documentId: 'doc-rec',
      documentTitle: 'Crash Test',
      branchKey: 'main',
      contentText: 'Important unsaved paragraph',
      contentJson: { type: 'doc' },
      opCount: 3,
      lastSavedAt: new Date().toISOString(),
      status: 'interrupted',
    });

    let pending = await listPendingRecoveries('current-live-session');
    const found = pending.find((p) => p.id === rec.id);
    expect(found?.checksumValid).toBe(true);

    // Tamper with stored content to simulate disk corruption
    await idbPut('recovery_records', {
      ...rec,
      content_text: 'CORRUPTED BYTES',
    });

    pending = await listPendingRecoveries('current-live-session');
    const tampered = pending.find((p) => p.id === rec.id);
    expect(tampered?.checksumValid).toBe(false);
  });
});
