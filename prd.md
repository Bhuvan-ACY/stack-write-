# SmartWrite — Product Requirements Document (PRD)

**Project Name:** SmartWrite  
**Project Type:** Stack-Based Smart Undo/Redo Text Editor  
**Document Version:** 1.0  
**Status:** Development Specification  
**Core Programming Language:** C  
**Frontend:** React + TypeScript  
**Core Execution:** WebAssembly (WASM)  
**Backend:** Supabase  

---

# 1. Project Overview

## 1.1 Project Description

SmartWrite is a full-fledged web-based text editor that implements Undo and Redo functionality using the Stack data structure developed from scratch in C programming language.

Unlike conventional text editors that rely on JavaScript arrays or built-in editor history mechanisms, SmartWrite uses a custom C-based Stack engine to manage editing operations.

The C implementation is compiled into WebAssembly using Emscripten, allowing the actual C algorithms to execute directly inside the browser.

The application combines a modern rich-text editing experience with practical demonstrations of Data Structures and Algorithms.

The system includes:

- Rich-text editor.
- C-based Stack implementation.
- Two independent Stacks for Undo and Redo.
- WebAssembly integration.
- Real-time Stack visualization.
- Chronological editing history.
- Time branches.
- Named checkpoints.
- Replay mode.
- Crash recovery.
- Interactive Stack Laboratory.
- Learning Center.
- Document management and cloud persistence.

## 1.2 Primary Objective

Develop a functional, reliable, and educational text editor that demonstrates the practical application of the Stack data structure through a real-world Undo/Redo system.

The central technical objective is to ensure that the authoritative Undo and Redo operations are implemented in C, compiled into WebAssembly, and integrated with the React frontend.

## 1.3 Project Goals

1. Implement Stack from scratch using C.
2. Implement Push, Pop, Peek, isEmpty, isFull, Size, and Clear.
3. Maintain two independent Stacks for Undo and Redo.
4. Implement Undo and Redo algorithms in C.
5. Compile the C engine into WebAssembly.
6. Integrate the C engine with React and TypeScript.
7. Support multiple text-editing operations.
8. Visualize actual Stack contents and operations.
9. Maintain chronological editing history.
10. Support time branches and named checkpoints.
11. Provide replay functionality.
12. Implement reliable crash recovery.
13. Provide document persistence and management.
14. Demonstrate the underlying algorithms through an interactive learning environment.

## 1.4 Target Users

- Students studying Data Structures and Algorithms.
- Developers interested in C and WebAssembly.
- Users who need a browser-based text editor.
- Educators demonstrating Stack applications.
- Users who need document versioning and recovery.

---

# 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend framework | React + Vite |
| Programming language | TypeScript |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Routing | React Router |
| Server state | TanStack Query |
| Rich-text editor | TipTap / ProseMirror |
| Animations | Framer Motion |
| Core data structure | C |
| C compiler | Emscripten |
| Browser execution | WebAssembly |
| Frontend-to-C communication | JavaScript WASM bridge |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| File storage | Supabase Storage |
| Local recovery storage | IndexedDB |
| Unit testing | C unit tests and Vitest |
| Frontend testing | React Testing Library |
| End-to-end testing | Playwright |
| Deployment | Vercel |

## 2.1 Mandatory Architecture Rules

The following requirements are non-negotiable:

1. Stack must be implemented manually in C.
2. Push, Pop, Peek, isEmpty, isFull, Size, and Clear must be implemented in C.
3. Two independent Stack instances must be maintained in C:
   - Undo Stack.
   - Redo Stack.
4. Undo and Redo algorithms must be implemented in C.
5. C source code must be compiled into WebAssembly using Emscripten.
6. React must communicate with the C engine through a dedicated WASM bridge.
7. JavaScript and TypeScript must not maintain authoritative Undo/Redo Stack arrays.
8. The editor's built-in history mechanism must be disabled or bypassed.
9. Frontend state may display Stack contents but must not independently determine Undo/Redo behavior.
10. Time branches, checkpoints, replay, and recovery must be implemented as separate history-management capabilities.
11. The application must not use browser-native Undo/Redo as its actual implementation.
12. All memory ownership and cleanup responsibilities must be defined explicitly in C.

---

# 3. Complete Application Page Structure

## 3.1 Application Sitemap

