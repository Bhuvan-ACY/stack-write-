#include "stack.h"

#include <stdlib.h>
#include <string.h>

int stack_init(Stack *stack, size_t initial_capacity, size_t max_capacity) {
    if (stack == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (initial_capacity == 0) {
        initial_capacity = SW_DEFAULT_STACK_CAPACITY;
    }
    if (max_capacity > 0 && initial_capacity > max_capacity) {
        initial_capacity = max_capacity;
    }

    stack->items = (EditOperation **)sw_calloc(initial_capacity, sizeof(EditOperation *));
    if (stack->items == NULL) {
        stack->top = -1;
        stack->size = 0;
        stack->capacity = 0;
        stack->max_capacity = max_capacity;
        return SW_ERR_ALLOC_FAILED;
    }

    stack->top = -1;
    stack->size = 0;
    stack->capacity = initial_capacity;
    stack->max_capacity = max_capacity;
    return SW_OK;
}

int stack_clear(Stack *stack) {
    if (stack == NULL) {
        return SW_ERR_NULL_PTR;
    }
    for (size_t i = 0; i < stack->size; i++) {
        operation_destroy(stack->items[i]);
        stack->items[i] = NULL;
    }
    stack->top = -1;
    stack->size = 0;
    return SW_OK;
}

void stack_destroy(Stack *stack) {
    if (stack == NULL) {
        return;
    }
    stack_clear(stack);
    sw_free(stack->items);
    stack->items = NULL;
    stack->capacity = 0;
    stack->max_capacity = 0;
}

int stack_is_empty(const Stack *stack) {
    if (stack == NULL) {
        return 1;
    }
    return stack->size == 0 ? 1 : 0;
}

int stack_is_full(const Stack *stack) {
    if (stack == NULL) {
        return 0;
    }
    if (stack->max_capacity == 0) {
        return 0;
    }
    return stack->size >= stack->max_capacity ? 1 : 0;
}

size_t stack_size(const Stack *stack) {
    if (stack == NULL) {
        return 0;
    }
    return stack->size;
}

size_t stack_capacity(const Stack *stack) {
    if (stack == NULL) {
        return 0;
    }
    return stack->capacity;
}

size_t stack_max_capacity(const Stack *stack) {
    if (stack == NULL) {
        return 0;
    }
    return stack->max_capacity;
}

int stack_set_max_capacity(Stack *stack, size_t max_capacity) {
    if (stack == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (max_capacity > 0 && stack->size > max_capacity) {
        return SW_ERR_CAPACITY_LIMIT;
    }
    stack->max_capacity = max_capacity;
    return SW_OK;
}

int stack_ensure_capacity_for_push(Stack *stack) {
    if (stack == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (stack_is_full(stack)) {
        return SW_ERR_STACK_FULL;
    }
    if (stack->size < stack->capacity) {
        return SW_OK;
    }

    size_t new_cap = stack->capacity == 0 ? SW_DEFAULT_STACK_CAPACITY : stack->capacity * 2;
    if (stack->max_capacity > 0 && new_cap > stack->max_capacity) {
        new_cap = stack->max_capacity;
    }
    if (new_cap <= stack->capacity) {
        return SW_ERR_STACK_FULL;
    }

    EditOperation **new_items = (EditOperation **)sw_realloc(
        stack->items,
        new_cap * sizeof(EditOperation *)
    );
    if (new_items == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    for (size_t i = stack->capacity; i < new_cap; i++) {
        new_items[i] = NULL;
    }
    stack->items = new_items;
    stack->capacity = new_cap;
    return SW_OK;
}

int stack_push(Stack *stack, EditOperation *op) {
    if (stack == NULL || op == NULL) {
        return SW_ERR_NULL_PTR;
    }
    int rc = stack_ensure_capacity_for_push(stack);
    if (rc != SW_OK) {
        return rc;
    }
    stack->items[stack->size] = op;
    stack->size += 1;
    stack->top = (int)(stack->size - 1);
    return SW_OK;
}

int stack_pop(Stack *stack, EditOperation **out_op) {
    if (stack == NULL || out_op == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (stack_is_empty(stack)) {
        *out_op = NULL;
        return SW_ERR_STACK_EMPTY;
    }
    size_t idx = stack->size - 1;
    *out_op = stack->items[idx];
    stack->items[idx] = NULL;
    stack->size -= 1;
    stack->top = stack->size == 0 ? -1 : (int)(stack->size - 1);
    return SW_OK;
}

const EditOperation *stack_peek(const Stack *stack) {
    if (stack == NULL || stack_is_empty(stack)) {
        return NULL;
    }
    return stack->items[stack->size - 1];
}

const EditOperation *stack_get_at(const Stack *stack, size_t index) {
    if (stack == NULL || index >= stack->size) {
        return NULL;
    }
    return stack->items[index];
}

char *stack_to_json(const Stack *stack, const char *stack_name) {
    if (stack == NULL) {
        return NULL;
    }
    SWStringBuilder sb;
    if (sw_sb_init(&sb, 512) != SW_OK) {
        return NULL;
    }

    int rc = SW_OK;
    rc |= sw_sb_append(&sb, "{");
    rc |= sw_sb_append(&sb, "\"name\":");
    rc |= sw_sb_append_json_str(&sb, stack_name ? stack_name : "stack");
    rc |= sw_sb_appendf(&sb, ",\"top\":%d", stack->top);
    rc |= sw_sb_appendf(&sb, ",\"size\":%zu", stack->size);
    rc |= sw_sb_appendf(&sb, ",\"capacity\":%zu", stack->capacity);
    rc |= sw_sb_appendf(&sb, ",\"max_capacity\":%zu", stack->max_capacity);
    rc |= sw_sb_appendf(&sb, ",\"is_empty\":%s", stack_is_empty(stack) ? "true" : "false");
    rc |= sw_sb_appendf(&sb, ",\"is_full\":%s", stack_is_full(stack) ? "true" : "false");
    rc |= sw_sb_append(&sb, ",\"items\":[");

    for (size_t i = 0; i < stack->size; i++) {
        if (i > 0) {
            rc |= sw_sb_append(&sb, ",");
        }
        rc |= operation_append_json(&sb, stack->items[i]);
    }
    rc |= sw_sb_append(&sb, "]}");

    if (rc != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}
