#ifndef SMARTWRITE_UNDO_H
#define SMARTWRITE_UNDO_H

#include "stack.h"
#include "operation.h"

/*
 * Records a new editing operation atomically:
 * - Validates operation and document position
 * - Optionally coalesces with top of undo_stack when grouping_interval_ms > 0
 * - Applies forward document transformation
 * - Clears redo_stack (mandatory new-edit-after-undo behavior)
 * - Pushes operation onto undo_stack (ownership transferred to undo_stack)
 */
int undo_record_edit(
    DocumentState *doc,
    Stack *undo_stack,
    Stack *redo_stack,
    EditOperation *op,
    int grouping_interval_ms,
    int *out_coalesced
);

/*
 * Executes authoritative Undo algorithm:
 * 1. Check undo_stack isEmpty -> SW_ERR_STACK_EMPTY
 * 2. Peek top operation
 * 3. Validate inverse can be applied
 * 4. Ensure redo_stack can accept a push without allocating after mutation
 * 5. Apply inverse edit to doc
 * 6. Pop from undo_stack and push onto redo_stack (ownership transferred)
 */
int undo_execute(
    DocumentState *doc,
    Stack *undo_stack,
    Stack *redo_stack,
    const EditOperation **out_undone_op
);

#endif /* SMARTWRITE_UNDO_H */
