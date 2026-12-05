# SmartWrite — WebAssembly Integration Contract

## 1. Exported C Functions (`c-engine/include/smartwrite_engine.h`)

All functions validate arguments, check initialization state, and never leak raw internal `Stack` or `EditOperation` pointers across the boundary.

### Core Lifecycle & Undo/Redo API
- `int engine_initialize(void)` — Initializes `DocumentState`, `undo_stack`, `redo_stack`, `lab_stack`, `HistoryLog`, `BranchManager`, `CheckpointManager`, and `RecoveryManager`. Returns `0` (`SW_OK`) on success.
- `void engine_destroy(void)` — Releases all heap memory across both stacks, document buffer, history, branches, checkpoints, and recovery records.
- `int engine_record_operation(const char *operation_json)` — Parses UTF-8 JSON operation record, validates against `DocumentState`, applies edit, clears `redo_stack`, pushes onto `undo_stack`.
- `int engine_undo(void)` — Authoritative C Undo. Returns `0` on success, `-4` (`SW_ERR_STACK_EMPTY`) if empty.
- `int engine_redo(void)` — Authoritative C Redo. Returns `0` on success, `-4` (`SW_ERR_STACK_EMPTY`) if empty.
- `int engine_can_undo(void)` — Returns `1` if `undo_stack` is non-empty, `0` otherwise.
- `int engine_can_redo(void)` — Returns `1` if `redo_stack` is non-empty, `0` otherwise.
- `int engine_get_undo_size(void)` — Returns current `undo_stack` size.
- `int engine_get_redo_size(void)` — Returns current `redo_stack` size.
- `int engine_clear_history(void)` — Clears both `undo_stack` and `redo_stack`.

### Memory Ownership Contract
- Input `const char *` strings passed from JavaScript via `stringToUTF8` / `ccall` are owned and freed by the JavaScript caller (or managed by `ccall` temporary stack). C copies needed strings internally.
- Returned `char *` strings (e.g. `engine_get_undo_stack_json()`, `engine_get_document_state_json()`) are heap-allocated in C WASM memory. JavaScript **must** read them via `UTF8ToString(ptr)` and immediately call `engine_free_string(ptr)` (`_free`) in a `try/finally` block.
- JavaScript must never retain raw `ptr` addresses across WASM calls.

### Stack Laboratory API
- `int lab_stack_init(int capacity)`
- `int lab_stack_push(const char *label, const char *op_type)`
- `char *lab_stack_pop(void)`
- `char *lab_stack_peek(void)`
- `int lab_stack_is_empty(void)`
- `int lab_stack_is_full(void)`
- `int lab_stack_size(void)`
- `int lab_stack_capacity(void)`
- `int lab_stack_clear(void)`
- `char *lab_stack_to_json(void)`