```text
SmartWrite
│
├── 1. Public Pages
│   ├── Landing Page
│   ├── About SmartWrite
│   ├── Features
│   ├── How It Works
│   ├── Stack Data Structure Guide
│   ├── Contact / Help
│   └── Authentication
│       ├── Login
│       ├── Register
│       ├── Forgot Password
│       └── Reset Password
│
├── 2. Authenticated Application
│   │
│   ├── Dashboard
│   │   ├── Overview
│   │   ├── Recent Documents
│   │   ├── Document Statistics
│   │   └── Quick Actions
│   │
│   ├── Document Management
│   │   ├── All Documents
│   │   ├── Create Document
│   │   ├── Rename Document
│   │   ├── Duplicate Document
│   │   ├── Delete Document
│   │   └── Archived Documents
│   │
│   ├── SmartWrite Editor
│   │   ├── Text Editing Area
│   │   ├── Formatting Toolbar
│   │   ├── Undo / Redo Controls
│   │   ├── Undo Stack Panel
│   │   ├── Redo Stack Panel
│   │   ├── Editing Timeline
│   │   ├── Autosave Status
│   │   └── Export Options
│   │
│   ├── History Management
│   │   ├── Complete History
│   │   ├── Time Branches
│   │   ├── Named Checkpoints
│   │   ├── Compare Versions
│   │   └── Replay Mode
│   │
│   ├── Stack Laboratory
│   │   ├── Stack Visualization
│   │   ├── Push Operation
│   │   ├── Pop Operation
│   │   ├── Peek Operation
│   │   ├── isEmpty Operation
│   │   ├── isFull Operation
│   │   ├── Stack Size
│   │   └── Operation Log
│   │
│   ├── Learning Center
│   │   ├── Introduction to Data Structures
│   │   ├── Stack and LIFO
│   │   ├── Stack Operations
│   │   ├── Undo Algorithm
│   │   ├── Redo Algorithm
│   │   ├── C Implementation
│   │   ├── WebAssembly Integration
│   │   └── Time Complexity
│   │
│   ├── Recovery Center
│   │   ├── Recovered Documents
│   │   ├── Recovery History
│   │   └── Restore / Discard Recovery
│   │
│   └── Settings
│       ├── Profile
│       ├── Appearance
│       ├── Editor Preferences
│       ├── Stack Preferences
│       ├── Autosave Settings
│       ├── Recovery Settings
│       └── Account Settings
│
└── 3. System Pages
    ├── 404 Not Found
    ├── 403 Unauthorized
    ├── Error Page
    └── Loading / Recovery Screen
```

## 3.2 Landing Page

**Purpose:** Introduce SmartWrite and explain its functionality.

### Features

- Modern hero section.
- Project introduction.
- Description of Stack-based Undo/Redo.
- Animated Stack visualization.
- Application feature overview.
- How SmartWrite works.
- Technology stack overview.
- Interactive application preview.
- Login button.
- Get Started button.
- Responsive navigation.
- Footer with useful links.

### User Flow

1. User opens the website.
2. User views the project introduction.
3. User explores the features.
4. User understands how Stack-based Undo/Redo works.
5. User selects Get Started.
6. User is redirected to authentication.

## 3.3 Authentication Pages

### Login

- Email and password login.
- Input validation.
- Error messages.
- Forgot password link.
- Session management.

### Register

- Name.
- Email.
- Password.
- Confirm password.
- Validation.
- Account creation.

### Forgot Password

- Email input.
- Password reset request.
- Confirmation message.

### Reset Password

- New password.
- Confirm password.
- Password validation.

Use Supabase Authentication.

## 3.4 Dashboard

**Purpose:** Provide a centralized overview of the user's documents and editing activity.

### Features

- Welcome section.
- Create New Document.
- Recent Documents.
- Total document count.
- Total words written.
- Total editing operations.
- Total Undo operations.
- Total Redo operations.
- Recently modified documents.
- Recovery notifications.
- Quick access to checkpoints.
- Quick access to branches.
- Recent activity.

## 3.5 Document Management

### Features

- Create documents.
- Open documents.
- Rename documents.
- Duplicate documents.
- Delete documents.
- Search documents.
- Sort by name.
- Sort by creation date.
- Sort by modification date.
- Filter documents.
- Archive documents.
- Restore archived documents.
- Display creation timestamps.
- Display last modified timestamps.

## 3.6 SmartWrite Editor

**Purpose:** Main editing environment.

### Layout

| Section | Components |
|---|---|
| Header | Document name, save status, profile |
| Toolbar | Formatting and editing controls |
| Main workspace | Rich-text editing area |
| Left panel | Document navigation and history |
| Right panel | Undo Stack and Redo Stack |
| Bottom panel | Word count, character count, cursor information |

### Core Editor Features

- Rich-text editing.
- Plain-text editing.
- Insert text.
- Delete text.
- Replace selected text.
- Copy and paste.
- Bold.
- Italic.
- Underline.
- Headings.
- Bullet lists.
- Numbered lists.
- Paragraph formatting.
- Text alignment.
- Font size.
- Text selection.
- Cursor position tracking.
- Word count.
- Character count.
- Autosave.
- Manual save.
- Export.
- Undo and Redo buttons.
- Keyboard shortcuts.
- Real-time Stack visualization.
- Editing timeline.

### Editor Behavior

- Every supported edit must generate an operation record.
- The C engine must receive the operation data.
- The C engine must manage the authoritative Undo and Redo Stacks.
- The editor must reflect successful operations from the engine.
- Failed operations must not leave the editor and history inconsistent.
- The editor must preserve cursor and selection information.

## 3.7 History Management Page

### Features

- Complete editing history.
- Chronological operation list.
- Search history.
- Filter by operation type.
- Operation timestamps.
- Operation descriptions.
- Navigate to historical document states.
- Compare versions.
- Create branches.
- Create named checkpoints.
- Replay editing operations.

## 3.8 Stack Laboratory

