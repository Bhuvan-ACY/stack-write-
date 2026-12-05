#ifndef SMARTWRITE_REDO_H
#define SMARTWRITE_REDO_H

#include "stack.h"
#include "operation.h"

/*
 * Executes authoritative Redo algorithm:
 * 1. Check redo_stack isEmpty -> SW_ERR_STACK_EMPTY
 * 2. Peek top operation
 * 3. Validate operation can be reapplied to doc
 * 4. Ensure undo_stack can accept a push before mutating document
 * 5. Reapply operation to doc
 * 6. Pop from redo_stack and push onto undo_stack (ownership transferred)
 */
int redo_execute(
    DocumentState *doc,
    Stack *undo_stack,
    Stack *redo_stack,
    const EditOperation **out_redone_op
);

#endif /* SMARTWRITE_REDO_H */
