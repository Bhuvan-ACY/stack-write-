# SmartWrite — Development Rules and Implementation Standards

## 1. Project Overview

**Project Name:** SmartWrite — Stack-Based Smart Undo/Redo Text Editor

**Core Objective:** Build a web-based text editor that demonstrates the practical implementation of the Stack data structure through custom Undo and Redo algorithms written entirely in C.

The C implementation must be compiled into WebAssembly (WASM) using Emscripten and integrated into a React-based frontend.

### Fundamental Architecture Rule

- C is responsible for the actual Stack implementation.
- C is responsible for all authoritative Undo and Redo operations.
- WebAssembly provides the execution bridge between C and the browser.
- React and TypeScript manage the user interface and frontend interactions.
- Supabase manages authentication and persistent application data.
- IndexedDB supports local document persistence and crash recovery.

**The project must demonstrate a genuine C-based Stack implementation, not a JavaScript simulation of a Stack.**

---

## 2. Strict Technology Stack

Use the following technologies according to their assigned responsibilities.

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React + Vite | Application interface |
| Language | TypeScript | Frontend logic and type safety |
| Styling | Tailwind CSS | Styling and responsive layouts |
| UI Components | shadcn/ui | Reusable UI components |
| Routing | React Router | Application navigation |
| Server State | TanStack Query | Server data synchronization |
| Text Editor | TipTap / ProseMirror | Text editing interface |
| Animations | Framer Motion | UI animations |
| Core Engine | C | Stack and Undo/Redo algorithms |
| Compilation | Emscripten | Compile C into WASM |
| Runtime | WebAssembly | Execute C engine in browser |
| Backend | Supabase | Backend-as-a-Service |
| Database | PostgreSQL | Persistent application data |
| Authentication | Supabase Auth | User authentication |
| Local Persistence | IndexedDB | Local documents and recovery |
| Unit Testing | C testing framework | Test C implementation |
| Frontend Testing | Vitest | Frontend unit tests |
| E2E Testing | Playwright | End-to-end testing |
| Deployment | Vercel | Frontend deployment |

### Technology Restrictions

1. Do not introduce Node.js or Express as a custom backend.
2. Do not implement the Stack using JavaScript arrays.
3. Do not use JavaScript objects as authoritative Undo/Redo stacks.
4. Do not use editor-native history as the actual Undo/Redo engine.
5. Do not replace C algorithms with TypeScript implementations.
6. Do not introduce unnecessary technologies without architectural justification.

---

## 3. Mandatory C-Based Implementation Rules

### 3.1 Stack Implementation

Implement the Stack data structure manually in C.

The implementation must include:

- Stack initialization.
- Push operation.
- Pop operation.
- Peek operation.
- isEmpty operation.
- isFull operation.
- Size operation.
- Clear operation.
- Dynamic memory allocation.
- Dynamic capacity management.
- Underflow handling.
- Allocation failure handling.
- Proper memory deallocation.

Do not use an existing Stack library or framework.

### 3.2 Two Independent Stack Instances

The application must maintain two separate Stack instances in C:

**Undo Stack**
- Stores operations that can be reversed.
- Receives operations when the user performs a new edit.
- Receives operations moved back from the Redo Stack after a Redo operation.

**Redo Stack**
- Stores operations that have been undone.
- Receives operations moved from the Undo Stack after an Undo operation.
- Is cleared whenever a new edit is performed after an Undo.

Both stacks must use the same custom C Stack implementation but maintain independent storage and state.

### 3.3 C Stack Structure

Use a well-defined C structure.

Example starting point:

```c
typedef struct {
    EditOperation **items;
    size_t top;
    size_t size;
    size_t capacity;
} Stack;
```

Refine this structure as needed.

Requirements:

- Define clear ownership of every allocated operation.
- Avoid shallow-copying dynamically allocated operation records.
- Prevent memory leaks and double-free errors.
- Validate stack capacity before insertion.
- Handle empty-stack operations safely.
- Use meaningful return codes.
- Keep Stack implementation separate from Undo/Redo logic.