### Features

- Visualize Stack elements.
- Demonstrate Push.
- Demonstrate Pop.
- Demonstrate Peek.
- Check isEmpty.
- Check isFull.
- Display Stack size.
- Reset Stack.
- Display top element.
- Animate Push and Pop.
- Display operation logs.
- Explain LIFO.
- Show time complexity.
- Execute operations using the actual C implementation compiled to WASM.

## 3.9 Learning Center

### Features

- Introduction to Data Structures.
- Explanation of Stack.
- LIFO principle.
- Stack operations.
- Stack applications.
- Undo algorithm.
- Redo algorithm.
- C source code examples.
- WebAssembly integration.
- Time complexity analysis.
- Interactive examples.

## 3.10 Recovery Center

### Features

- List recoverable documents.
- Show recovery timestamps.
- Display last successful save.
- Preview recovered content.
- Restore document.
- Discard recovery data.
- Display recovery status.
- View recovery history.

## 3.11 Settings

### Features

- User profile.
- Light and dark themes.
- Font family.
- Font size.
- Editor width.
- Line spacing.
- Autosave interval.
- Recovery interval.
- Stack visualization preferences.
- History capacity.
- Keyboard shortcut preferences.
- Account management.

---

# 4. Complete Feature Requirements

## 4.1 Core Editor Features

1. Rich-text editing.
2. Plain-text editing.
3. Insert text.
4. Delete text.
5. Replace selected text.
6. Copy and paste.
7. Bold formatting.
8. Italic formatting.
9. Underline formatting.
10. Heading formatting.
11. Paragraph formatting.
12. Bullet lists.
13. Numbered lists.
14. Text alignment.
15. Font size customization.
16. Cursor tracking.
17. Text selection.
18. Word count.
19. Character count.
20. Autosave.
21. Manual save.
22. Document export.
23. Keyboard shortcuts.

## 4.2 C-Based Stack Features

1. Stack implementation from scratch in C.
2. Dynamic memory allocation.
3. Push operation.
4. Pop operation.
5. Peek operation.
6. isEmpty operation.
7. isFull operation.
8. Stack size.
9. Stack capacity.
10. Clear Stack.
11. Memory deallocation.
12. Two independent Stack instances.
13. Undo Stack management.
14. Redo Stack management.
15. Stack overflow handling.
16. Stack underflow handling.
17. Invalid operation handling.
18. Memory allocation failure handling.
19. Operation validation.
20. C unit testing.

## 4.3 Undo and Redo Features

1. Undo text insertion.
2. Undo text deletion.
3. Undo text replacement.
4. Undo formatting.
5. Undo paste.
6. Redo all supported operations.
7. Multiple consecutive Undo operations.
8. Multiple consecutive Redo operations.
9. Undo and Redo keyboard shortcuts.
10. Dynamic Stack visualization.
11. Operation grouping.
12. Clear Redo Stack after a new edit.
13. Restore cursor and selection.
14. Restore formatting attributes.
15. Maintain correct operation ordering.

## 4.4 Advanced History Features

1. Complete chronological editing history.
2. Time branches.
3. Independent editing branches.
4. Branch switching.
5. Branch comparison.
6. Branch renaming.
7. Branch deletion.
8. Named checkpoints.
9. Checkpoint descriptions.
10. Checkpoint restoration.
11. Checkpoint comparison.
12. Automatic checkpoints.
13. Replay mode.
14. Replay playback controls.
15. Replay speed control.
16. Replay timeline.
17. Operation-by-operation playback.

## 4.5 Reliability Features

1. Automatic document saving.
2. Periodic document snapshots.
3. Crash detection on application restart.
4. Unsaved operation recovery.
5. Recovery notification.
6. Restore recovered document.
7. Discard recovery data.
8. Recovery history.
9. Corrupted snapshot detection.
10. Duplicate recovery prevention.
11. Memory management.
12. WASM error handling.
13. Data synchronization.
14. Document version consistency.

## 4.6 Additional Features

1. Authentication.
2. Dashboard.
3. Document management.
4. Stack Laboratory.
5. Learning Center.
6. Document statistics.
7. Export to TXT.
8. Export to PDF.
9. Print document.
10. Theme customization.
11. Responsive design.
12. User settings.
13. Search and filtering.
14. Error handling.

---

# 5. Core Data Structure — Stack

This is the most important technical component of SmartWrite.

The Stack must be implemented manually in C.

## 5.1 Stack Principle

A Stack follows the LIFO (Last In, First Out) principle.

The last element inserted into the Stack is the first element removed.

Example:

```text
Push A
Push B
Push C

Stack:

| C | <- TOP
| B |
| A |
-----
```

Pop removes C first, followed by B and A.

## 5.2 Required Stack Operations

| Operation | Description | Complexity |
|---|---|---|
| Push | Insert an element | O(1) amortized with dynamic resizing |
| Pop | Remove the top element | O(1) |
| Peek | Read the top element | O(1) |
| isEmpty | Check whether Stack is empty | O(1) |
| isFull | Check fixed capacity limit | O(1) |
| Size | Return current element count | O(1) |
| Clear | Remove all elements and release payloads | O(n) |

