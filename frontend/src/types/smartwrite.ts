export type OperationType = 'INSERT' | 'DELETE' | 'REPLACE' | 'FORMAT' | 'PASTE';

export interface EditOperationRecord {
  operation_id: string;
  operation_type: OperationType;
  document_id: string;
  branch_id: string;
  position: number;
  length: number;
  before_content: string;
  after_content: string;
  before_attributes: string;
  after_attributes: string;
  selection_before_start: number;
  selection_before_end: number;
  selection_after_start: number;
  selection_after_end: number;
  timestamp: number;
  group_id: string;
}

export interface StackSnapshot {
  name: string;
  top: number;
  size: number;
  capacity: number;
  max_capacity: number;
  is_empty: boolean;
  is_full: boolean;
  items: EditOperationRecord[];
}

export interface DocumentStateSnapshot {
  document_id: string;
  branch_id: string;
  text: string;
  byte_length: number;
  utf16_length: number;
  cursor_start: number;
  cursor_end: number;
  version: number;
  format_spans: Array<{ start: number; end: number; attributes: string }>;
}

export interface EngineTransitionResult {
  action: 'INIT' | 'EDIT' | 'UNDO' | 'REDO' | 'CLEAR' | 'RESET' | 'NONE';
  document: DocumentStateSnapshot;
  operation: EditOperationRecord | null;
}

export interface EngineStats {
  total_ops_recorded: number;
  total_undos: number;
  total_redos: number;
  undo_size: number;
  redo_size: number;
  history_count: number;
}

export interface HistoryLogEntry {
  sequence_number: number;
  action_kind: 'EDIT' | 'UNDO' | 'REDO' | 'CHECKPOINT' | 'BRANCH';
  recorded_at: number;
  summary: string;
  operation: EditOperationRecord | null;
}

export interface ReplayProjection {
  target_index: number;
  total_count: number;
  document: DocumentStateSnapshot;
  undo_stack: StackSnapshot;
  redo_stack: StackSnapshot;
  active_operation: EditOperationRecord | null;
}

export interface SmartWriteDocument {
  id: string;
  user_id: string;
  title: string;
  content_text: string;
  content_json: Record<string, unknown>;
  active_branch_key: string;
  word_count: number;
  char_count: number;
  total_operations: number;
  total_undos: number;
  total_redos: number;
  is_archived: boolean;
  last_saved_at: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentBranch {
  id: string;
  document_id: string;
  branch_key: string;
  branch_name: string;
  parent_branch_key: string | null;
  parent_version: number;
  snapshot_text: string;
  snapshot_json: Record<string, unknown>;
  operation_count: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentCheckpoint {
  id: string;
  document_id: string;
  branch_key: string;
  name: string;
  description: string;
  version_number: number;
  snapshot_text: string;
  snapshot_json: Record<string, unknown>;
  is_favorite: boolean;
  is_automatic: boolean;
  created_at: string;
}

export interface RecoveryRecord {
  id: string;
  session_id: string;
  document_id: string;
  document_title: string;
  branch_key: string;
  content_text: string;
  content_json: Record<string, unknown>;
  checksum: string;
  op_count: number;
  status: 'active' | 'interrupted' | 'recovered' | 'discarded' | 'clean_exit';
  last_saved_at: string;
  created_at: string;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  font_family: 'Inter' | 'Space Grotesk' | 'JetBrains Mono' | 'Georgia';
  font_size: number;
  editor_width: 'narrow' | 'standard' | 'wide';
  line_spacing: number;
  autosave_interval_sec: number;
  recovery_interval_sec: number;
  grouping_interval_ms: number;
  stack_max_capacity: number;
  show_stack_details: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  display_name: string;
  mode: 'supabase' | 'local';
}