### 3.4 Required C Modules

Organize the C engine into independent modules.

```text
c-engine/
├── include/
│   ├── stack.h
│   ├── operation.h
│   ├── undo.h
│   ├── redo.h
│   ├── history.h
│   ├── branch.h
│   ├── checkpoint.h
│   └── recovery.h
│
├── src/
│   ├── main.c
│   ├── stack.c
│   ├── operation.c
│   ├── undo.c
│   ├── redo.c
│   ├── history.c
│   ├── branch.c
│   ├── checkpoint.c
│   └── recovery.c
│
├── tests/
│   ├── test_stack.c
│   ├── test_operation.c
│   ├── test_undo.c
│   ├── test_redo.c
│   ├── test_history.c
│   └── test_memory.c
│
└── Makefile
```

Keep each module focused on its own responsibility.

---

## 4. Operation Management Rules

Every document modification must be represented by a structured operation record.

### Supported Operations

1. INSERT
2. DELETE
3. REPLACE
4. FORMAT
5. PASTE

### Operation Record Requirements

Each operation must contain sufficient information to reverse and reapply the modification.

Include:

- Unique operation ID.
- Operation type.
- Document ID.
- Branch ID.
- Document position or range.
- Previous content.
- New content.
- Previous formatting attributes.
- New formatting attributes.
- Selection before the operation.
- Selection after the operation.
- Timestamp.
- Grouping identifier.

Use appropriate C structures and define memory ownership explicitly.

### Operation Rules

1. Every modification must generate a valid operation record.
2. The record must contain sufficient information for its inverse operation.
3. Operations must be validated before being applied.
4. The original information must remain available until the operation is safely committed.
5. Memory ownership must be clearly defined.
6. Invalid operations must not corrupt document state.
7. Operations must preserve the necessary cursor and selection information.

---

## 5. Strict Undo Algorithm Rules

Undo must be implemented in C.

### Required Undo Workflow

1. Check whether the Undo Stack is empty.
2. If empty, return an appropriate error or no-operation status.
3. Inspect the top operation using Peek.
4. Validate the operation.
5. Construct or execute its inverse.
6. Apply the inverse modification to the document.
7. Move the operation from the Undo Stack to the Redo Stack.
8. Restore the previous cursor and selection state.
9. Return the updated document and Stack information.

### Undo Requirements

- Undo must support all implemented operation types.
- Undo must preserve operation order.
- Undo must not lose operation metadata.
- Undo must handle allocation and document-application failures.
- Undo must maintain consistency between document state and both stacks.
- Undo must not be implemented in TypeScript or JavaScript.

---

## 6. Strict Redo Algorithm Rules

Redo must be implemented in C.

### Required Redo Workflow

1. Check whether the Redo Stack is empty.
2. If empty, return an appropriate error or no-operation status.
3. Inspect the top operation using Peek.
4. Validate the operation.
5. Reapply the original modification.
6. Move the operation from the Redo Stack to the Undo Stack.
7. Restore the appropriate cursor and selection state.
8. Return the updated document and Stack information.

### Redo Requirements

- Redo must reapply the original operation correctly.
- Redo must preserve the original operation metadata.
- Redo must not create duplicate operation records.
- Redo must maintain Stack consistency.
- Redo must be implemented entirely in C.

---

## 7. Critical New-Edit Behaviour

A new edit after Undo must clear the Redo Stack.

Example:

```text
Initial document: ""

Insert A
Insert B
Insert C

Document: ABC
Undo Stack: [A, B, C]
Redo Stack: []

Undo

Document: AB
Undo Stack: [A, B]
Redo Stack: [C]

Insert D

Document: ABD
Undo Stack: [A, B, D]
Redo Stack: []
```

This behaviour is mandatory.

The clearing of the Redo Stack must be performed through the C engine, not through frontend logic.