For a dynamically growing Stack, isFull should report whether the current allocation limit has been reached, or the implementation may use a defined maximum capacity.

## 5.3 C Project Structure

```text
c-engine/
│
├── include/
│   ├── stack.h
│   ├── operation.h
│   ├── history.h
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
│   ├── test_undo.c
│   ├── test_redo.c
│   ├── test_history.c
│   └── test_memory.c
│
└── Makefile
```

## 5.4 Stack Data Structure

Suggested C structure:

```c
typedef struct {
    char *operation_id;
    int operation_type;
    int position;

    char *before_content;
    char *after_content;

    char *before_attributes;
    char *after_attributes;
} EditOperation;

typedef struct {
    EditOperation **items;
    int top;
    int size;
    int capacity;
} Stack;
```

The implementation must define:

- Ownership of operation records.
- Ownership of dynamically allocated strings.
- Deep-copy or transfer semantics.
- Behavior when Push fails.
- Behavior when Pop transfers ownership.
- Cleanup responsibilities.
- Maximum history capacity.

Two independent instances must be maintained:

```c
Stack undoStack;
Stack redoStack;
```

The C engine owns both instances and their operation records.

---

# 6. Undo and Redo Operation — Complete Working

## 6.1 Operation Record

Every editing operation must contain sufficient information to reverse and reapply it.

Recommended operation fields:

| Field | Description |
|---|---|
| operation_id | Unique operation identifier |
| operation_type | INSERT, DELETE, REPLACE, FORMAT, PASTE |
| document_id | Related document |
| branch_id | Related branch |
| position | Operation position |
| before_content | Previous content |
| after_content | New content |
| before_attributes | Previous formatting attributes |
| after_attributes | New formatting attributes |
| selection_before | Previous selection |
| selection_after | Updated selection |
| timestamp | Operation timestamp |
| group_id | Related typing group |

Operation records must be stored safely in memory. Large operation payloads should be managed efficiently.

## 6.2 Normal Editing Operation

Whenever a user performs a new editing operation:

1. User edits the document.
2. Frontend identifies the edit operation and required data.
3. Frontend sends operation data to the C/WASM engine.
4. C validates the operation.
5. C creates or accepts the operation record.
6. The document operation is applied.
7. The operation is pushed onto Undo Stack.
8. Redo Stack is cleared.
9. The updated state is returned to the frontend.
10. Frontend updates the editor and Stack visualization.

The operation application and history movement must be coordinated so that failed operations do not create inconsistent states.

## 6.3 Undo Operation

**Objective:** Reverse the most recently performed editing operation.

Algorithm:

1. Check whether Undo Stack is empty.
2. If empty, return an empty-stack status.
3. Inspect the top operation.
4. Validate that the inverse operation can be applied.
5. Apply the inverse operation.
6. Move the operation from Undo Stack to Redo Stack.
7. Restore cursor and selection information.
8. Return updated document and Stack state.

Pseudocode:

```text
UNDO()

    IF undoStack is empty
        RETURN EMPTY_STACK

    operation = PEEK(undoStack)

    IF inverse operation cannot be applied
        RETURN OPERATION_FAILED

    APPLY_INVERSE(operation)

    POP(undoStack)

    PUSH(redoStack, operation)

    RETURN SUCCESS
```

The actual implementation must make the operation and Stack movement atomic from the application's perspective. If the Redo Stack cannot accept the operation, the engine must not lose the original history record.

## 6.4 Redo Operation

**Objective:** Reapply the most recently undone editing operation.

Algorithm:

1. Check whether Redo Stack is empty.
2. If empty, return an empty-stack status.
3. Inspect the top operation.
4. Validate that the operation can be reapplied.
5. Apply the original operation.
6. Move the operation from Redo Stack to Undo Stack.
7. Restore cursor and selection information.
8. Return updated document and Stack state.

Pseudocode:

```text
REDO()

    IF redoStack is empty
        RETURN EMPTY_STACK

    operation = PEEK(redoStack)

    IF operation cannot be reapplied
        RETURN OPERATION_FAILED

    APPLY(operation)

    POP(redoStack)

    PUSH(undoStack, operation)

    RETURN SUCCESS
```

## 6.5 New Edit After Undo

This is mandatory behavior.

Example:

```text
Insert A
Insert B
Insert C

Undo C

Insert D
```

Expected result:

```text
Undo Stack:
A
B
D

Redo Stack:
EMPTY

Document:
ABD
```

The Redo Stack must be cleared because a new editing operation creates a different history path.

## 6.6 Supported Operation Matrix

| Editing operation | Undo behavior | Redo behavior |
|---|---|---|
| INSERT | Remove inserted text | Insert text again |
| DELETE | Restore deleted text | Delete text again |
| REPLACE | Restore previous text | Apply replacement |
| FORMAT | Restore previous formatting | Apply new formatting |
| PASTE | Remove pasted content | Paste content again |

Each operation must preserve sufficient data to reverse and reapply it reliably.

## 6.7 Operation Grouping

To avoid creating excessive history entries:

