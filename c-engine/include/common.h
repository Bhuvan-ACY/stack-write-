#ifndef SMARTWRITE_COMMON_H
#define SMARTWRITE_COMMON_H

#include <stddef.h>

typedef enum {
    SW_OK = 0,
    SW_ERR_NULL_PTR = -1,
    SW_ERR_INVALID_ARG = -2,
    SW_ERR_ALLOC_FAILED = -3,
    SW_ERR_STACK_EMPTY = -4,
    SW_ERR_STACK_FULL = -5,
    SW_ERR_INVALID_OP = -6,
    SW_ERR_INVALID_POS = -7,
    SW_ERR_INVALID_RANGE = -8,
    SW_ERR_APPLY_FAILED = -9,
    SW_ERR_NOT_FOUND = -10,
    SW_ERR_CORRUPT_DATA = -11,
    SW_ERR_DUPLICATE = -12,
    SW_ERR_CAPACITY_LIMIT = -13,
    SW_ERR_NOT_INITIALIZED = -14
} SWStatus;

/* Safe memory allocation wrappers with optional test failure injection */
void *sw_malloc(size_t size);
void *sw_calloc(size_t count, size_t size);
void *sw_realloc(void *ptr, size_t size);
void sw_free(void *ptr);
char *sw_strdup(const char *src);

/* Test-only allocation fault injection: fail after N successful allocations (-1 disables) */
void sw_test_set_alloc_fail_after(int count);
long sw_test_get_active_allocations(void);
void sw_test_reset_alloc_stats(void);

const char *sw_status_message(int status);

/* Growable string builder for safe JSON serialization in C */
typedef struct {
    char *data;
    size_t len;
    size_t cap;
} SWStringBuilder;

int sw_sb_init(SWStringBuilder *sb, size_t initial_cap);
void sw_sb_destroy(SWStringBuilder *sb);
int sw_sb_append(SWStringBuilder *sb, const char *str);
int sw_sb_append_n(SWStringBuilder *sb, const char *str, size_t n);
int sw_sb_appendf(SWStringBuilder *sb, const char *fmt, ...);
int sw_sb_append_json_str(SWStringBuilder *sb, const char *str);
char *sw_sb_detach(SWStringBuilder *sb);

#endif /* SMARTWRITE_COMMON_H */