---

## 8. Atomicity and Error Handling

All operations must maintain consistency between document content and Stack state.

### Transactional Requirements

A failed edit, Undo, or Redo must not leave the document and stacks in an inconsistent state.

Before committing an operation:

1. Validate all required inputs.
2. Validate document position and range.
3. Ensure required memory allocations succeed.
4. Prepare the operation and its inverse.
5. Apply the document modification safely.
6. Commit the Stack transition only when the operation can complete successfully.

If any step fails, preserve the previous valid state.

### Required Error Handling

Handle:

- Empty Stack.
- Invalid operation.
- Invalid document position.
- Invalid selection range.
- Memory allocation failure.
- Stack capacity failure.
- WASM initialization failure.
- Invalid serialized data.
- Document synchronization failure.
- Persistence failure.

Never silently ignore an error.

---

## 9. C and WebAssembly Integration Rules

Compile the C engine into WebAssembly using Emscripten.

### Mandatory Rules

1. C source code remains the authoritative implementation.
2. Compile C modules into WASM.
3. Load the WASM module through a dedicated frontend service.
4. Communicate with C through a clearly defined API.
5. Never recreate the Stack logic inside the WASM bridge.
6. Do not expose unsafe C memory pointers to React.
7. Define memory allocation and deallocation responsibilities.
8. Handle WASM initialization and runtime errors.
9. Validate all values crossing the JavaScript-WASM boundary.
10. Keep the bridge separate from UI components.

### Suggested C API

```c
int engine_initialize(void);

int engine_record_operation(
    const char *operation_json
);

int engine_undo(void);

int engine_redo(void);

int engine_can_undo(void);

int engine_can_redo(void);

int engine_get_undo_size(void);

int engine_get_redo_size(void);

int engine_clear_history(void);

void engine_destroy(void);
```

Extend this API when necessary.

Every exported function must have a clearly documented purpose, input format, output format, and memory ownership contract.

### Emscripten Rules

- Use Emscripten for compilation.
- Keep build configuration reproducible.
- Export only the required functions.
- Include the required runtime methods.
- Verify generated JavaScript and WASM files.
- Test the compiled engine independently before frontend integration.

---

## 10. Frontend Implementation Rules

React and TypeScript are responsible for presentation and interaction, not the authoritative Stack algorithms.

### Frontend Responsibilities

- Render the text editor.
- Render formatting controls.
- Capture editor transactions.
- Serialize operation information.
- Send requests to the WASM bridge.
- Display updated document content.
- Display Undo and Redo availability.
- Visualize actual Stack contents.
- Display operation history.
- Manage navigation and application state.
- Handle authentication and persistence.

### Strict Restrictions

The frontend must not:

- Maintain authoritative Undo and Redo arrays.
- Implement Push or Pop as substitutes for C functions.
- Decide Undo or Redo operation ordering independently.
- Clear Redo history independently.
- Use editor-native history as the authoritative mechanism.
- Display fabricated Stack information.

The UI must obtain Stack state and operation metadata from the C engine.

### Editor Integration

TipTap/ProseMirror may be used for editing and rendering.

However:

- Disable or bypass built-in history.
- Do not install or rely on its history extension for authoritative Undo/Redo.
- Capture document changes through the editor transaction system.
- Convert changes into supported operation records.
- Submit operations to the C/WASM engine.
- Synchronize the resulting document state with the editor.
- Prevent recursive change events during synchronization.

The editor is the editing interface, not the history engine.

---

## 11. Stack Visualization Rules

The Stack visualization must represent the real state of the C implementation.

Display:

- Undo Stack.
- Redo Stack.
- Top element.
- Current Stack size.
- Stack capacity where applicable.
- Operation type.
- Operation ID.
- Operation order.
- Push and Pop activity.

### Visualization Restrictions

