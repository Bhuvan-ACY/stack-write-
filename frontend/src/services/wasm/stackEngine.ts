import { loadSmartWriteWasm, type SmartWriteWasmModule } from './wasmLoader';
import type {
  DocumentStateSnapshot,
  EditOperationRecord,
  EngineStats,
  EngineTransitionResult,
  HistoryLogEntry,
  OperationType,
  ReplayProjection,
  StackSnapshot,
} from '@/types/smartwrite';

export interface RecordOperationInput {
  operation_id: string;
  operation_type: OperationType;
  document_id: string;
  branch_id: string;
  position: number;
  length: number;
  before_content: string;
  after_content: string;
  before_attributes?: string;
  after_attributes?: string;
  selection_before_start: number;
  selection_before_end: number;
  selection_after_start: number;
  selection_after_end: number;
  timestamp: number;
  group_id?: string;
}

export interface EngineActionOutcome {
  ok: boolean;
  code: number;
  message: string;
  transition: EngineTransitionResult | null;
  undoStack: StackSnapshot;
  redoStack: StackSnapshot;
}

class SmartWriteWasmBridge {
  private module: SmartWriteWasmModule | null = null;

  async ensureReady(): Promise<SmartWriteWasmModule> {
    if (!this.module) {
      this.module = await loadSmartWriteWasm();
    }
    return this.module;
  }

  isReady(): boolean {
    return this.module !== null;
  }

  private readAndFreeString(mod: SmartWriteWasmModule, ptr: number): string {
    if (!ptr) return '';
    try {
      return mod.UTF8ToString(ptr);
    } finally {
      mod._engine_free_string(ptr);
    }
  }

  private callJson<T>(mod: SmartWriteWasmModule, fnName: string, args: Array<number | string> = []): T {
    const argTypes = args.map((a) => (typeof a === 'number' ? 'number' : 'string'));
    const ptr = mod.ccall(fnName, 'number', argTypes, args);
    const raw = this.readAndFreeString(mod, ptr);
    if (!raw) {
      throw new Error(`WASM call ${fnName} returned empty output`);
    }
    return JSON.parse(raw) as T;
  }

  getLastError(mod: SmartWriteWasmModule): { code: number; message: string } {
    const code = mod._engine_get_last_error_code();
    const ptr = mod._engine_get_last_error_message();
    const message = this.readAndFreeString(mod, ptr);
    return { code, message };
  }

  async resetDocument(documentId: string, branchId: string, initialText: string): Promise<void> {
    const mod = await this.ensureReady();
    const rc = mod.ccall(
      'engine_reset_document',
      'number',
      ['string', 'string', 'string'],
      [documentId, branchId, initialText]
    );
    if (rc !== 0) {
      const err = this.getLastError(mod);
      throw new Error(err.message || `Failed to reset document (${rc})`);
    }
  }

  async configure(options: { maxCapacity?: number; groupingIntervalMs?: number }): Promise<void> {
    const mod = await this.ensureReady();
    if (typeof options.maxCapacity === 'number') {
      mod._engine_set_stack_max_capacity(Math.max(1, Math.floor(options.maxCapacity)));
    }
    if (typeof options.groupingIntervalMs === 'number') {
      mod._engine_set_grouping_interval(Math.max(0, Math.floor(options.groupingIntervalMs)));
    }
  }

  async recordOperation(input: RecordOperationInput): Promise<EngineActionOutcome> {
    const mod = await this.ensureReady();
    const payload = JSON.stringify({
      ...input,
      before_attributes: input.before_attributes ?? '{}',
      after_attributes: input.after_attributes ?? '{}',
      group_id: input.group_id ?? '',
    });

    const rc = mod.ccall('engine_record_operation', 'number', ['string'], [payload]);
    const err = this.getLastError(mod);
    const undoStack = this.callJson<StackSnapshot>(mod, 'engine_get_undo_stack_json');
    const redoStack = this.callJson<StackSnapshot>(mod, 'engine_get_redo_stack_json');
    const transition =
      rc === 0
        ? this.callJson<EngineTransitionResult>(mod, 'engine_get_last_transition_json')
        : null;

    return {
      ok: rc === 0,
      code: rc,
      message: err.message,
      transition,
      undoStack,
      redoStack,
    };
  }

  async undo(): Promise<EngineActionOutcome> {
    const mod = await this.ensureReady();
    const rc = mod._engine_undo();
    const err = this.getLastError(mod);
    const undoStack = this.callJson<StackSnapshot>(mod, 'engine_get_undo_stack_json');
    const redoStack = this.callJson<StackSnapshot>(mod, 'engine_get_redo_stack_json');
    const transition =
      rc === 0
        ? this.callJson<EngineTransitionResult>(mod, 'engine_get_last_transition_json')
        : null;

    return {
      ok: rc === 0,
      code: rc,
      message: err.message,
      transition,
      undoStack,
      redoStack,
    };
  }

  async redo(): Promise<EngineActionOutcome> {
    const mod = await this.ensureReady();
    const rc = mod._engine_redo();
    const err = this.getLastError(mod);
    const undoStack = this.callJson<StackSnapshot>(mod, 'engine_get_undo_stack_json');
    const redoStack = this.callJson<StackSnapshot>(mod, 'engine_get_redo_stack_json');
    const transition =
      rc === 0
        ? this.callJson<EngineTransitionResult>(mod, 'engine_get_last_transition_json')
        : null;

    return {
      ok: rc === 0,
      code: rc,
      message: err.message,
      transition,
      undoStack,
      redoStack,
    };
  }

