#ifndef SMARTWRITE_OPERATION_H
#define SMARTWRITE_OPERATION_H

#include "common.h"
#include <stddef.h>

typedef enum {
    OP_NONE = 0,
    OP_INSERT = 1,
    OP_DELETE = 2,
    OP_REPLACE = 3,
    OP_FORMAT = 4,
    OP_PASTE = 5
} OperationType;

typedef struct {
    char *operation_id;
    OperationType operation_type;
    char *document_id;
    char *branch_id;
    int position;
    int length;

    char *before_content;
    char *after_content;

    char *before_attributes;
    char *after_attributes;

    int selection_before_start;
    int selection_before_end;
    int selection_after_start;
    int selection_after_end;

    long long timestamp;
    char *group_id;
} EditOperation;

typedef struct {
    int start;
    int end;
    char *attributes;
} FormatSpan;

typedef struct {
    char *document_id;
    char *branch_id;
    char *text;
    size_t text_len;
    size_t text_capacity;

    FormatSpan *spans;
    size_t span_count;
    size_t span_capacity;

    int cursor_start;
    int cursor_end;
    long long version;
} DocumentState;

/* EditOperation lifecycle & validation */
EditOperation *operation_create(
    const char *operation_id,
    OperationType operation_type,
    const char *document_id,
    const char *branch_id,
    int position,
    int length,
    const char *before_content,
    const char *after_content,
    const char *before_attributes,
    const char *after_attributes,
    int selection_before_start,
    int selection_before_end,
    int selection_after_start,
    int selection_after_end,
    long long timestamp,
    const char *group_id
);

EditOperation *operation_clone(const EditOperation *src);
void operation_destroy(EditOperation *op);
int operation_validate(const EditOperation *op);

const char *operation_type_to_string(OperationType type);
OperationType operation_type_from_string(const char *str);

EditOperation *operation_from_json(const char *json);
int operation_append_json(SWStringBuilder *sb, const EditOperation *op);
char *operation_to_json(const EditOperation *op);

/* Authoritative DocumentState lifecycle & transformations */
int doc_init(DocumentState *doc, const char *document_id, const char *branch_id, const char *initial_text);
void doc_destroy(DocumentState *doc);
int doc_reset(DocumentState *doc, const char *document_id, const char *branch_id, const char *initial_text);

int doc_can_apply(const DocumentState *doc, const EditOperation *op);
int doc_can_apply_inverse(const DocumentState *doc, const EditOperation *op);
int doc_apply(DocumentState *doc, const EditOperation *op);
int doc_apply_inverse(DocumentState *doc, const EditOperation *op);

int doc_append_state_json(SWStringBuilder *sb, const DocumentState *doc);
char *doc_get_attributes_at(const DocumentState *doc, int position, int length);

#endif /* SMARTWRITE_OPERATION_H */