- Do not create a separate simulated Stack.
- Do not use hardcoded Stack elements.
- Do not calculate Stack contents independently in React.
- Retrieve actual Stack metadata through the C/WASM API.
- Refresh the visualization after every successful operation.

The visualization must accurately demonstrate the LIFO principle.

---

## 12. Advanced History Rules

Advanced features must remain architecturally separate from the active Undo and Redo stacks.

### 12.1 Chronological History

Maintain an ordered history of document operations.

Requirements:

- Preserve operation sequence.
- Store operation metadata.
- Associate operations with documents and branches.
- Support history inspection.
- Do not confuse chronological history with active Stack contents.

### 12.2 Time Branches

Implement independent document history branches.

Requirements:

- Unique branch identifier.
- Branch name.
- Parent branch or parent version.
- Creation timestamp.
- Modification timestamp.
- Independent history.
- Branch switching.
- Branch comparison.
- Branch rename and deletion.

Creating a branch must not destroy the source branch.

### 12.3 Named Checkpoints

Support named document snapshots.

Requirements:

- Checkpoint ID.
- Name.
- Description.
- Document snapshot.
- Timestamp.
- Preview.
- Restore.
- Rename.
- Delete.
- Compare.

Checkpoints must not be implemented as ordinary Undo Stack entries.

### 12.4 Replay Mode

Replay must use chronological operation history.

Requirements:

- Play.
- Pause.
- Resume.
- Previous operation.
- Next operation.
- Playback speed.
- Timeline navigation.
- Operation details.
- Visual change highlighting.

Replay must operate on a separate temporary document projection.

It must never mutate the live document or active Undo/Redo stacks.

---

## 13. Crash Recovery Rules

Implement recovery independently of WASM memory.

### Requirements

- Save document state periodically.
- Persist recovery snapshots.
- Maintain a recovery journal.
- Use IndexedDB for local recovery.
- Support optional Supabase synchronization.
- Detect interrupted sessions.
- Provide recovery preview.
- Restore or discard recovered state.
- Validate recovered data.
- Handle corrupted snapshots.
- Prevent duplicate recovery records.

Never assume that WASM memory survives a browser refresh or application restart.

Recovery data must be persisted outside the WASM runtime.

---

## 14. Database and Supabase Rules

Use Supabase as the backend service.

Suggested database tables:

- profiles
- documents
- document_versions
- branches
- checkpoints
- edit_history
- recovery_sessions
- recovery_snapshots
- user_settings

### Database Requirements

1. Use appropriate primary and foreign keys.
2. Associate documents with authenticated users.
3. Enable Row Level Security.
4. Write policies that enforce ownership.
5. Validate user input.
6. Avoid exposing the Supabase service-role key in the frontend.
7. Handle database errors.
8. Keep document persistence separate from in-memory Stack management.
9. Avoid storing a complete document snapshot for every keystroke.
10. Use snapshots and operation history efficiently.

Supabase must not replace the C Stack engine.

---

## 15. Memory Management Rules

Memory safety is mandatory.

### C Requirements

- Use malloc/calloc/realloc/free responsibly.
- Check every allocation result.
- Avoid dangling pointers.
- Avoid double-free errors.
- Avoid shallow copies of owned dynamic data.
- Define ownership for operation records.
- Free operation content and metadata correctly.
- Release all Stack resources during cleanup.
- Validate pointers before dereferencing.
- Use sanitizers during native C testing where available.

### WASM Requirements

- Define who allocates and frees serialized input.
- Define how returned strings are allocated and released.
- Avoid unnecessary data copying.
- Do not retain invalid frontend references to WASM memory.
- Clean up temporary buffers after use.

---

## 16. Performance Rules

- Stack Push should be O(1) amortized when using a dynamic array.
- Stack Pop should be O(1), excluding payload cleanup.
- Stack Peek should be O(1).
- isEmpty should be O(1).
- Size should be O(1).
- Stack Clear should be O(n) when allocated operation payloads require cleanup.
- Stack-to-Stack movement should be O(1) when ownership can be transferred safely.
- Document transformation complexity must be evaluated separately.
- Avoid unnecessary serialization.
- Avoid unnecessary WASM calls.
- Group continuous typing into sensible operations.
- Avoid creating excessive snapshots.
- Keep the editor responsive during large document operations.