- Group continuous typing into sensible transactions.
- Separate groups when the cursor moves.
- Separate groups when selection changes.
- Separate groups when operation type changes.
- Allow a configurable grouping interval.
- Keep Undo and Redo behavior predictable.

## 6.8 Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| Ctrl + Z | Undo |
| Ctrl + Y | Redo |
| Ctrl + Shift + Z | Redo |
| Ctrl + B | Bold |
| Ctrl + I | Italic |
| Ctrl + U | Underline |
| Ctrl + S | Save |

Keyboard shortcuts must invoke the C/WASM engine for Undo and Redo.

## 6.9 Complexity Analysis

| Operation | Expected complexity |
|---|---|
| Push | O(1) amortized |
| Pop | O(1) |
| Peek | O(1) |
| isEmpty | O(1) |
| Undo Stack check | O(1) |
| Redo Stack check | O(1) |
| Undo/Redo Stack movement | O(1), excluding payload handling |
| Apply inverse document edit | Depends on document representation and edit size |

The project must distinguish Stack operation complexity from document transformation complexity.

---

# 7. Advanced History Management

## 7.1 Time Branches

### Description

Allow users to create and manage separate editing paths from a previous historical document state.

### Features

- Create a branch from a historical state.
- Maintain independent editing paths.
- Assign unique branch IDs.
- Assign branch names.
- Switch between branches.
- Rename branches.
- Delete branches.
- Compare branch contents.
- Display branch creation time.
- Display last modified time.
- Display branch operation count.
- Display branch relationships visually.
- Preserve the original branch when creating a new branch.
- Support merging selected changes where implemented safely.

### Example

```text
                 Main Branch
                     |
              Initial Document
                     |
                First Draft
                /         \
          Branch A       Branch B
             |              |
        Version A1      Version B1
             |              |
        Final A         Final B
```

### Technical Requirements

- Each branch must have a unique identifier.
- Each branch must reference its parent version.
- Each branch must maintain its own ordered operation history.
- Branch switching must restore a consistent document state.
- Branch creation must not destroy the source branch.
- Branch history must remain independent of the active Undo and Redo Stacks.

## 7.2 Named Checkpoints

### Description

Allow users to save important document states with custom names.

### Features

- Create checkpoints manually.
- Assign custom names.
- Add descriptions.
- Record checkpoint creation timestamp.
- Store document snapshots.
- Preview checkpoint content.
- Restore checkpoint.
- Compare checkpoints.
- Rename checkpoints.
- Delete checkpoints.
- Mark important checkpoints as favorites.
- Display checkpoints in the history timeline.
- Support automatic checkpoints.

### Example

```text
Checkpoint 1: Initial Draft
Checkpoint 2: Introduction Completed
Checkpoint 3: First Review
Checkpoint 4: Final Version
```

### Technical Requirements

- Checkpoints must have unique IDs.
- Each checkpoint must reference a document and version.
- Snapshots must be stored independently of active Stacks.
- Restoring a checkpoint must establish a consistent history state.
- The application must preserve the checkpoint itself after restoration.

## 7.3 Replay Mode

### Description

Allow users to replay editing operations and observe how a document evolved.

### Features

- Replay complete editing history.
- Play.
- Pause.
- Resume.
- Previous operation.
- Next operation.
- Playback speed selection.
- Timeline slider.
- Operation descriptions.
- Operation timestamps.
- Highlight changed content.
- Display operation number.
- Display total operation count.
- Display historical document state.
- Display corresponding historical Stack states.
- Exit replay and return to the current document.

### Replay Requirements

- Replay must use the chronological operation log.
- Replay must not modify the live document.
- Replay must not mutate the active Undo and Redo Stacks.
- Replay must use a separate temporary document projection.
- The application must validate operation order and version consistency.

## 7.4 Crash Recovery

### Description

Protect users from losing work because of browser crashes, unexpected shutdowns, application errors, or connection failures.

### Features

- Automatic document snapshots.
- Recovery journal.
- Configurable recovery interval.
- Recovery timestamp.
- Last successful save timestamp.
- Detect interrupted sessions.
- Detect recoverable documents after restart.
- Display recovery notification.
- Preview recovered content.
- Restore recovered content.
- Discard recovery data.
- Recovery history.
- Corruption detection.
- Duplicate recovery prevention.
- Manual recovery.

### Recovery Flow

```text
User edits document
       |
       v
C/WASM history engine
       |
       v
Recovery journal
       |
       v
Periodic document snapshot
       |
       v
Persistent browser storage
       |
       v
Application restarts
       |
       v
Check for recoverable session
       |
       v
Restore or discard
```

### Technical Requirements

- Use IndexedDB or another appropriate persistent storage mechanism for local recovery.
- Optionally synchronize recovery information to Supabase.
- Do not depend on WASM memory for crash recovery.
- Validate snapshot integrity.
- Associate recovery data with document and session identifiers.
- Preserve a last-known consistent document state.
- Avoid restoring incomplete or corrupted transactions.

---

# 8. Document Management and Database Architecture

Use Supabase PostgreSQL for persistent application data.

## 8.1 Suggested Database Tables

