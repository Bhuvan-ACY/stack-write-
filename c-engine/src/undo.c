#include "undo.h"

#include <stdlib.h>
#include <string.h>

static int utf16_len_quick(const char *s) {
    if (s == NULL) return 0;
    int units = 0;
    const unsigned char *p = (const unsigned char *)s;
    while (*p) {
        unsigned char c = *p;
        size_t clen = 1;
        if ((c & 0x80) == 0) clen = 1;
        else if ((c & 0xE0) == 0xC0) clen = 2;
        else if ((c & 0xF0) == 0xE0) clen = 3;
        else if ((c & 0xF8) == 0xF0) clen = 4;

        for (size_t k = 0; k < clen && *p != '\0'; k++) {
            p++;
        }
        units += (clen == 4) ? 2 : 1;
    }
    return units;
}

static int can_coalesce_insert(
    const EditOperation *top_op,
    const EditOperation *new_op,
    const Stack *redo_stack,
    int grouping_interval_ms
) {
    if (grouping_interval_ms <= 0 || top_op == NULL || new_op == NULL) {
        return 0;
    }
    if (!stack_is_empty(redo_stack)) {
        return 0;
    }
    if (top_op->operation_type != OP_INSERT || new_op->operation_type != OP_INSERT) {
        return 0;
    }
    if (strcmp(top_op->document_id, new_op->document_id) != 0 ||
        strcmp(top_op->branch_id, new_op->branch_id) != 0) {
        return 0;
    }
    if (strcmp(top_op->before_attributes, "{}") != 0 ||
        strcmp(top_op->after_attributes, "{}") != 0 ||
        strcmp(new_op->before_attributes, "{}") != 0 ||
        strcmp(new_op->after_attributes, "{}") != 0) {
        return 0;
    }
    if (top_op->before_content[0] != '\0' || new_op->before_content[0] != '\0') {
        return 0;
    }

    int top_after_u16 = utf16_len_quick(top_op->after_content);
    if (top_op->position + top_after_u16 != new_op->position) {
        return 0;
    }

    /* Separate groups on whitespace or newline */
    if (new_op->after_content[0] == ' ' || new_op->after_content[0] == '\n' ||
        new_op->after_content[0] == '\t') {
        return 0;
    }

    if (new_op->group_id[0] != '\0' && top_op->group_id[0] != '\0' &&
        strcmp(new_op->group_id, top_op->group_id) != 0) {
        return 0;
    }

    long long delta = new_op->timestamp - top_op->timestamp;
    if (delta < 0 || delta > (long long)grouping_interval_ms) {
        return 0;
    }
    return 1;
}

int undo_record_edit(
    DocumentState *doc,
    Stack *undo_stack,
    Stack *redo_stack,
    EditOperation *op,
    int grouping_interval_ms,
    int *out_coalesced
) {
    if (out_coalesced) {
        *out_coalesced = 0;
    }
    if (doc == NULL || undo_stack == NULL || redo_stack == NULL || op == NULL) {
        return SW_ERR_NULL_PTR;
    }

    int rc = doc_can_apply(doc, op);
    if (rc != SW_OK) {
        return rc;
    }

    const EditOperation *peek_top = stack_peek(undo_stack);
    if (can_coalesce_insert(peek_top, op, redo_stack, grouping_interval_ms)) {
        EditOperation *mut_top = undo_stack->items[undo_stack->size - 1];
        size_t old_len = strlen(mut_top->after_content);
        size_t add_len = strlen(op->after_content);
        char *merged = (char *)sw_malloc(old_len + add_len + 1);
        if (merged == NULL) {
            return SW_ERR_ALLOC_FAILED;
        }
        memcpy(merged, mut_top->after_content, old_len);
        memcpy(merged + old_len, op->after_content, add_len + 1);

        rc = doc_apply(doc, op);
        if (rc != SW_OK) {
            sw_free(merged);
            return rc;
        }

        sw_free(mut_top->after_content);
        mut_top->after_content = merged;
        mut_top->selection_after_start = op->selection_after_start;
        mut_top->selection_after_end = op->selection_after_end;
        mut_top->timestamp = op->timestamp;

        /* Mandatory rule: any new edit clears the Redo Stack */
        stack_clear(redo_stack);
        operation_destroy(op);
        if (out_coalesced) {
            *out_coalesced = 1;
        }
        return SW_OK;
    }

    /* Ensure undo_stack capacity BEFORE mutating the document */
    rc = stack_ensure_capacity_for_push(undo_stack);
    if (rc != SW_OK) {
        return rc;
    }

    rc = doc_apply(doc, op);
    if (rc != SW_OK) {
        return rc;
    }

    /* Commit stack transitions atomically */
    stack_clear(redo_stack);
    rc = stack_push(undo_stack, op);
    if (rc != SW_OK) {
        /* Should never occur due to pre-check, but keep consistency if it did */
        doc_apply_inverse(doc, op);
        return rc;
    }
    return SW_OK;
}

int undo_execute(
    DocumentState *doc,
    Stack *undo_stack,
    Stack *redo_stack,
    const EditOperation **out_undone_op
) {
    if (out_undone_op) {
        *out_undone_op = NULL;
    }
    if (doc == NULL || undo_stack == NULL || redo_stack == NULL) {
        return SW_ERR_NULL_PTR;
    }

    /* 1. Check whether Undo Stack is empty */
    if (stack_is_empty(undo_stack)) {
        return SW_ERR_STACK_EMPTY;
    }

    /* 2. Peek top operation without modifying stack */
    const EditOperation *top_op = stack_peek(undo_stack);
    if (top_op == NULL) {
        return SW_ERR_STACK_EMPTY;
    }

    /* 3. Validate inverse can be applied */
    int rc = doc_can_apply_inverse(doc, top_op);
    if (rc != SW_OK) {
        return rc;
    }

    /* 4. Pre-allocate Redo Stack capacity before mutating document or popping */
    rc = stack_ensure_capacity_for_push(redo_stack);
    if (rc != SW_OK) {
        return rc;
    }

    /* 5. Apply inverse edit to DocumentState */
    rc = doc_apply_inverse(doc, top_op);
    if (rc != SW_OK) {
        return rc;
    }

    /* 6. Transfer pointer ownership from Undo Stack to Redo Stack (O(1)) */
    EditOperation *popped = NULL;
    rc = stack_pop(undo_stack, &popped);
    if (rc != SW_OK || popped == NULL) {
        doc_apply(doc, top_op);
        return rc != SW_OK ? rc : SW_ERR_APPLY_FAILED;
    }

    rc = stack_push(redo_stack, popped);
    if (rc != SW_OK) {
        /* Restore original stack and document if push ever failed */
        stack_push(undo_stack, popped);
        doc_apply(doc, popped);
        return rc;
    }

    if (out_undone_op) {
        *out_undone_op = popped;
    }
    return SW_OK;
}