Do not claim that all Undo/Redo operations are O(1). The Stack operation may be O(1), but applying the corresponding document modification can have additional costs.

---

## 17. Testing Rules

Testing is mandatory at every development phase.

### C Unit Tests

Test:

- Stack initialization.
- Push.
- Pop.
- Peek.
- isEmpty.
- isFull.
- Size.
- Clear.
- Dynamic resizing.
- Underflow.
- Allocation failures.
- Operation ownership.
- Undo.
- Redo.
- Multiple Undo operations.
- Multiple Redo operations.
- New edit after Undo.
- Memory cleanup.

### WASM Tests

Verify:

- Successful module initialization.
- Successful function exports.
- Correct input serialization.
- Correct output serialization.
- Correct Stack state.
- Error handling.
- Memory cleanup.
- Consistency with native C behaviour.

### Frontend Tests

Test:

- Editor interactions.
- Toolbar functionality.
- Keyboard shortcuts.
- Undo and Redo integration.
- Stack visualization.
- Document synchronization.
- Save and recovery.
- Authentication.
- Responsive layouts.

### End-to-End Tests

Verify complete workflows:

1. Create a document.
2. Insert text.
3. Delete text.
4. Replace text.
5. Apply formatting.
6. Undo multiple operations.
7. Redo multiple operations.
8. Undo and perform a new edit.
9. Verify Redo Stack is cleared.
10. Refresh the browser.
11. Recover the document.
12. Create and switch branches.
13. Create and restore checkpoints.
14. Replay historical operations.

All critical C and WASM tests must pass before considering the core engine complete.

---

## 18. Development Workflow Rules

Follow this implementation order.

### Phase 1 — Requirements and Architecture

- Review the PRD and architecture.
- Define operation structures.
- Define Stack structures.
- Define memory ownership.
- Define C APIs.
- Define Undo/Redo algorithms.
- Define WASM integration boundaries.

Do not start frontend implementation before the core architecture is clear.

### Phase 2 — Implement Stack in C

- Create Stack header and source files.
- Implement all required Stack operations.
- Implement dynamic resizing.
- Implement error handling.
- Write unit tests.
- Verify all tests.

### Phase 3 — Implement Undo/Redo in C

- Create operation structures.
- Implement operation validation.
- Implement inverse operations.
- Implement reapplication.
- Create independent Undo and Redo stacks.
- Implement Undo and Redo.
- Implement Redo clearing after a new edit.
- Test all supported operations.

### Phase 4 — Compile to WebAssembly

- Configure Emscripten.
- Compile the C engine.
- Export the required APIs.
- Load the WASM module independently.
- Verify all functions.
- Test error handling and memory ownership.

### Phase 5 — Frontend Foundation

- Configure React and TypeScript.
- Configure routing.
- Configure styling.
- Build the application layout.
- Implement authentication pages.
- Build dashboard and document management.

### Phase 6 — Editor Integration

- Integrate TipTap.
- Disable or bypass built-in history.
- Capture editor transactions.
- Serialize operations.
- Connect the WASM bridge.
- Synchronize document content.
- Implement keyboard shortcuts.

### Phase 7 — Stack Visualization

- Retrieve actual C Stack metadata.
- Build Undo and Redo Stack panels.
- Show operation details.
- Display Push and Pop activity.
- Verify visualization against the C engine.

### Phase 8 — Advanced History

- Chronological history.
- Branches.
- Named checkpoints.
- Version comparison.
- Replay mode.

### Phase 9 — Persistence and Recovery

- Integrate Supabase.
- Implement document persistence.
- Configure IndexedDB.
- Implement recovery snapshots.
- Implement recovery journal.
- Test browser refresh and interrupted sessions.