| Table | Purpose |
|---|---|
| profiles | User profile information |
| documents | Document metadata |
| document_versions | Persistent document snapshots |
| branches | Branch metadata and relationships |
| checkpoints | Named checkpoints |
| edit_history | Chronological operation history |
| recovery_sessions | Recovery session metadata |
| recovery_snapshots | Recoverable document snapshots |
| user_settings | Application preferences |

## 8.2 Database Requirements

- Every document must belong to an authenticated user.
- Apply Row Level Security to user-owned records.
- Maintain document version identifiers.
- Maintain branch and checkpoint relationships.
- Use transactions or atomic write patterns for persistent updates.
- Avoid storing unnecessary full-document copies for every keystroke.
- Separate active in-memory Stack state from persistent version history.
- Validate document ownership before reading or modifying records.

---

# 9. Frontend and WASM Communication

React communicates with the C engine through a dedicated service layer.

## 9.1 Suggested Frontend Structure

```text
frontend/
│
├── public/
│   └── wasm/
│       ├── smartwrite.js
│       └── smartwrite.wasm
│
├── src/
│   ├── components/
│   │   ├── editor/
│   │   ├── toolbar/
│   │   ├── stack/
│   │   ├── history/
│   │   ├── branches/
│   │   ├── checkpoints/
│   │   └── replay/
│   │
│   ├── pages/
│   │   ├── Landing.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Editor.tsx
│   │   ├── History.tsx
│   │   ├── StackLab.tsx
│   │   ├── Learning.tsx
│   │   ├── Recovery.tsx
│   │   └── Settings.tsx
│   │
│   ├── services/
│   │   ├── wasm/
│   │   │   ├── wasmLoader.ts
│   │   │   └── stackEngine.ts
│   │   ├── documentService.ts
│   │   ├── historyService.ts
│   │   └── recoveryService.ts
│   │
│   ├── hooks/
│   ├── context/
│   ├── types/
│   └── utils/
│
└── package.json
```

## 9.2 Required WASM Interface

Example public C interface:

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

Additional functions should provide:

- Stack visualization data.
- Operation descriptions.
- Error status.
- Operation metadata.
- Document synchronization.
- History serialization where required.

The interface must define safe memory ownership and cleanup. The frontend must not receive unrestricted pointers to internal C memory.

## 9.3 WASM Communication Requirements

- Initialize the module before enabling editing operations.
- Validate all incoming operation data.
- Handle WASM loading failures.
- Handle C error codes.
- Prevent concurrent conflicting operations.
- Release allocated WASM memory.
- Avoid unnecessary data copying.
- Expose only required public functions.
- Keep the C engine as the authoritative owner of active Undo/Redo history.

---

# 10. Non-Functional Requirements

## 10.1 Performance

- Efficient Stack operations.
- Responsive editor interactions.
- Minimal unnecessary WASM calls.
- Efficient large-document handling.
- Background autosave where possible.
- Efficient chronological history retrieval.
- Efficient snapshot storage.

## 10.2 Security

- Supabase authentication.
- Row Level Security.
- Input validation.
- Secure document persistence.
- User data isolation.
- Safe WASM memory handling.
- Secure recovery records.
- No exposure of service-role credentials in frontend code.

## 10.3 Reliability

- Handle memory allocation failures.
- Handle Stack underflow.
- Handle Stack capacity limits.
- Validate operation records.
- Prevent invalid Undo/Redo transitions.
- Ensure operation application and Stack movement remain consistent.
- Recover from interrupted saves.
- Detect corrupted recovery data.
- Maintain version consistency.

## 10.4 Usability

- Responsive design.
- Clear Undo/Redo controls.
- Visible Stack state.
- Simple document navigation.
- Understandable error messages.
- Accessible keyboard controls.
- Clear autosave and recovery status.

---

# 11. Development Process — C Programming First

The project must be developed in phases.

**Do not begin by building the complete React interface. First build, test, and validate the C engine.**

## Phase 1: Requirements and Design

### Tasks

1. Finalize operation types.
2. Define the Stack structure.
3. Define the operation record structure.
4. Define memory ownership rules.
5. Design Undo and Redo algorithms.
6. Define the WASM interface.
7. Design branch data model.
8. Design checkpoint data model.
9. Define recovery requirements.
10. Define testing strategy.

### Deliverables

- C architecture.
- Data structure diagrams.
- Operation flowcharts.
- Interface specification.
- Memory ownership specification.

## Phase 2: Implement Stack in C

### Files

```text
stack.h
stack.c
main.c
```

### Tasks

1. Define Stack structure.
2. Initialize Stack.
3. Implement Push.
4. Implement Pop.
5. Implement Peek.
6. Implement isEmpty.
7. Implement isFull.
8. Implement Size.
9. Implement Clear.
10. Implement safe memory allocation.
11. Implement dynamic resizing or a defined capacity.
12. Handle error conditions.

### Verification

- Push multiple elements.
- Pop elements in LIFO order.
- Peek at the top.
- Test empty Stack.
- Test capacity handling.
- Test Clear.
- Verify memory cleanup.

## Phase 3: Implement Undo/Redo in C

