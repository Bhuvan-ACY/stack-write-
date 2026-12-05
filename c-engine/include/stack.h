#ifndef SMARTWRITE_STACK_H
#define SMARTWRITE_STACK_H

#include "operation.h"
#include <stddef.h>

#define SW_DEFAULT_STACK_CAPACITY 16
#define SW_DEFAULT_MAX_STACK_CAPACITY 2048

typedef struct {
    EditOperation **items;
    int top;
    size_t size;
    size_t capacity;
    size_t max_capacity;
} Stack;

/* Lifecycle */
int stack_init(Stack *stack, size_t initial_capacity, size_t max_capacity);
void stack_destroy(Stack *stack);
int stack_clear(Stack *stack);

/* Core LIFO Operations */
int stack_push(Stack *stack, EditOperation *op);
int stack_pop(Stack *stack, EditOperation **out_op);
const EditOperation *stack_peek(const Stack *stack);
int stack_is_empty(const Stack *stack);
int stack_is_full(const Stack *stack);
size_t stack_size(const Stack *stack);
size_t stack_capacity(const Stack *stack);
size_t stack_max_capacity(const Stack *stack);

/* Capacity pre-allocation for transactional Undo/Redo guarantees */
int stack_ensure_capacity_for_push(Stack *stack);
int stack_set_max_capacity(Stack *stack, size_t max_capacity);

/* Read-only inspection for Stack visualization (index 0 = bottom, size - 1 = top) */
const EditOperation *stack_get_at(const Stack *stack, size_t index);
char *stack_to_json(const Stack *stack, const char *stack_name);

#endif /* SMARTWRITE_STACK_H */
