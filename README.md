# SmartWrite — Stack-Based Smart Undo/Redo Text Editor

SmartWrite is a Neo-Brutalist, rich-text web editor powered by an authoritative **C-based Stack Engine compiled into WebAssembly (Emscripten)**.

## Architecture Overview

- **Core C Engine (`c-engine/`):**
  - Custom dynamic-array `Stack` data structure (`Push`, `Pop`, `Peek`, `isEmpty`, `isFull`, `Size`, `Clear`).
  - Two independent Stack instances (`undo_stack` and `redo_stack`) with O(1) ownership transfers.
  - Supports `INSERT`, `DELETE`, `REPLACE`, `FORMAT`, and `PASTE` with transactional atomicity, UTF-8/UTF-16 offset safety, typing grouping, chronological replay projection, branches, checkpoints, and FNV-1a recovery checksums.
- **WebAssembly Bridge (`frontend/public/wasm/`, `frontend/src/services/wasm/`):**
  - Emscripten-compiled `smartwrite.js` and `smartwrite.wasm` accessed through a strict TypeScript WASM bridge.
  - Frontend never implements authoritative Undo/Redo stacks; TipTap's built-in history is disabled.
- **Frontend (`frontend/`):**
  - React + Vite + TypeScript + Tailwind CSS + Framer Motion + TipTap (history disabled) + TanStack Query + Supabase + IndexedDB.
  - Styled strictly with the **Bauhaus Neo-Brutalist Design System** (3px solid `#1A1A1A` borders, 6px hard offset shadows, 0px sharp square corners, Space Grotesk + Inter typography).

## Build & Verify C Engine

```bash
# Run native C unit tests
cd c-engine
make test

# Compile to WebAssembly (requires Emscripten)
make wasm

# Verify compiled WASM module
node tests/test_wasm.mjs
```

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```
