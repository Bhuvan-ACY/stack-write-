#include "common.h"

#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int g_fail_after = -1;
static long g_active_allocs = 0;

void sw_test_set_alloc_fail_after(int count) {
    g_fail_after = count;
}

long sw_test_get_active_allocations(void) {
    return g_active_allocs;
}

void sw_test_reset_alloc_stats(void) {
    g_fail_after = -1;
    g_active_allocs = 0;
}

static int sw_should_fail_alloc(void) {
    if (g_fail_after == 0) {
        return 1;
    }
    if (g_fail_after > 0) {
        g_fail_after--;
    }
    return 0;
}

void *sw_malloc(size_t size) {
    if (size == 0) {
        size = 1;
    }
    if (sw_should_fail_alloc()) {
        return NULL;
    }
    void *ptr = malloc(size);
    if (ptr != NULL) {
        g_active_allocs++;
    }
    return ptr;
}

void *sw_calloc(size_t count, size_t size) {
    if (count == 0 || size == 0) {
        count = 1;
        size = 1;
    }
    if (sw_should_fail_alloc()) {
        return NULL;
    }
    void *ptr = calloc(count, size);
    if (ptr != NULL) {
        g_active_allocs++;
    }
    return ptr;
}

void *sw_realloc(void *ptr, size_t size) {
    if (ptr == NULL) {
        return sw_malloc(size);
    }
    if (size == 0) {
        size = 1;
    }
    if (sw_should_fail_alloc()) {
        return NULL;
    }
    return realloc(ptr, size);
}

void sw_free(void *ptr) {
    if (ptr != NULL) {
        g_active_allocs--;
        free(ptr);
    }
}

char *sw_strdup(const char *src) {
    if (src == NULL) {
        return NULL;
    }
    size_t len = strlen(src);
    char *copy = (char *)sw_malloc(len + 1);
    if (copy == NULL) {
        return NULL;
    }
    memcpy(copy, src, len + 1);
    return copy;
}

const char *sw_status_message(int status) {
    switch (status) {
        case SW_OK: return "Operation succeeded";
        case SW_ERR_NULL_PTR: return "Null pointer provided";
        case SW_ERR_INVALID_ARG: return "Invalid argument";
        case SW_ERR_ALLOC_FAILED: return "Memory allocation failed";
        case SW_ERR_STACK_EMPTY: return "Stack is empty (underflow)";
        case SW_ERR_STACK_FULL: return "Stack capacity reached (overflow)";
        case SW_ERR_INVALID_OP: return "Invalid editing operation";
        case SW_ERR_INVALID_POS: return "Invalid document position";
        case SW_ERR_INVALID_RANGE: return "Invalid document range or content mismatch";
        case SW_ERR_APPLY_FAILED: return "Failed to apply document mutation";
        case SW_ERR_NOT_FOUND: return "Requested record not found";
        case SW_ERR_CORRUPT_DATA: return "Corrupted snapshot or payload detected";
        case SW_ERR_DUPLICATE: return "Duplicate identifier";
        case SW_ERR_CAPACITY_LIMIT: return "Capacity limit reached";
        case SW_ERR_NOT_INITIALIZED: return "Engine is not initialized";
        default: return "Unknown engine error";
    }
}

int sw_sb_init(SWStringBuilder *sb, size_t initial_cap) {
    if (sb == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (initial_cap < 64) {
        initial_cap = 64;
    }
    sb->data = (char *)sw_malloc(initial_cap);
    if (sb->data == NULL) {
        sb->len = 0;
        sb->cap = 0;
        return SW_ERR_ALLOC_FAILED;
    }
    sb->data[0] = '\0';
    sb->len = 0;
    sb->cap = initial_cap;
    return SW_OK;
}

void sw_sb_destroy(SWStringBuilder *sb) {
    if (sb == NULL) {
        return;
    }
    sw_free(sb->data);
    sb->data = NULL;
    sb->len = 0;
    sb->cap = 0;
}

static int sw_sb_ensure(SWStringBuilder *sb, size_t add_len) {
    if (sb == NULL || sb->data == NULL) {
        return SW_ERR_NULL_PTR;
    }
    size_t needed = sb->len + add_len + 1;
    if (needed <= sb->cap) {
        return SW_OK;
    }
    size_t new_cap = sb->cap;
    while (new_cap < needed) {
        if (new_cap > ((size_t)-1) / 2) {
            new_cap = needed;
            break;
        }
        new_cap *= 2;
    }
    char *new_data = (char *)sw_realloc(sb->data, new_cap);
    if (new_data == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    sb->data = new_data;
    sb->cap = new_cap;
    return SW_OK;
}

int sw_sb_append_n(SWStringBuilder *sb, const char *str, size_t n) {
    if (sb == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (str == NULL || n == 0) {
        return SW_OK;
    }
    int rc = sw_sb_ensure(sb, n);
    if (rc != SW_OK) {
        return rc;
    }
    memcpy(sb->data + sb->len, str, n);
    sb->len += n;
    sb->data[sb->len] = '\0';
    return SW_OK;
}

int sw_sb_append(SWStringBuilder *sb, const char *str) {
    if (str == NULL) {
        return SW_OK;
    }
    return sw_sb_append_n(sb, str, strlen(str));
}

int sw_sb_appendf(SWStringBuilder *sb, const char *fmt, ...) {
    if (sb == NULL || fmt == NULL) {
        return SW_ERR_NULL_PTR;
    }
    va_list args;
    va_start(args, fmt);
    va_list args_copy;
    va_copy(args_copy, args);
    int needed = vsnprintf(NULL, 0, fmt, args_copy);
    va_end(args_copy);

    if (needed < 0) {
        va_end(args);
        return SW_ERR_INVALID_ARG;
    }
    int rc = sw_sb_ensure(sb, (size_t)needed);
    if (rc != SW_OK) {
        va_end(args);
        return rc;
    }
    vsnprintf(sb->data + sb->len, (size_t)needed + 1, fmt, args);
    va_end(args);
    sb->len += (size_t)needed;
    return SW_OK;
}

int sw_sb_append_json_str(SWStringBuilder *sb, const char *str) {
    if (sb == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (str == NULL) {
        return sw_sb_append(sb, "\"\"");
    }
    int rc = sw_sb_append_n(sb, "\"", 1);
    if (rc != SW_OK) {
        return rc;
    }
    const unsigned char *p = (const unsigned char *)str;
    while (*p) {
        unsigned char c = *p;
        switch (c) {
            case '\"': rc = sw_sb_append(sb, "\\\""); break;
            case '\\': rc = sw_sb_append(sb, "\\\\"); break;
            case '\b': rc = sw_sb_append(sb, "\\b"); break;
            case '\f': rc = sw_sb_append(sb, "\\f"); break;
            case '\n': rc = sw_sb_append(sb, "\\n"); break;
            case '\r': rc = sw_sb_append(sb, "\\r"); break;
            case '\t': rc = sw_sb_append(sb, "\\t"); break;
            default:
                if (c < 0x20) {
                    rc = sw_sb_appendf(sb, "\\u%04x", (unsigned int)c);
                } else {
                    rc = sw_sb_append_n(sb, (const char *)p, 1);
                }
                break;
        }
        if (rc != SW_OK) {
            return rc;
        }
        p++;
    }
    return sw_sb_append_n(sb, "\"", 1);
}

char *sw_sb_detach(SWStringBuilder *sb) {
    if (sb == NULL) {
        return NULL;
    }
    char *out = sb->data;
    sb->data = NULL;
    sb->len = 0;
    sb->cap = 0;
    return out;
}