  async clearHistory(): Promise<void> {
    const mod = await this.ensureReady();
    mod._engine_clear_history();
  }

  async getSnapshot(): Promise<{
    document: DocumentStateSnapshot;
    undoStack: StackSnapshot;
    redoStack: StackSnapshot;
    stats: EngineStats;
    canUndo: boolean;
    canRedo: boolean;
  }> {
    const mod = await this.ensureReady();
    return {
      document: this.callJson<DocumentStateSnapshot>(mod, 'engine_get_document_state_json'),
      undoStack: this.callJson<StackSnapshot>(mod, 'engine_get_undo_stack_json'),
      redoStack: this.callJson<StackSnapshot>(mod, 'engine_get_redo_stack_json'),
      stats: this.callJson<EngineStats>(mod, 'engine_get_stats_json'),
      canUndo: mod._engine_can_undo() === 1,
      canRedo: mod._engine_can_redo() === 1,
    };
  }

  async getHistory(): Promise<HistoryLogEntry[]> {
    const mod = await this.ensureReady();
    const res = this.callJson<{ count: number; entries: HistoryLogEntry[] }>(
      mod,
      'engine_get_history_json'
    );
    return res.entries;
  }

  async replayProject(initialText: string, targetIndex: number): Promise<ReplayProjection> {
    const mod = await this.ensureReady();
    return this.callJson<ReplayProjection>(mod, 'engine_replay_project_json', [
      initialText,
      targetIndex,
    ]);
  }

  async computeChecksum(contentText: string, contentAttributes = '{}'): Promise<string> {
    const mod = await this.ensureReady();
    const ptr = mod.ccall(
      'engine_compute_checksum',
      'number',
      ['string', 'string'],
      [contentText, contentAttributes]
    );
    return this.readAndFreeString(mod, ptr);
  }

  async verifyChecksum(
    contentText: string,
    contentAttributes: string,
    expectedChecksum: string
  ): Promise<boolean> {
    const mod = await this.ensureReady();
    const rc = mod.ccall(
      'engine_verify_checksum',
      'number',
      ['string', 'string', 'string'],
      [contentText, contentAttributes, expectedChecksum]
    );
    return rc === 0;
  }

  /* -------- Stack Laboratory (Backed by C Stack instance) -------- */

  async labInit(maxCapacity: number): Promise<StackSnapshot> {
    const mod = await this.ensureReady();
    const rc = mod._lab_stack_init(maxCapacity);
    if (rc !== 0) {
      throw new Error(this.getLastError(mod).message);
    }
    return this.callJson<StackSnapshot>(mod, 'lab_stack_to_json');
  }

  async labPush(label: string, opType: OperationType): Promise<{
    ok: boolean;
    code: number;
    message: string;
    stack: StackSnapshot;
  }> {
    const mod = await this.ensureReady();
    const rc = mod.ccall('lab_stack_push', 'number', ['string', 'string'], [label, opType]);
    const err = this.getLastError(mod);
    const stack = this.callJson<StackSnapshot>(mod, 'lab_stack_to_json');
    return { ok: rc === 0, code: rc, message: err.message, stack };
  }

  async labPop(): Promise<{
    ok: boolean;
    message: string;
    popped: EditOperationRecord | null;
    stack: StackSnapshot;
  }> {
    const mod = await this.ensureReady();
    const ptr = mod.ccall('lab_stack_pop', 'number', [], []);
    const raw = this.readAndFreeString(mod, ptr);
    const err = this.getLastError(mod);
    const stack = this.callJson<StackSnapshot>(mod, 'lab_stack_to_json');
    return {
      ok: Boolean(raw),
      message: err.message,
      popped: raw ? (JSON.parse(raw) as EditOperationRecord) : null,
      stack,
    };
  }

  async labPeek(): Promise<{
    ok: boolean;
    message: string;
    top: EditOperationRecord | null;
    stack: StackSnapshot;
  }> {
    const mod = await this.ensureReady();
    const ptr = mod.ccall('lab_stack_peek', 'number', [], []);
    const raw = this.readAndFreeString(mod, ptr);
    const err = this.getLastError(mod);
    const stack = this.callJson<StackSnapshot>(mod, 'lab_stack_to_json');
    return {
      ok: Boolean(raw),
      message: err.message,
      top: raw ? (JSON.parse(raw) as EditOperationRecord) : null,
      stack,
    };
  }

  async labStatus(): Promise<{
    isEmpty: boolean;
    isFull: boolean;
    size: number;
    capacity: number;
    stack: StackSnapshot;
  }> {
    const mod = await this.ensureReady();
    return {
      isEmpty: mod._lab_stack_is_empty() === 1,
      isFull: mod._lab_stack_is_full() === 1,
      size: mod._lab_stack_size(),
      capacity: mod._lab_stack_capacity(),
      stack: this.callJson<StackSnapshot>(mod, 'lab_stack_to_json'),
    };
  }

  async labClear(): Promise<StackSnapshot> {
    const mod = await this.ensureReady();
    mod._lab_stack_clear();
    return this.callJson<StackSnapshot>(mod, 'lab_stack_to_json');
  }
}

export const stackEngine = new SmartWriteWasmBridge();