### Files

```text
operation.c
undo.c
redo.c
history.c
```

### Tasks

1. Define operation types.
2. Create operation records.
3. Implement insertion reversal.
4. Implement deletion reversal.
5. Implement replacement reversal.
6. Implement formatting reversal.
7. Implement paste reversal.
8. Initialize Undo Stack.
9. Initialize Redo Stack.
10. Implement Undo.
11. Implement Redo.
12. Clear Redo Stack after a new edit.
13. Validate operation ordering.
14. Handle failed operations atomically.

### Verification

- Perform multiple edits.
- Undo multiple edits.
- Redo multiple edits.
- Test Undo on an empty Stack.
- Test Redo on an empty Stack.
- Undo and then create a new edit.
- Verify that Redo history is cleared.
- Verify document consistency.

## Phase 4: C Unit Testing

Test the following:

| Test | Expected result |
|---|---|
| Push | Element inserted |
| Pop | Latest element removed |
| Peek | Latest element returned |
| Empty Stack | Correct empty status |
| Undo | Latest edit reversed |
| Redo | Latest undone edit reapplied |
| New edit after Undo | Redo Stack cleared |
| Invalid operation | Safe error returned |
| Allocation failure | No corrupted state |
| Clear Stack | All operation payloads released |

Use AddressSanitizer and UndefinedBehaviorSanitizer where supported to detect memory errors.

## Phase 5: Compile C to WebAssembly

Configure Emscripten.

Example compilation command:

```bash
emcc src/*.c \
  -I include \
  -o ../wasm/smartwrite.js \
  -O2 \
  -s WASM=1 \
  -s MODULARIZE=1 \
  -s EXPORT_NAME=createSmartWriteModule \
  -s EXPORTED_FUNCTIONS='["_engine_initialize","_engine_undo","_engine_redo","_engine_destroy"]' \
  -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap","UTF8ToString","stringToUTF8","lengthBytesUTF8"]'
```

The export list must be expanded to include every public API actually used by the application.

### Tasks

1. Compile C source files.
2. Generate WASM binary.
3. Generate JavaScript loader.
4. Load the WASM module in a test page.
5. Call C functions from JavaScript.
6. Verify Undo and Redo.
7. Verify error handling.
8. Verify memory management.

## Phase 6: Build React Frontend

### Tasks

1. Set up React and Vite.
2. Configure TypeScript.
3. Configure Tailwind CSS.
4. Configure shadcn/ui.
5. Configure React Router.
6. Build landing page.
7. Build authentication pages.
8. Build dashboard.
9. Build document management.
10. Build settings.

## Phase 7: Integrate Rich-Text Editor

### Tasks

1. Integrate TipTap.
2. Disable or bypass its built-in history extension.
3. Capture document transactions.
4. Convert transactions into operation records.
5. Send operation records to the C/WASM engine.
6. Implement Undo and Redo buttons.
7. Implement keyboard shortcuts.
8. Synchronize document state.
9. Display Undo and Redo Stack contents.
10. Test formatting and selection restoration.

**Mandatory:** The editor must not independently perform its own Undo/Redo. The C engine controls the authoritative operation history.

## Phase 8: Implement Advanced History

Implement in this order:

1. Chronological editing history.
2. Named checkpoints.
3. Time branches.
4. Version comparison.
5. Replay mode.

This order establishes the history model before introducing branching and playback.

## Phase 9: Supabase Integration

### Tasks

1. Configure Supabase.
2. Implement authentication.
3. Create database tables.
4. Configure RLS.
5. Implement document CRUD.
6. Implement document persistence.
7. Implement checkpoint persistence.
8. Implement branch persistence.
9. Implement chronological history persistence.

## Phase 10: Crash Recovery

### Tasks

1. Implement recovery snapshots.
2. Implement recovery journal.
3. Persist recovery information locally.
4. Detect interrupted sessions.
5. Display recovery prompt.
6. Restore recovered content.
7. Validate snapshot integrity.
8. Synchronize recovered documents with Supabase.

## Phase 11: Complete Testing

### Testing Categories

- C Stack unit tests.
- C Undo/Redo tests.
- C memory safety tests.
- WASM integration tests.
- React component tests.
- Document editing tests.
- Branch and checkpoint tests.
- Replay tests.
- Crash recovery tests.
- Authentication and RLS tests.
- Browser compatibility tests.
- End-to-end tests.

## Phase 12: Deployment

### Tasks

1. Build the React application.
2. Configure production environment variables.
3. Verify WASM asset loading.
4. Configure Supabase production settings.
5. Deploy frontend to Vercel.
6. Test production authentication.
7. Test Undo/Redo.
8. Test document persistence.
9. Test recovery.
10. Verify mobile responsiveness.

---

# 12. Error Handling and Edge Cases

The application must handle:

1. Undo Stack empty.
2. Redo Stack empty.
3. Stack capacity reached.
4. Memory allocation failure.
5. Invalid operation data.
6. Invalid cursor position.
7. Invalid document selection.
8. WASM initialization failure.
9. WASM execution failure.
10. Network interruption.
11. Database save failure.
12. Duplicate operations.
13. Branch switching during editing.
14. Checkpoint restoration.
15. Replay interruption.
16. Browser crash.
17. Corrupted recovery snapshot.
18. Concurrent document modification.
19. Invalid operation sequence.
20. History capacity reached.

