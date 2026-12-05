# SmartWrite — C Stack & Undo/Redo Algorithm Specification

## 1. Data Structures

### 1.1 `EditOperation`
Every document mutation is encapsulated in a heap-allocated `EditOperation` record owned by a `Stack` (or cloned into `HistoryLog`):

- `operation_id` (unique string)
- `operation_type` (`OP_INSERT = 1`, `OP_DELETE = 2`, `OP_REPLACE = 3`, `OP_FORMAT = 4`, `OP_PASTE = 5`)
- `document_id`, `branch_id`
- `position` (0-based byte/character offset in C document buffer)
- `length` (affected length for formatting/ranges)
- `before_content`, `after_content` (heap strings; exact text removed/added)
- `before_attributes`, `after_attributes` (heap JSON strings; formatting marks & ProseMirror delta metadata)
- `selection_before_start`, `selection_before_end`
- `selection_after_start`, `selection_after_end`
- `timestamp` (Unix ms)
- `group_id` (typing group identifier)

### 1.2 `Stack`
Two independent `Stack` instances (`undo_stack` and `redo_stack`) use the same custom C dynamic-array Stack:

```c
typedef struct {
    EditOperation **items;
    int top;
    size_t size;
    size_t capacity;
    size_t max_capacity;
} Stack;
```

- `top == -1` when empty; otherwise `top == (int)(size - 1)`.
- `stack_push`: O(1) amortized; doubles `capacity` up to `max_capacity` (`0` = unbounded until memory exhaustion, or configured cap).
- `stack_pop`: O(1); transfers `EditOperation *` ownership to caller.
- `stack_peek`: O(1); returns read-only `const EditOperation *`.
- `stack_is_empty`: O(1).
- `stack_is_full`: O(1); true when `max_capacity > 0 && size >= max_capacity`.
- `stack_size`: O(1).
- `stack_clear`: O(n); invokes `operation_destroy` on every element and resets `top = -1`, `size = 0`.

## 2. Transactional Atomicity & Ownership

1. **New Edit (`engine_record_operation`)**:
   - Parse and validate `EditOperation` from JSON.
   - Validate `position` and `before_content` against `DocumentState`.
   - Ensure `undo_stack` can accept a new push (if `max_capacity` reached, evict oldest or return capacity error per policy — default: if `max_capacity > 0 && is_full`, check `stack_ensure_capacity_for_push`).
   - Apply change to `DocumentState` (`doc_apply`, reallocating *before* mutating bytes).
   - Clear `redo_stack` (`stack_clear(&redo_stack)`).
   - Push operation onto `undo_stack` (or coalesce if typing-group conditions hold).
   - Append a deep clone to chronological `HistoryLog`.
2. **Undo (`undo_execute`)**:
   - Check `stack_is_empty(&undo_stack)` -> return `SW_ERR_STACK_EMPTY`.
   - Peek top operation `op`.
   - Validate `doc_can_apply_inverse(doc, op)`.
   - Pre-ensure `redo_stack` has capacity (`stack_ensure_capacity_for_push(&redo_stack)`).
   - Apply inverse to `doc` (`doc_apply_inverse(doc, op)`).
   - Pop pointer from `undo_stack` and push exact same pointer onto `redo_stack` (O(1) ownership transfer, zero duplicate operation allocation).
3. **Redo (`redo_execute`)**:
   - Check `stack_is_empty(&redo_stack)` -> return `SW_ERR_STACK_EMPTY`.
   - Peek top operation `op`.
   - Validate `doc_can_apply(doc, op)`.
   - Pre-ensure `undo_stack` has capacity.
   - Reapply operation to `doc` (`doc_apply(doc, op)`).
   - Pop pointer from `redo_stack` and push exact same pointer onto `undo_stack` (O(1) ownership transfer).
