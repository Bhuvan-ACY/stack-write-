#include "undo.h"
#include "redo.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static EditOperation *ins_op(const char *id, int pos, const char *text) {
    int end = pos + (int)strlen(text);
    return operation_create(
        id, OP_INSERT, "doc-1", "main", pos, 0, "", text, "{}", "{}",
        pos, pos, end, end, 1000, "g"
    );
}

static void test_mandatory_new_edit_clears_redo_stack(void) {
    DocumentState doc;
    Stack undo_s, redo_s;
    assert(doc_init(&doc, "doc-1", "main", "") == SW_OK);
    assert(stack_init(&undo_s, 4, 64) == SW_OK);
    assert(stack_init(&redo_s, 4, 64) == SW_OK);

    /* Rules Section 7 canonical test case: Insert A, B, C -> Undo -> Insert D */
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("1", 0, "A"), 0, NULL) == SW_OK);
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("2", 1, "B"), 0, NULL) == SW_OK);
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("3", 2, "C"), 0, NULL) == SW_OK);
    assert(strcmp(doc.text, "ABC") == 0);

    assert(undo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    assert(strcmp(doc.text, "AB") == 0);
    assert(stack_size(&undo_s) == 2);
    assert(stack_size(&redo_s) == 1);

    /* New edit D MUST clear Redo Stack */
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("4", 2, "D"), 0, NULL) == SW_OK);
    assert(strcmp(doc.text, "ABD") == 0);
    assert(stack_size(&undo_s) == 3);
    assert(stack_is_empty(&redo_s) == 1);
    assert(redo_execute(&doc, &undo_s, &redo_s, NULL) == SW_ERR_STACK_EMPTY);

    stack_destroy(&undo_s);
    stack_destroy(&redo_s);
    doc_destroy(&doc);
    assert(sw_test_get_active_allocations() == 0);
}

static void test_multiple_undo_and_redo_with_formatting(void) {
    DocumentState doc;
    Stack undo_s, redo_s;
    assert(doc_init(&doc, "doc-1", "main", "") == SW_OK);
    assert(stack_init(&undo_s, 4, 64) == SW_OK);
    assert(stack_init(&redo_s, 4, 64) == SW_OK);

    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("1", 0, "Hello"), 0, NULL) == SW_OK);
    assert(undo_record_edit(&doc, &undo_s, &redo_s, ins_op("2", 5, " World"), 0, NULL) == SW_OK);

    EditOperation *fmt = operation_create(
        "3", OP_FORMAT, "doc-1", "main", 0, 5, "Hello", "Hello",
        "{\"bold\":false}", "{\"bold\":true}", 0, 5, 0, 5, 1003, "fmt"
    );
    assert(undo_record_edit(&doc, &undo_s, &redo_s, fmt, 0, NULL) == SW_OK);
    assert(strcmp(doc.text, "Hello World") == 0);

    /* Undo all 3 */
    assert(undo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    char *attrs = doc_get_attributes_at(&doc, 0, 5);
    assert(strcmp(attrs, "{\"bold\":false}") == 0);
    sw_free(attrs);

    assert(undo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    assert(strcmp(doc.text, "Hello") == 0);

    assert(undo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    assert(strcmp(doc.text, "") == 0);
    assert(stack_size(&redo_s) == 3);

    /* Redo all 3 */
    assert(redo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    assert(strcmp(doc.text, "Hello") == 0);

    assert(redo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    assert(strcmp(doc.text, "Hello World") == 0);

    assert(redo_execute(&doc, &undo_s, &redo_s, NULL) == SW_OK);
    attrs = doc_get_attributes_at(&doc, 0, 5);
    assert(strcmp(attrs, "{\"bold\":true}") == 0);
    sw_free(attrs);

    assert(stack_is_empty(&redo_s) == 1);
    assert(stack_size(&undo_s) == 3);

    stack_destroy(&undo_s);
    stack_destroy(&redo_s);
    doc_destroy(&doc);
    assert(sw_test_get_active_allocations() == 0);
}

int main(void) {
    sw_test_reset_alloc_stats();
    test_mandatory_new_edit_clears_redo_stack();
    test_multiple_undo_and_redo_with_formatting();
    printf("[PASS] test_redo.c: all tests passed with 0 memory leaks.\n");
    return 0;
}
