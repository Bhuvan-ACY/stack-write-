#include "smartwrite_engine.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void test_full_engine_and_lab_lifecycle(void) {
    assert(engine_initialize() == SW_OK);
    assert(engine_can_undo() == 0);
    assert(engine_can_redo() == 0);

    const char *op1 =
        "{\"operation_id\":\"e1\",\"operation_type\":\"INSERT\",\"document_id\":\"doc-1\","
        "\"branch_id\":\"main\",\"position\":0,\"length\":0,\"before_content\":\"\","
        "\"after_content\":\"Hello\",\"selection_before_start\":0,\"selection_before_end\":0,"
        "\"selection_after_start\":5,\"selection_after_end\":5,\"timestamp\":100,\"group_id\":\"g1\"}";

    assert(engine_record_operation(op1) == SW_OK);
    assert(engine_can_undo() == 1);
    assert(engine_get_undo_size() == 1);

    char *text = engine_get_document_text();
    assert(strcmp(text, "Hello") == 0);
    engine_free_string(text);

    assert(engine_undo() == SW_OK);
    assert(engine_can_undo() == 0);
    assert(engine_can_redo() == 1);

    text = engine_get_document_text();
    assert(strcmp(text, "") == 0);
    engine_free_string(text);

    assert(engine_redo() == SW_OK);
    text = engine_get_document_text();
    assert(strcmp(text, "Hello") == 0);
    engine_free_string(text);

    /* Stack Laboratory verification */
    assert(lab_stack_init(2) == SW_OK);
    assert(lab_stack_is_empty() == 1);
    assert(lab_stack_push("Frame A", "INSERT") == SW_OK);
    assert(lab_stack_push("Frame B", "FORMAT") == SW_OK);
    assert(lab_stack_is_full() == 1);
    assert(lab_stack_push("Frame C", "DELETE") == SW_ERR_STACK_FULL);

    char *peeked = lab_stack_peek();
    assert(peeked != NULL && strstr(peeked, "Frame B") != NULL);
    engine_free_string(peeked);

    char *popped = lab_stack_pop();
    assert(popped != NULL && strstr(popped, "Frame B") != NULL);
    engine_free_string(popped);
    assert(lab_stack_size() == 1);

    assert(lab_stack_clear() == SW_OK);
    assert(lab_stack_is_empty() == 1);

    engine_destroy();
    assert(sw_test_get_active_allocations() == 0);
}

static void test_oom_fault_injection_consistency(void) {
    /* Sweep allocation failures during engine_record_operation */
    for (int fail_idx = 0; fail_idx < 25; fail_idx++) {
        sw_test_reset_alloc_stats();
        assert(engine_initialize() == SW_OK);

        const char *seed =
            "{\"operation_id\":\"seed\",\"operation_type\":\"INSERT\",\"document_id\":\"doc-1\","
            "\"branch_id\":\"main\",\"position\":0,\"length\":0,\"before_content\":\"\","
            "\"after_content\":\"Start\",\"selection_before_start\":0,\"selection_before_end\":0,"
            "\"selection_after_start\":5,\"selection_after_end\":5,\"timestamp\":1,\"group_id\":\"g\"}";
        assert(engine_record_operation(seed) == SW_OK);

        sw_test_set_alloc_fail_after(fail_idx);
        const char *next =
            "{\"operation_id\":\"oom\",\"operation_type\":\"INSERT\",\"document_id\":\"doc-1\","
            "\"branch_id\":\"main\",\"position\":5,\"length\":0,\"before_content\":\"\","
            "\"after_content\":\" Next\",\"selection_before_start\":5,\"selection_before_end\":5,"
            "\"selection_after_start\":10,\"selection_after_end\":10,\"timestamp\":2,\"group_id\":\"g\"}";
        int rc = engine_record_operation(next);
        sw_test_set_alloc_fail_after(-1);

        if (rc == SW_OK) {
            char *t = engine_get_document_text();
            assert(strcmp(t, "Start Next") == 0);
            engine_free_string(t);
            assert(engine_get_undo_size() == 2);
        } else {
            /* Must preserve prior valid state on any OOM failure */
            char *t = engine_get_document_text();
            assert(strcmp(t, "Start") == 0);
            engine_free_string(t);
            assert(engine_get_undo_size() == 1);
        }

        engine_destroy();
        assert(sw_test_get_active_allocations() == 0);
    }
}

int main(void) {
    sw_test_reset_alloc_stats();
    test_full_engine_and_lab_lifecycle();
    test_oom_fault_injection_consistency();
    printf("[PASS] test_memory.c: all OOM fault-injection & lifecycle tests passed with 0 memory leaks.\n");
    return 0;
}
