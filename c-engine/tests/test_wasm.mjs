import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const wasmJsPath = path.resolve('frontend/public/wasm/smartwrite.js');
const code = fs.readFileSync(wasmJsPath, 'utf8');
const cjsModule = { exports: {} };
const wrapper = new Function('exports', 'require', 'module', '__filename', '__dirname', code);
wrapper(cjsModule.exports, require, cjsModule, wasmJsPath, path.dirname(wasmJsPath));
const createSmartWriteModule = cjsModule.exports;

const mod = await createSmartWriteModule();

function callStr(fnName, ...args) {
    const argTypes = args.map((a) => (typeof a === 'number' ? 'number' : 'string'));
    const ptr = mod.ccall(fnName, 'number', argTypes, args);
    if (!ptr) return null;
    try {
        return mod.UTF8ToString(ptr);
    } finally {
        mod._engine_free_string(ptr);
    }
}

assert.equal(mod._engine_initialize(), 0, 'engine_initialize should succeed');
assert.equal(mod._engine_can_undo(), 0);
assert.equal(mod._engine_can_redo(), 0);
assert.equal(mod._engine_get_undo_size(), 0);
assert.equal(mod._engine_get_redo_size(), 0);

const makeOp = (id, type, pos, before, after, sb, sa) =>
    JSON.stringify({
        operation_id: id,
        operation_type: type,
        document_id: 'doc-wasm',
        branch_id: 'main',
        position: pos,
        length: before.length,
        before_content: before,
        after_content: after,
        before_attributes: '{}',
        after_attributes: '{}',
        selection_before_start: sb,
        selection_before_end: sb,
        selection_after_start: sa,
        selection_after_end: sa,
        timestamp: Date.now(),
        group_id: 'wasm-test',
    });

// Insert A, B, C -> Undo -> Insert D => ABD
assert.equal(mod.ccall('engine_record_operation', 'number', ['string'], [makeOp('1', 'INSERT', 0, '', 'A', 0, 1)]), 0);
assert.equal(mod.ccall('engine_record_operation', 'number', ['string'], [makeOp('2', 'INSERT', 1, '', 'B', 1, 2)]), 0);
assert.equal(mod.ccall('engine_record_operation', 'number', ['string'], [makeOp('3', 'INSERT', 2, '', 'C', 2, 3)]), 0);

assert.equal(callStr('engine_get_document_text'), 'ABC');
assert.equal(mod._engine_get_undo_size(), 3);
assert.equal(mod._engine_get_redo_size(), 0);

assert.equal(mod._engine_undo(), 0);
assert.equal(callStr('engine_get_document_text'), 'AB');
assert.equal(mod._engine_get_undo_size(), 2);
assert.equal(mod._engine_get_redo_size(), 1);

assert.equal(mod.ccall('engine_record_operation', 'number', ['string'], [makeOp('4', 'INSERT', 2, '', 'D', 2, 3)]), 0);
assert.equal(callStr('engine_get_document_text'), 'ABD');
assert.equal(mod._engine_get_undo_size(), 3);
assert.equal(mod._engine_get_redo_size(), 0, 'New edit after undo must clear redo stack in C/WASM');

// Undo all and Redo all
assert.equal(mod._engine_undo(), 0);
assert.equal(mod._engine_undo(), 0);
assert.equal(mod._engine_undo(), 0);
assert.equal(callStr('engine_get_document_text'), '');
assert.equal(mod._engine_undo(), -4, 'Underflow must return SW_ERR_STACK_EMPTY (-4)');

assert.equal(mod._engine_redo(), 0);
assert.equal(mod._engine_redo(), 0);
assert.equal(mod._engine_redo(), 0);
assert.equal(callStr('engine_get_document_text'), 'ABD');

// Verify isolated replay in C/WASM does not touch live stacks
const replayJson = callStr('engine_replay_project_json', '', 0);
const replay = JSON.parse(replayJson);
assert.equal(replay.document.text, 'A');
assert.equal(mod._engine_get_undo_size(), 3);

// Verify Stack Laboratory in C/WASM
assert.equal(mod._lab_stack_init(2), 0);
assert.equal(mod._lab_stack_is_empty(), 1);
assert.equal(mod.ccall('lab_stack_push', 'number', ['string', 'string'], ['Push A', 'INSERT']), 0);
assert.equal(mod.ccall('lab_stack_push', 'number', ['string', 'string'], ['Push B', 'FORMAT']), 0);
assert.equal(mod._lab_stack_is_full(), 1);
assert.equal(mod.ccall('lab_stack_push', 'number', ['string', 'string'], ['Overflow', 'DELETE']), -5);
const poppedLab = JSON.parse(callStr('lab_stack_pop'));
assert.equal(poppedLab.after_content, 'Push B');

// Verify checksum helper
const csum = callStr('engine_compute_checksum', 'ABD', '{}');
assert.equal(mod.ccall('engine_verify_checksum', 'number', ['string', 'string', 'string'], ['ABD', '{}', csum]), 0);
assert.equal(mod.ccall('engine_verify_checksum', 'number', ['string', 'string', 'string'], ['TAMPERED', '{}', csum]), -11);

mod._engine_destroy();
console.log('[PASS] test_wasm.mjs: all C/WASM bridge & Stack Engine tests passed!');
