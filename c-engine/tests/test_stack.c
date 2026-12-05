#include "stack.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static EditOperation *make_op(const char *id, const char *text) {
    return operation_create(
        id, OP_INSERT, "doc-1", "main", 0, 0,
        "", text, "{}", "{}", 0, 0, 1, 1, 1000, "g1"
    );
}

static void test_init_empty_and_underflow(void) {
    Stack s;
    assert(stack_init(&s, 4, 16) == SW_OK);
    assert(stack_is_empty(&s) == 1);
    assert(stack_is_full(&s) == 0);
    assert(stack_size(&s) == 0);
    assert(stack_capacity(&s) == 4);
    assert(stack_peek(&s) == NULL);

    EditOperation *popped = NULL;
    assert(stack_pop(&s, &popped) == SW_ERR_STACK_EMPTY);
    assert(popped == NULL);

    stack_destroy(&s);
    assert(sw_test_get_active_allocations() == 0);
}

static void test_lifo_push_peek_pop_and_resize(void) {
    Stack s;
    assert(stack_init(&s, 2, 10) == SW_OK);

    assert(stack_push(&s, make_op("op-1", "A")) == SW_OK);
    assert(stack_push(&s, make_op("op-2", "B")) == SW_OK);
    assert(stack_capacity(&s) == 2);
    assert(stack_is_empty(&s) == 0);

    /* Triggers dynamic resize 2 -> 4 */
    assert(stack_push(&s, make_op("op-3", "C")) == SW_OK);
    assert(stack_capacity(&s) == 4);
    assert(stack_size(&s) == 3);
    assert(s.top == 2);

    const EditOperation *top = stack_peek(&s);
    assert(top != NULL);
    assert(strcmp(top->operation_id, "op-3") == 0);
    assert(strcmp(top->after_content, "C") == 0);

    EditOperation *out = NULL;
    assert(stack_pop(&s, &out) == SW_OK);
    assert(strcmp(out->operation_id, "op-3") == 0);
    operation_destroy(out);

    assert(stack_pop(&s, &out) == SW_OK);
    assert(strcmp(out->operation_id, "op-2") == 0);
    operation_destroy(out);

    assert(stack_pop(&s, &out) == SW_OK);
    assert(strcmp(out->operation_id, "op-1") == 0);
    operation_destroy(out);

    assert(stack_is_empty(&s) == 1);
    assert(s.top == -1);

    stack_destroy(&s);
    assert(sw_test_get_active_allocations() == 0);
}

static void test_fixed_capacity_and_clear(void) {
    Stack s;
    assert(stack_init(&s, 2, 3) == SW_OK);

    assert(stack_push(&s, make_op("1", "A")) == SW_OK);
    assert(stack_push(&s, make_op("2", "B")) == SW_OK);
    assert(stack_push(&s, make_op("3", "C")) == SW_OK);
    assert(stack_is_full(&s) == 1);

    EditOperation *extra = make_op("4", "D");
    assert(stack_push(&s, extra) == SW_ERR_STACK_FULL);
    operation_destroy(extra);

    char *json = stack_to_json(&s, "test_stack");
    assert(json != NULL);
    assert(strstr(json, "\"is_full\":true") != NULL);
    assert(strstr(json, "\"size\":3") != NULL);
    sw_free(json);

    assert(stack_clear(&s) == SW_OK);
    assert(stack_is_empty(&s) == 1);
    assert(stack_is_full(&s) == 0);
    assert(stack_size(&s) == 0);

    stack_destroy(&s);
    assert(sw_test_get_active_allocations() == 0);
}

static void test_two_independent_stacks(void) {
    Stack undo_s, redo_s;
    assert(stack_init(&undo_s, 4, 32) == SW_OK);
    assert(stack_init(&redo_s, 4, 32) == SW_OK);

    assert(stack_push(&undo_s, make_op("u1", "X")) == SW_OK);
    assert(stack_push(&undo_s, make_op("u2", "Y")) == SW_OK);
    assert(stack_size(&undo_s) == 2);
    assert(stack_size(&redo_s) == 0);

    EditOperation *moved = NULL;
    assert(stack_pop(&undo_s, &moved) == SW_OK);
    assert(stack_push(&redo_s, moved) == SW_OK);
    assert(stack_size(&undo_s) == 1);
    assert(stack_size(&redo_s) == 1);
    assert(strcmp(stack_peek(&undo_s)->operation_id, "u1") == 0);
    assert(strcmp(stack_peek(&redo_s)->operation_id, "u2") == 0);

    stack_destroy(&undo_s);
    stack_destroy(&redo_s);
    assert(sw_test_get_active_allocations() == 0);
}

int main(void) {
    sw_test_reset_alloc_stats();
    test_init_empty_and_underflow();
    test_lifo_push_peek_pop_and_resize();
    test_fixed_capacity_and_clear();
    test_two_independent_stacks();
    printf("[PASS] test_stack.c: all tests passed with 0 memory leaks.\n");
    return 0;
}