For every edit, Undo, or Redo operation, document mutation and corresponding Stack movement must be treated as a consistent transaction.

If applying an operation fails, the engine must not leave the document and the two Stacks in contradictory states.

---

# 13. Testing and Acceptance Criteria

The application is considered complete when:

## C Engine

- [ ] Stack is implemented from scratch in C.
- [ ] Push works.
- [ ] Pop works.
- [ ] Peek works.
- [ ] isEmpty works.
- [ ] isFull works.
- [ ] Size works.
- [ ] Clear works.
- [ ] Two independent Stack instances exist.
- [ ] Memory management is correct.
- [ ] Error conditions are handled.

## Undo/Redo

- [ ] Undo is implemented in C.
- [ ] Redo is implemented in C.
- [ ] All supported editing operations can be undone.
- [ ] All supported editing operations can be redone.
- [ ] Multiple consecutive Undo operations work.
- [ ] Multiple consecutive Redo operations work.
- [ ] Redo Stack clears after a new edit following Undo.
- [ ] Cursor and selection are restored.
- [ ] Formatting is restored.
- [ ] Failed operations do not corrupt history.

## WASM and Frontend

- [ ] C engine compiles successfully to WASM.
- [ ] React communicates with the WASM engine.
- [ ] No JavaScript-owned authoritative Undo/Redo Stacks exist.
- [ ] Editor built-in history is not responsible for Undo/Redo.
- [ ] Stack visualization reflects actual C engine state.
- [ ] WASM errors are handled safely.

## Advanced History

- [ ] Chronological history works.
- [ ] Time branches work.
- [ ] Branch switching works.
- [ ] Named checkpoints work.
- [ ] Checkpoint restoration works.
- [ ] Version comparison works.
- [ ] Replay mode works without changing live state.
- [ ] Crash recovery restores recoverable work.

## Application

- [ ] Authentication works.
- [ ] Documents can be created, edited, and saved.
- [ ] Document management works.
- [ ] Supabase persistence works.
- [ ] Recovery Center works.
- [ ] Stack Laboratory works.
- [ ] Learning Center works.
- [ ] Export works.
- [ ] Application is responsive.
- [ ] Tests pass.
- [ ] Production deployment works.

---

# 14. Suggested Final Folder Structure

```text
SmartWrite/
│
├── frontend/
│   ├── public/
│   │   └── wasm/
│   │       ├── smartwrite.js
│   │       └── smartwrite.wasm
│   │
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── services/
│   │   │   ├── wasm/
│   │   │   ├── supabase/
│   │   │   └── recovery/
│   │   ├── types/
│   │   └── utils/
│   │
│   └── package.json
│
├── c-engine/
│   ├── include/
│   ├── src/
│   ├── tests/
│   └── Makefile
│
├── supabase/
│   ├── migrations/
│   └── functions/
│
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── STACK_ALGORITHM.md
│   ├── WASM_INTEGRATION.md
│   └── TESTING.md
│
├── README.md
└── .gitignore
```

---

# 15. Development Priority

| Priority | Module | Importance |
|---|---|---|
| P0 | C Stack implementation | Mandatory |
| P0 | C Undo/Redo engine | Mandatory |
| P0 | C unit tests | Mandatory |
| P0 | WASM compilation and integration | Mandatory |
| P0 | Editor integration | Mandatory |
| P1 | Stack visualization | High |
| P1 | Document management | High |
| P1 | Chronological history | High |
| P1 | Named checkpoints | High |
| P1 | Time branches | High |
| P1 | Crash recovery | High |
| P1 | Replay mode | High |
| P2 | Stack Laboratory | Medium |
| P2 | Learning Center | Medium |
| P2 | Export and customization | Medium |
| P2 | Advanced analytics | Medium |

---

# 16. Final Project Vision

SmartWrite should demonstrate how a fundamental data structure can power a practical software application.

The central engineering achievement is a custom C-based Stack engine compiled into WebAssembly and integrated into a modern React text editor.

The application has three distinct layers of history management:

### 1. Operational History

Two C-based Stack data structures control immediate Undo and Redo operations.

### 2. Version History

Time branches and named checkpoints preserve important document versions and independent editing paths.

### 3. Recovery History

Persistent snapshots and recovery journals protect user work against unexpected interruptions.

Replay mode connects these capabilities by allowing users to observe how a document evolved.

The final application should be more than a basic text editor. It should be a functional, educational, and technically demonstrable application showcasing:

- C programming.
- Stack data structures.
- Data Structures and Algorithms.
- Undo and Redo algorithms.
- WebAssembly.
- React and TypeScript.
- Document version management.
- Persistent data storage.
- Crash recovery.

**Final development principle:** Build and thoroughly test the C Stack and Undo/Redo engine first. Compile it to WebAssembly, integrate it into the editor, and then develop the advanced history and application features around that verified core.
