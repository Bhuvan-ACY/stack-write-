# SmartWrite — System Architecture

## 1. Architecture Overview

SmartWrite follows a modular client-side architecture with a C-based Stack engine compiled into WebAssembly (WASM).

The React frontend handles the user interface and document editing experience, while the C engine manages the actual Undo and Redo operations using two independent Stack data structures.

Supabase provides authentication and persistent document storage.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Rich Text Editor | TipTap / ProseMirror |
| Animations | Framer Motion |
| Core Logic | C Programming |
| Compilation | Emscripten |
| Execution | WebAssembly |
| Communication | JavaScript-WASM Bridge |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Local Recovery | IndexedDB |
| Deployment | Vercel |

## 3. High-Level Architecture

```text
                 USER
                  |
                  v
          REACT FRONTEND
                  |
          +-------+-------+
          |               |
          v               v
     TEXT EDITOR     UI COMPONENTS
          |          Dashboard
          |          Stack Visualization
          |          History Timeline
          |          Branches / Checkpoints
          |               |
          +-------+-------+
                  |
                  v
          JAVASCRIPT-WASM BRIDGE
                  |
                  v
          C STACK ENGINE (WASM)
                  |
          +-------+-------+
          |               |
          v               v
       UNDO STACK      REDO STACK
          |               |
          +-------+-------+
                  |
                  v
          OPERATION HISTORY
                  |
          +-------+--------+
          |                |
          v                v
    VERSION MANAGEMENT   RECOVERY
    Branches              Snapshots
    Checkpoints           Recovery Journal
    Replay
                  
          |
          v
       SUPABASE
          |
          +-- Authentication
          +-- PostgreSQL
          +-- Document Storage
```

## 4. Core C Engine Architecture

The C engine is the central component responsible for Undo and Redo.

### Main Modules

| Module | Responsibility |
|---|---|
| stack.c | Stack implementation and operations |
| operation.c | Editing operation records |
| undo.c | Undo algorithm |
| redo.c | Redo algorithm |
| history.c | Operation history management |
| branch.c | Time branch management |
| checkpoint.c | Named checkpoint management |
| recovery.c | Recovery data handling |

### Stack Structure

Two independent Stack instances are maintained:

```c
Stack undoStack;
Stack redoStack;
```

### Supported Operations

- Push
- Pop
- Peek
- isEmpty
- isFull
- Size
- Clear
- Undo
- Redo

### Editing Operations

- INSERT
- DELETE
- REPLACE
- FORMAT
- PASTE

## 5. Undo/Redo Workflow

### New Editing Operation

```text
User Edit
   |
   v
Create Operation Record
   |
   v
Apply Document Change
   |
   v
Push into Undo Stack
   |
   v
Clear Redo Stack
```

### Undo

```text
Check Undo Stack
       |
       v
Pop Latest Operation
       |
       v
Apply Inverse Operation
       |
       v
Push into Redo Stack
```

### Redo

```text
Check Redo Stack
       |
       v
Pop Latest Operation
       |
       v
Reapply Operation
       |
       v
Push into Undo Stack
```

All authoritative Stack operations and Undo/Redo algorithms execute in C through WebAssembly.

## 6. Advanced History Architecture

| Feature | Responsibility |
|---|---|
| Time Branches | Maintain independent editing paths |
| Named Checkpoints | Store named document snapshots |
| Replay Mode | Replay chronological editing operations |
| Crash Recovery | Restore documents using persistent snapshots and recovery journals |
| History Timeline | Display chronological editing activity |

These features operate separately from the active Undo and Redo Stacks.

## 7. Data Storage Architecture

### Supabase PostgreSQL

- profiles
- documents
- document_versions
- branches
- checkpoints
- edit_history
- recovery_sessions
- recovery_snapshots
- user_settings

### IndexedDB

Used for:

- Local autosave.
- Recovery snapshots.
- Recovery journal.
- Temporary document state.

WASM memory is temporary and must not be treated as persistent storage.

## 8. Frontend Architecture

```text
src/
├── components/
│   ├── editor/
│   ├── toolbar/
│   ├── stack/
│   ├── history/
│   ├── branches/
│   ├── checkpoints/
│   └── replay/
│
├── pages/
│   ├── Landing.tsx
│   ├── Dashboard.tsx
│   ├── Editor.tsx
│   ├── History.tsx
│   ├── StackLab.tsx
│   ├── Learning.tsx
│   ├── Recovery.tsx
│   └── Settings.tsx
│
├── services/
│   ├── wasm/
│   ├── supabase/
│   ├── documentService.ts
│   └── recoveryService.ts
│
├── hooks/
├── context/
├── types/
└── utils/
```

## 9. Development Workflow

1. Design and implement Stack in C.
2. Implement Undo and Redo algorithms in C.
3. Test the C engine independently.
4. Compile C into WebAssembly using Emscripten.
5. Integrate WASM with React.
6. Build the rich-text editor.
7. Implement Stack visualization.
8. Implement branches, checkpoints, and replay.
9. Integrate Supabase.
10. Implement crash recovery.
11. Perform integration and end-to-end testing.
12. Deploy using Vercel.

## 10. Architectural Constraints

- C must implement the actual Stack data structure.
- C must control the authoritative Undo and Redo operations.
- Two independent Stacks must be maintained.
- WebAssembly must execute the C engine in the browser.
- JavaScript must act only as the communication bridge and UI integration layer.
- Built-in editor Undo/Redo history must not replace the C implementation.
- Branches, checkpoints, replay, and recovery must remain separate from active Stack management.
- All document and recovery data must be persisted independently of WASM memory.

---

**Architecture Principle:** React manages the interface, C manages Stack-based Undo/Redo, WebAssembly connects C to the browser, and Supabase provides persistent application data.