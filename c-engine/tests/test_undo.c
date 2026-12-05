#include "undo.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static EditOperation *ins_op(const char *id, int pos, const char *text, long long ts) {
    int end = pos + (int)strlen(text);
    return operation_create(
        id, OP_INSERT, "doc-1", "main", pos, 0, "", text, "{}", "{}",
        pos, pos, end, end, ts, "typing"
    );
}

static void test_abc_undo_sequence(void) {
    DocumentState doc;
    Stack undo_s, redo_s;
    assert(doc_init(&doc, "doc-1", "main", "") == SW_OK);
    assert(stack_init(&undo_s, 4, 64) == SW_OK);
    assert(stack_init(&redo_s, 4, 64) == SW_OK);

    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("1", 0, "A", 100), 0, NULL) == SW_OK);
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("2", 1, "B", 200), 0, NULL) == SW_OK);
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("3", 2, "C", 300), 0, NULL) == SW_OK);
    assert(strcmp(doc.text, "ABC") == 0);
    assert(stack_size(&undo_s) == 3);
    assert(stack_size(&redo_s) == 0);

    const EditOperation *op = NULL;
    assert(undo_execute(&doc, &undo_s, &redo_s, &op) == SW_OK);
    assert(strcmp(doc.text, "AB") == 0);
    assert(doc.cursor_start == 2);
    assert(stack_size(&undo_s) == 2);
    assert(stack_size(&redo_s) == 1);
    assert(strcmp(stack_peek(&redo_s)->after_content, "C") == 0);

    assert(undo_execute(&doc, &undo_s, &redo_s, &op) == SW_OK);
    assert(strcmp(doc.text, "A") == 0);
    assert(stack_size(&undo_s) == 1);
    assert(stack_size(&redo_s) == 2);

    assert(undo_execute(&doc, &undo_s, &redo_s, &op) == SW_OK);
    assert(strcmp(doc.text, "") == 0);
    assert(stack_is_empty(&undo_s) == 1);
    assert(stack_size(&redo_s) == 3);

    /* Underflow check */
    assert(undo_execute(&doc, &undo_s, &redo_s, &op) == SW_ERR_STACK_EMPTY);
    assert(strcmp(doc.text, "") == 0);

    stack_destroy(&undo_s);
    stack_destroy(&redo_s);
    doc_destroy(&doc);
    assert(sw_test_get_active_allocations() == 0);
}

static void test_undo_atomicity_on_redo_capacity_failure(void) {
    DocumentState doc;
    Stack undo_s, redo_s;
    assert(doc_init(&doc, "doc-1", "main", "") == SW_OK);
    assert(stack_init(&undo_s, 4, 64) == SW_OK);
    assert(stack_init(&redo_s, 1, 1) == SW_OK); /* Redo max_capacity = 1 */

    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("1", 0, "A", 100), 0, NULL) == SW_OK);
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("2", 1, "B", 200), 0, NULL) == SW_OK);

    assert(undo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    assert(strcmp(doc.text, "A") == 0);
    assert(stack_is_full(&redo_s) == 1);

    /* Second undo must fail cleanly without corrupting document or losing op "1" */
    assert(undo_execute(&doc, &undo_s, &redo_s, NULL) == SW_ERR_STACK_FULL);
    assert(strcmp(doc.text, "A") == 0);
    assert(stack_size(&undo_s) == 1);
    assert(stack_size(&redo_s) == 1);

    stack_destroy(&undo_s);
    stack_destroy(&redo_s);
    doc_destroy(&doc);
    assert(sw_test_get_active_allocations() == 0);
}

static void test_operation_grouping_coalescing(void) {
    DocumentState doc;
    Stack undo_s, redo_s;
    assert(doc_init(&doc, "doc-1", "main", "") == SW_OK);
    assert(stack_init(&undo_s, 4, 64) == SW_OK);
    assert(stack_init(&redo_s, 4, 64) == SW_OK);

    int coalesced = 0;
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("1", 0, "H", 1000), 400, &coalesced) == SW_OK);
    assert(coalesced == 0);
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("2", 1, "i", 1100), 400, &coalesced) == SW_OK);
    assert(coalesced == 1);
    assert(stack_size(&undo_s) == 1);
    assert(strcmp(doc.text, "Hi") == 0);

    /* Space breaks group */
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("3", 2, " ", 1150), 400, &coalesced) == SW_OK);
    assert(coalesced == 0);
    assert(stack_size(&undo_s) == 2);

    assert(undo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    assert(strcmp(doc.text, "Hi") == 0);
    assert(undo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    assert(strcmp(doc.text, "") == 0);

    stack_destroy(&undo_s);
    stack_destroy(&redo_s);
    doc_destroy(&doc);
    assert(sw_test_get_active_allocations() == 0);
}

int main(void) {
    sw_test_reset_alloc_stats();
    test_abc_undo_sequence();
    test_undo_atomicity_on_redo_capacity_failure();
    test_operation_grouping_coalescing();
    printf("[PASS] test_undo.c: all tests passed with 0 memory leaks.\n");
    return 0;
}
