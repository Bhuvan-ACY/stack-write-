# SmartWrite — Testing Strategy & Verification Matrix

## 1. C Unit Tests (`c-engine/tests/`)
- `test_stack.c`: Init, Push, Pop (LIFO order), Peek, isEmpty, isFull, Size, dynamic capacity doubling, fixed-capacity overflow, underflow, Clear, two independent Stacks, zero active allocations.
- `test_operation.c`: Operation validation, JSON serialization/deserialization roundtrip, UTF-8/UTF-16 surrogate pair indexing, all 5 edit operations (`INSERT`, `DELETE`, `REPLACE`, `FORMAT`, `PASTE`), inverse application, invalid position rejection.
- `test_undo.c`: Sequential Undo, cursor/selection restoration, formatting restoration, transactional atomicity on redo capacity limit, typing coalescing.
- `test_redo.c`: Sequential Redo, mandatory Redo Stack clearing on new edit after Undo (`Insert A, B, C -> Undo -> Insert D => ABD`), formatting reapplication.
- `test_history.c`: Chronological `HistoryLog`, isolated Replay projection (`history_replay_project_json`), `BranchManager`, `CheckpointManager`, `RecoveryManager` FNV-1a checksum verification and corruption detection.
- `test_memory.c`: End-to-end engine API + Stack Laboratory + OOM allocation fault-injection sweep verifying zero memory leaks and state consistency.

## 2. WebAssembly Integration Tests
- Load compiled `smartwrite.js` / `smartwrite.wasm` via Node or browser Vitest.
- Verify all exported functions, JSON serialization across JS-WASM heap, string freeing, and parity with native C unit tests.

## 3. Frontend & E2E Tests
- Vitest + React Testing Library for WASM bridge, TipTap history-disabled editing synchronization, Stack panels, Recovery IndexedDB, and UI flows.
- Production Vite build + browser verification.
