#include "redo.h"

int redo_execute(
    DocumentState *doc,
    Stack *undo_stack,
    Stack *redo_stack,
    const EditOperation **out_redone_op
) {
    if (out_redone_op) {
        *out_redone_op = NULL;
    }
    if (doc == NULL || undo_stack == NULL || redo_stack == NULL) {
        return SW_ERR_NULL_PTR;
    }

    /* 1. Check whether Redo Stack is empty */
    if (stack_is_empty(redo_stack)) {
        return SW_ERR_STACK_EMPTY;
    }

    /* 2. Peek top operation without modifying stack */
    const EditOperation *top_op = stack_peek(redo_stack);
    if (top_op == NULL) {
        return SW_ERR_STACK_EMPTY;
    }

    /* 3. Validate operation can be reapplied */
    int rc = doc_can_apply(doc, top_op);
    if (rc != SW_OK) {
        return rc;
    }

    /* 4. Pre-allocate Undo Stack capacity before mutating document or popping */
    rc = stack_ensure_capacity_for_push(undo_stack);
    if (rc != SW_OK) {
        return rc;
    }

    /* 5. Reapply original operation to DocumentState */
    rc = doc_apply(doc, top_op);
    if (rc != SW_OK) {
        return rc;
    }

    /* 6. Transfer pointer ownership from Redo Stack back to Undo Stack (O(1)) */
    EditOperation *popped = NULL;
    rc = stack_pop(redo_stack, &popped);
    if (rc != SW_OK || popped == NULL) {
        doc_apply_inverse(doc, top_op);
        return rc != SW_OK ? rc : SW_ERR_APPLY_FAILED;
    }

    rc = stack_push(undo_stack, popped);
    if (rc != SW_OK) {
        stack_push(redo_stack, popped);
        doc_apply_inverse(doc, popped);
        return rc;
    }

    if (out_redone_op) {
        *out_redone_op = popped;
    }
    return SW_OK;
}
