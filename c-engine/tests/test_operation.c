#include "operation.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void test_operation_validation_and_json(void) {
    const char *json =
        "{\"operation_id\":\"op-42\",\"operation_type\":\"REPLACE\","
        "\"document_id\":\"doc-9\",\"branch_id\":\"main\","
        "\"position\":6,\"length\":5,\"before_content\":\"world\","
        "\"after_content\":\"C\\nWASM\",\"before_attributes\":\"{}\","
        "\"after_attributes\":{\"bold\":true},"
        "\"selection_before_start\":6,\"selection_before_end\":11,"
        "\"selection_after_start\":12,\"selection_after_end\":12,"
        "\"timestamp\":1700000001234,\"group_id\":\"g-replace\"}";

    EditOperation *op = operation_from_json(json);
    assert(op != NULL);
    assert(operation_validate(op) == SW_OK);
    assert(strcmp(op->operation_id, "op-42") == 0);
    assert(op->operation_type == OP_REPLACE);
    assert(op->position == 6);
    assert(strcmp(op->before_content, "world") == 0);
    assert(strcmp(op->after_content, "C\nWASM") == 0);
    assert(strstr(op->after_attributes, "\"bold\":true") != NULL);

    char *serialized = operation_to_json(op);
    assert(serialized != NULL);
    EditOperation *roundtrip = operation_from_json(serialized);
    assert(roundtrip != NULL);
    assert(strcmp(roundtrip->after_content, "C\nWASM") == 0);
    assert(roundtrip->timestamp == 1700000001234LL);

    operation_destroy(roundtrip);
    sw_free(serialized);
    operation_destroy(op);

    /* Invalid operation checks */
    EditOperation *bad = operation_create("", OP_INSERT, "d", "main", 0, 0, "", "x", "{}", "{}", 0, 0, 1, 1, 1, "g");
    assert(operation_validate(bad) == SW_ERR_INVALID_OP);
    operation_destroy(bad);

    bad = operation_create("id", OP_INSERT, "d", "main", -1, 0, "", "x", "{}", "{}", 0, 0, 1, 1, 1, "g");
    assert(operation_validate(bad) == SW_ERR_INVALID_POS);
    operation_destroy(bad);

    assert(sw_test_get_active_allocations() == 0);
}

static void test_document_all_five_operations_and_utf8(void) {
    DocumentState doc;
    assert(doc_init(&doc, "doc-1", "main", "") == SW_OK);

    /* 1. INSERT with Unicode surrogate pair emoji */
    EditOperation *ins = operation_create(
        "op-1", OP_INSERT, "doc-1", "main", 0, 0, "", "Hi \xF0\x9F\x9A\x80!", "{}", "{}",
        0, 0, 6, 6, 100, "g1"
    );
    assert(doc_apply(&doc, ins) == SW_OK);
    assert(strcmp(doc.text, "Hi \xF0\x9F\x9A\x80!") == 0);
    assert(doc.cursor_start == 6);

    /* 2. PASTE after emoji (UTF-16 pos 5 = after 'Hi ' (3) + emoji (2)) */
    EditOperation *paste = operation_create(
        "op-2", OP_PASTE, "doc-1", "main", 5, 0, "", " WASM", "{}", "{}",
        5, 5, 10, 10, 101, "g2"
    );
    assert(doc_apply(&doc, paste) == SW_OK);
    assert(strcmp(doc.text, "Hi \xF0\x9F\x9A\x80 WASM!") == 0);

    /* 3. REPLACE "WASM" at UTF-16 pos 6 */
    EditOperation *rep = operation_create(
        "op-3", OP_REPLACE, "doc-1", "main", 6, 4, "WASM", "SmartWrite", "{}", "{}",
        6, 10, 16, 16, 102, "g3"
    );
    assert(doc_apply(&doc, rep) == SW_OK);
    assert(strcmp(doc.text, "Hi \xF0\x9F\x9A\x80 SmartWrite!") == 0);

    /* 4. FORMAT range [6, 16] bold */
    EditOperation *fmt = operation_create(
        "op-4", OP_FORMAT, "doc-1", "main", 6, 10, "SmartWrite", "SmartWrite",
        "{\"bold\":false}", "{\"bold\":true}", 6, 16, 6, 16, 103, "g4"
    );
    assert(doc_apply(&doc, fmt) == SW_OK);
    char *attrs = doc_get_attributes_at(&doc, 6, 10);
    assert(strcmp(attrs, "{\"bold\":true}") == 0);
    sw_free(attrs);

    /* 5. DELETE "!" at pos 16 */
    EditOperation *del = operation_create(
        "op-5", OP_DELETE, "doc-1", "main", 16, 1, "!", "", "{}", "{}",
        17, 17, 16, 16, 104, "g5"
    );
    assert(doc_apply(&doc, del) == SW_OK);
    assert(strcmp(doc.text, "Hi \xF0\x9F\x9A\x80 SmartWrite") == 0);

    /* Out-of-bounds edit rejected without mutating doc */
    EditOperation *bad_del = operation_create(
        "op-bad", OP_DELETE, "doc-1", "main", 99, 1, "x", "", "{}", "{}",
        99, 99, 99, 99, 105, "g6"
    );
    assert(doc_apply(&doc, bad_del) == SW_ERR_INVALID_POS);
    assert(strcmp(doc.text, "Hi \xF0\x9F\x9A\x80 SmartWrite") == 0);
    operation_destroy(bad_del);

    /* Reverse all 5 operations cleanly */
    assert(doc_apply_inverse(&doc, del) == SW_OK);
    assert(strcmp(doc.text, "Hi \xF0\x9F\x9A\x80 SmartWrite!") == 0);

    assert(doc_apply_inverse(&doc, fmt) == SW_OK);
    attrs = doc_get_attributes_at(&doc, 6, 10);
    assert(strcmp(attrs, "{\"bold\":false}") == 0);
    sw_free(attrs);

    assert(doc_apply_inverse(&doc, rep) == SW_OK);
    assert(strcmp(doc.text, "Hi \xF0\x9F\x9A\x80 WASM!") == 0);

    assert(doc_apply_inverse(&doc, paste) == SW_OK);
    assert(strcmp(doc.text, "Hi \xF0\x9F\x9A\x80!") == 0);

    assert(doc_apply_inverse(&doc, ins) == SW_OK);
    assert(strcmp(doc.text, "") == 0);

    operation_destroy(del);
    operation_destroy(fmt);
    operation_destroy(rep);
    operation_destroy(paste);
    operation_destroy(ins);
    doc_destroy(&doc);
    assert(sw_test_get_active_allocations() == 0);
}

int main(void) {
    sw_test_reset_alloc_stats();
    test_operation_validation_and_json();
    test_document_all_five_operations_and_utf8();
    printf("[PASS] test_operation.c: all tests passed with 0 memory leaks.\n");
    return 0;
}