### Phase 10 — Final Testing and Deployment

- Run C tests.
- Run WASM tests.
- Run frontend tests.
- Run E2E tests.
- Test memory safety.
- Test RLS policies.
- Test responsive behaviour.
- Fix critical issues.
- Deploy to Vercel.

Do not skip phases or claim completion without verification.

---

## 19. UI/UX and Code Quality Rules

- Use a consistent design system.
- Maintain responsive layouts.
- Ensure accessible keyboard interactions.
- Provide clear loading, success, and error states.
- Keep editor interactions fast and predictable.
- Use reusable React components.
- Keep components focused.
- Separate UI, services, hooks, and business logic.
- Use strict TypeScript types.
- Avoid unnecessary dependencies.
- Avoid duplicated code.
- Follow consistent naming conventions.
- Document complex algorithms.
- Keep the codebase modular and maintainable.

Visual polish must never compromise the correctness of the C engine.

---

## 20. Mandatory AI Coding Agent Rules

Any AI coding agent working on SmartWrite must follow these instructions.

1. Inspect the existing codebase before making modifications.
2. Read the PRD, architecture, design system, design document, and these rules.
3. Preserve the existing project architecture.
4. Do not overwrite working code without justification.
5. Do not create duplicate components, modules, or services.
6. Do not introduce unnecessary dependencies.
7. Implement the core Stack and Undo/Redo logic in C only.
8. Do not simulate the Stack using JavaScript or TypeScript.
9. Do not use native editor history as a replacement.
10. Do not hardcode dynamic Stack or history information.
11. Do not leave placeholder implementations for core features.
12. Do not claim a feature is complete when it is only visually implemented.
13. Write tests for every critical algorithm.
14. Verify each implementation phase before proceeding.
15. Update documentation when architecture or APIs change.
16. Preserve existing environment variables and configuration.
17. Never expose secrets or service-role credentials.
18. Explain significant architectural decisions.
19. Report incomplete features and known limitations honestly.
20. Do not silently change the agreed technology stack.

### Mandatory Verification Before Completion

The coding agent must demonstrate that:

- The Stack implementation exists in C source files.
- Push, Pop, Peek, isEmpty, isFull, Size, and Clear are implemented in C.
- Two independent Stack instances exist in C.
- Undo and Redo algorithms are implemented in C.
- The Redo Stack clears after a new edit following Undo.
- C unit tests pass.
- The C engine compiles into WebAssembly.
- React communicates with the actual WASM engine.
- The editor's native history is not responsible for Undo/Redo.
- Stack visualization reflects actual C engine state.
- Memory ownership and cleanup are handled correctly.

---

## 21. Absolute Non-Negotiable Rules

The following rules must never be violated:

1. **Stack must be implemented from scratch in C.**
2. **Undo must be implemented in C.**
3. **Redo must be implemented in C.**
4. **Two independent Stack instances must exist in C.**
5. **C must be compiled into WebAssembly using Emscripten.**
6. **React must communicate with the C engine through WebAssembly.**
7. **JavaScript/TypeScript must not implement authoritative Stack or Undo/Redo logic.**
8. **Editor-native history must not replace the custom C implementation.**
9. **The UI must display actual C Stack state.**
10. **Memory safety, transactional consistency, and testing are mandatory.**

## 22. Final Architectural Principle

SmartWrite must follow this strict separation of responsibilities:

- **C:** Actual Stack data structure, operation management, Undo and Redo algorithms.
- **WebAssembly:** Executes the compiled C engine inside the browser.
- **React + TypeScript:** Editor interface, user interactions, visualization, and frontend state.
- **Supabase:** Authentication and persistent application data.
- **IndexedDB:** Local document persistence and crash recovery.

**The Stack-based Undo/Redo engine written in C is the central academic and technical component of SmartWrite. Every other technology must support this implementation rather than replace it.**
