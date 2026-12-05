#include "operation.h"

#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ---------------- UTF-8 / UTF-16 Offset Helpers ---------------- */

static size_t utf8_char_byte_len(unsigned char c) {
    if ((c & 0x80) == 0) return 1;
    if ((c & 0xE0) == 0xC0) return 2;
    if ((c & 0xF0) == 0xE0) return 3;
    if ((c & 0xF8) == 0xF0) return 4;
    return 1;
}

static int utf16_len_of_utf8_str(const char *s, size_t byte_len) {
    if (s == NULL) return 0;
    size_t i = 0;
    int units = 0;
    while (i < byte_len) {
        size_t clen = utf8_char_byte_len((unsigned char)s[i]);
        if (i + clen > byte_len) {
            clen = 1;
        }
        units += (clen == 4) ? 2 : 1;
        i += clen;
    }
    return units;
}

static int utf16_offset_to_byte_offset(
    const char *s,
    size_t byte_len,
    int utf16_pos,
    size_t *out_byte_offset
) {
    if (utf16_pos < 0 || out_byte_offset == NULL) {
        return SW_ERR_INVALID_POS;
    }
    size_t i = 0;
    int units = 0;
    while (i < byte_len && units < utf16_pos) {
        size_t clen = utf8_char_byte_len((unsigned char)s[i]);
        if (i + clen > byte_len) {
            clen = 1;
        }
        int u = (clen == 4) ? 2 : 1;
        if (units + u > utf16_pos) {
            return SW_ERR_INVALID_POS;
        }
        units += u;
        i += clen;
    }
    if (units != utf16_pos) {
        return SW_ERR_INVALID_POS;
    }
    *out_byte_offset = i;
    return SW_OK;
}

/* ---------------- Operation Type & Lifecycle ---------------- */

const char *operation_type_to_string(OperationType type) {
    switch (type) {
        case OP_INSERT: return "INSERT";
        case OP_DELETE: return "DELETE";
        case OP_REPLACE: return "REPLACE";
        case OP_FORMAT: return "FORMAT";
        case OP_PASTE: return "PASTE";
        default: return "NONE";
    }
}

OperationType operation_type_from_string(const char *str) {
    if (str == NULL) return OP_NONE;
    if (strcmp(str, "INSERT") == 0) return OP_INSERT;
    if (strcmp(str, "DELETE") == 0) return OP_DELETE;
    if (strcmp(str, "REPLACE") == 0) return OP_REPLACE;
    if (strcmp(str, "FORMAT") == 0) return OP_FORMAT;
    if (strcmp(str, "PASTE") == 0) return OP_PASTE;
    return OP_NONE;
}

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
) {
    EditOperation *op = (EditOperation *)sw_calloc(1, sizeof(EditOperation));
    if (op == NULL) {
        return NULL;
    }

    op->operation_type = operation_type;
    op->position = position;
    op->length = length;
    op->selection_before_start = selection_before_start;
    op->selection_before_end = selection_before_end;
    op->selection_after_start = selection_after_start;
    op->selection_after_end = selection_after_end;
    op->timestamp = timestamp;

    op->operation_id = sw_strdup(operation_id ? operation_id : "");
    op->document_id = sw_strdup(document_id ? document_id : "");
    op->branch_id = sw_strdup(branch_id ? branch_id : "main");
    op->before_content = sw_strdup(before_content ? before_content : "");
    op->after_content = sw_strdup(after_content ? after_content : "");
    op->before_attributes = sw_strdup(before_attributes ? before_attributes : "{}");
    op->after_attributes = sw_strdup(after_attributes ? after_attributes : "{}");
    op->group_id = sw_strdup(group_id ? group_id : "");

    if (!op->operation_id || !op->document_id || !op->branch_id ||
        !op->before_content || !op->after_content ||
        !op->before_attributes || !op->after_attributes || !op->group_id) {
        operation_destroy(op);
        return NULL;
    }

    return op;
}

EditOperation *operation_clone(const EditOperation *src) {
    if (src == NULL) {
        return NULL;
    }
    return operation_create(
        src->operation_id,
        src->operation_type,
        src->document_id,
        src->branch_id,
        src->position,
        src->length,
        src->before_content,
        src->after_content,
        src->before_attributes,
        src->after_attributes,
        src->selection_before_start,
        src->selection_before_end,
        src->selection_after_start,
        src->selection_after_end,
        src->timestamp,
        src->group_id
    );
}

void operation_destroy(EditOperation *op) {
    if (op == NULL) {
        return;
    }
    sw_free(op->operation_id);
    sw_free(op->document_id);
    sw_free(op->branch_id);
    sw_free(op->before_content);
    sw_free(op->after_content);
    sw_free(op->before_attributes);
    sw_free(op->after_attributes);
    sw_free(op->group_id);
    sw_free(op);
}

int operation_validate(const EditOperation *op) {
    if (op == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (op->operation_type < OP_INSERT || op->operation_type > OP_PASTE) {
        return SW_ERR_INVALID_OP;
    }
    if (op->operation_id == NULL || op->operation_id[0] == '\0') {
        return SW_ERR_INVALID_OP;
    }
    if (op->position < 0 || op->length < 0) {
        return SW_ERR_INVALID_POS;
    }
    if (op->selection_before_start < 0 || op->selection_before_end < op->selection_before_start ||
        op->selection_after_start < 0 || op->selection_after_end < op->selection_after_start) {
        return SW_ERR_INVALID_RANGE;
    }
    if (!op->before_content || !op->after_content ||
        !op->before_attributes || !op->after_attributes) {
        return SW_ERR_INVALID_OP;
    }

    switch (op->operation_type) {
        case OP_INSERT:
        case OP_PASTE:
            if (op->after_content[0] == '\0' && strcmp(op->after_attributes, "{}") == 0) {
                return SW_ERR_INVALID_OP;
            }
            break;
        case OP_DELETE:
            if (op->before_content[0] == '\0') {
                return SW_ERR_INVALID_OP;
            }
            break;
        case OP_REPLACE:
            if (op->before_content[0] == '\0' && op->after_content[0] == '\0') {
                return SW_ERR_INVALID_OP;
            }
            break;
        case OP_FORMAT:
            if (op->before_attributes[0] == '\0' || op->after_attributes[0] == '\0') {
                return SW_ERR_INVALID_OP;
            }
            break;
        default:
            return SW_ERR_INVALID_OP;
    }
    return SW_OK;
}

/* ---------------- Pure C JSON Parser & Serializer ---------------- */

static const char *skip_ws(const char *p) {
    while (p && (*p == ' ' || *p == '\t' || *p == '\n' || *p == '\r')) {
        p++;
    }
    return p;
}

static int append_utf8_codepoint(SWStringBuilder *sb, unsigned int cp) {
    char buf[4];
    if (cp <= 0x7F) {
        buf[0] = (char)cp;
        return sw_sb_append_n(sb, buf, 1);
    } else if (cp <= 0x7FF) {
        buf[0] = (char)(0xC0 | (cp >> 6));
        buf[1] = (char)(0x80 | (cp & 0x3F));
        return sw_sb_append_n(sb, buf, 2);
    } else if (cp <= 0xFFFF) {
        buf[0] = (char)(0xE0 | (cp >> 12));
        buf[1] = (char)(0x80 | ((cp >> 6) & 0x3F));
        buf[2] = (char)(0x80 | (cp & 0x3F));
        return sw_sb_append_n(sb, buf, 3);
    } else if (cp <= 0x10FFFF) {
        buf[0] = (char)(0xF0 | (cp >> 18));
        buf[1] = (char)(0x80 | ((cp >> 12) & 0x3F));
        buf[2] = (char)(0x80 | ((cp >> 6) & 0x3F));
        buf[3] = (char)(0x80 | (cp & 0x3F));
        return sw_sb_append_n(sb, buf, 4);
    }
    return SW_ERR_INVALID_ARG;
}

static int parse_hex4(const char *p, unsigned int *out_val) {
    unsigned int val = 0;
    for (int i = 0; i < 4; i++) {
        char c = p[i];
        val <<= 4;
        if (c >= '0' && c <= '9') val |= (unsigned int)(c - '0');
        else if (c >= 'a' && c <= 'f') val |= (unsigned int)(c - 'a' + 10);
        else if (c >= 'A' && c <= 'F') val |= (unsigned int)(c - 'A' + 10);
        else return SW_ERR_INVALID_ARG;
    }
    *out_val = val;
    return SW_OK;
}

static int parse_json_string(const char **cursor, char **out_str) {
    const char *p = skip_ws(*cursor);
    if (*p != '\"') {
        return SW_ERR_INVALID_ARG;
    }
    p++;

    SWStringBuilder sb;
    if (sw_sb_init(&sb, 64) != SW_OK) {
        return SW_ERR_ALLOC_FAILED;
    }

    while (*p != '\0' && *p != '\"') {
        if (*p == '\\') {
            p++;
            if (*p == '\0') {
                sw_sb_destroy(&sb);
                return SW_ERR_INVALID_ARG;
            }
            int rc = SW_OK;
            switch (*p) {
                case '\"': rc = sw_sb_append_n(&sb, "\"", 1); p++; break;
                case '\\': rc = sw_sb_append_n(&sb, "\\", 1); p++; break;
                case '/':  rc = sw_sb_append_n(&sb, "/", 1); p++; break;
                case 'b':  rc = sw_sb_append_n(&sb, "\b", 1); p++; break;
                case 'f':  rc = sw_sb_append_n(&sb, "\f", 1); p++; break;
                case 'n':  rc = sw_sb_append_n(&sb, "\n", 1); p++; break;
                case 'r':  rc = sw_sb_append_n(&sb, "\r", 1); p++; break;
                case 't':  rc = sw_sb_append_n(&sb, "\t", 1); p++; break;
                case 'u': {
                    unsigned int cp = 0;
                    if (parse_hex4(p + 1, &cp) != SW_OK) {
                        sw_sb_destroy(&sb);
                        return SW_ERR_INVALID_ARG;
                    }
                    p += 5;
                    if (cp >= 0xD800 && cp <= 0xDBFF && p[0] == '\\' && p[1] == 'u') {
                        unsigned int low = 0;
                        if (parse_hex4(p + 2, &low) == SW_OK && low >= 0xDC00 && low <= 0xDFFF) {
                            cp = 0x10000 + (((cp - 0xD800) << 10) | (low - 0xDC00));
                            p += 6;
                        }
                    }
                    rc = append_utf8_codepoint(&sb, cp);
                    break;
                }
                default:
                    rc = sw_sb_append_n(&sb, p, 1);
                    p++;
                    break;
            }
            if (rc != SW_OK) {
                sw_sb_destroy(&sb);
                return rc;
            }
        } else {
            if (sw_sb_append_n(&sb, p, 1) != SW_OK) {
                sw_sb_destroy(&sb);
                return SW_ERR_ALLOC_FAILED;
            }
            p++;
        }
    }

    if (*p != '\"') {
        sw_sb_destroy(&sb);
        return SW_ERR_INVALID_ARG;
    }
    p++;
    *cursor = p;
    *out_str = sw_sb_detach(&sb);
    return SW_OK;
}

static int parse_json_raw_compound(const char **cursor, char **out_raw) {
    const char *p = skip_ws(*cursor);
    char open = *p;
    char close = (open == '{') ? '}' : ']';
    const char *start = p;
    int depth = 0;
    int in_string = 0;

    while (*p != '\0') {
        if (*p == '\\' && in_string) {
            p++;
            if (*p != '\0') p++;
            continue;
        }
        if (*p == '\"') {
            in_string = !in_string;
        } else if (!in_string) {
            if (*p == open) depth++;
            else if (*p == close) {
                depth--;
                if (depth == 0) {
                    p++;
                    break;
                }
            }
        }
        p++;
    }

    if (depth != 0) {
        return SW_ERR_INVALID_ARG;
    }
    size_t len = (size_t)(p - start);
    char *copy = (char *)sw_malloc(len + 1);
    if (copy == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    memcpy(copy, start, len);
    copy[len] = '\0';
    *cursor = p;
    *out_raw = copy;
    return SW_OK;
}

static int parse_json_ll(const char **cursor, long long *out_val) {
    const char *p = skip_ws(*cursor);
    char *end = NULL;
    long long val = strtoll(p, &end, 10);
    if (end == p) {
        return SW_ERR_INVALID_ARG;
    }
    *cursor = end;
    *out_val = val;
    return SW_OK;
}

static int skip_json_value(const char **cursor) {
    const char *p = skip_ws(*cursor);
    if (*p == '\"') {
        char *tmp = NULL;
        int rc = parse_json_string(&p, &tmp);
        sw_free(tmp);
        *cursor = p;
        return rc;
    }
    if (*p == '{' || *p == '[') {
        char *tmp = NULL;
        int rc = parse_json_raw_compound(&p, &tmp);
        sw_free(tmp);
        *cursor = p;
        return rc;
    }
    while (*p != '\0' && *p != ',' && *p != '}' && *p != ']' && !isspace((unsigned char)*p)) {
        p++;
    }
    *cursor = p;
    return SW_OK;
}

EditOperation *operation_from_json(const char *json) {
    if (json == NULL) {
        return NULL;
    }
    const char *p = skip_ws(json);
    if (*p != '{') {
        return NULL;
    }
    p++;

    EditOperation *op = operation_create(
        "", OP_NONE, "", "main", 0, 0, "", "", "{}", "{}", 0, 0, 0, 0, 0, ""
    );
    if (op == NULL) {
        return NULL;
    }

    while (*p != '\0') {
        p = skip_ws(p);
        if (*p == '}') {
            p++;
            break;
        }
        if (*p == ',') {
            p++;
            continue;
        }

        char *key = NULL;
        if (parse_json_string(&p, &key) != SW_OK) {
            operation_destroy(op);
            return NULL;
        }
        p = skip_ws(p);
        if (*p != ':') {
            sw_free(key);
            operation_destroy(op);
            return NULL;
        }
        p++;
        p = skip_ws(p);

        int rc = SW_OK;
        if (strcmp(key, "operation_id") == 0) {
            char *val = NULL;
            rc = parse_json_string(&p, &val);
            if (rc == SW_OK) { sw_free(op->operation_id); op->operation_id = val; }
        } else if (strcmp(key, "operation_type") == 0) {
            if (*p == '\"') {
                char *val = NULL;
                rc = parse_json_string(&p, &val);
                if (rc == SW_OK) { op->operation_type = operation_type_from_string(val); sw_free(val); }
            } else {
                long long num = 0;
                rc = parse_json_ll(&p, &num);
                if (rc == SW_OK) op->operation_type = (OperationType)num;
            }
        } else if (strcmp(key, "document_id") == 0) {
            char *val = NULL;
            rc = parse_json_string(&p, &val);
            if (rc == SW_OK) { sw_free(op->document_id); op->document_id = val; }
        } else if (strcmp(key, "branch_id") == 0) {
            char *val = NULL;
            rc = parse_json_string(&p, &val);
            if (rc == SW_OK) { sw_free(op->branch_id); op->branch_id = val; }
        } else if (strcmp(key, "position") == 0) {
            long long num = 0;
            rc = parse_json_ll(&p, &num);
            if (rc == SW_OK) op->position = (int)num;
        } else if (strcmp(key, "length") == 0) {
            long long num = 0;
            rc = parse_json_ll(&p, &num);
            if (rc == SW_OK) op->length = (int)num;
        } else if (strcmp(key, "before_content") == 0) {
            char *val = NULL;
            rc = parse_json_string(&p, &val);
            if (rc == SW_OK) { sw_free(op->before_content); op->before_content = val; }
        } else if (strcmp(key, "after_content") == 0) {
            char *val = NULL;
            rc = parse_json_string(&p, &val);
            if (rc == SW_OK) { sw_free(op->after_content); op->after_content = val; }
        } else if (strcmp(key, "before_attributes") == 0) {
            char *val = NULL;
            rc = (*p == '{' || *p == '[') ? parse_json_raw_compound(&p, &val) : parse_json_string(&p, &val);
            if (rc == SW_OK) { sw_free(op->before_attributes); op->before_attributes = val; }
        } else if (strcmp(key, "after_attributes") == 0) {
            char *val = NULL;
            rc = (*p == '{' || *p == '[') ? parse_json_raw_compound(&p, &val) : parse_json_string(&p, &val);
            if (rc == SW_OK) { sw_free(op->after_attributes); op->after_attributes = val; }
        } else if (strcmp(key, "selection_before_start") == 0) {
            long long num = 0;
            rc = parse_json_ll(&p, &num);
            if (rc == SW_OK) op->selection_before_start = (int)num;
        } else if (strcmp(key, "selection_before_end") == 0) {
            long long num = 0;
            rc = parse_json_ll(&p, &num);
            if (rc == SW_OK) op->selection_before_end = (int)num;
        } else if (strcmp(key, "selection_after_start") == 0) {
            long long num = 0;
            rc = parse_json_ll(&p, &num);
            if (rc == SW_OK) op->selection_after_start = (int)num;
        } else if (strcmp(key, "selection_after_end") == 0) {
            long long num = 0;
            rc = parse_json_ll(&p, &num);
            if (rc == SW_OK) op->selection_after_end = (int)num;
        } else if (strcmp(key, "timestamp") == 0) {
            long long num = 0;
            rc = parse_json_ll(&p, &num);
            if (rc == SW_OK) op->timestamp = num;
        } else if (strcmp(key, "group_id") == 0) {
            char *val = NULL;
            rc = parse_json_string(&p, &val);
            if (rc == SW_OK) { sw_free(op->group_id); op->group_id = val; }
        } else {
            rc = skip_json_value(&p);
        }

        sw_free(key);
        if (rc != SW_OK) {
            operation_destroy(op);
            return NULL;
        }
    }

    return op;
}

int operation_append_json(SWStringBuilder *sb, const EditOperation *op) {
    if (sb == NULL || op == NULL) {
        return SW_ERR_NULL_PTR;
    }
    int rc = SW_OK;
    rc |= sw_sb_append(sb, "{");
    rc |= sw_sb_append(sb, "\"operation_id\":");
    rc |= sw_sb_append_json_str(sb, op->operation_id);
    rc |= sw_sb_append(sb, ",\"operation_type\":");
    rc |= sw_sb_append_json_str(sb, operation_type_to_string(op->operation_type));
    rc |= sw_sb_append(sb, ",\"document_id\":");
    rc |= sw_sb_append_json_str(sb, op->document_id);
    rc |= sw_sb_append(sb, ",\"branch_id\":");
    rc |= sw_sb_append_json_str(sb, op->branch_id);
    rc |= sw_sb_appendf(sb, ",\"position\":%d,\"length\":%d", op->position, op->length);
    rc |= sw_sb_append(sb, ",\"before_content\":");
    rc |= sw_sb_append_json_str(sb, op->before_content);
    rc |= sw_sb_append(sb, ",\"after_content\":");
    rc |= sw_sb_append_json_str(sb, op->after_content);
    rc |= sw_sb_append(sb, ",\"before_attributes\":");
    rc |= sw_sb_append_json_str(sb, op->before_attributes);
    rc |= sw_sb_append(sb, ",\"after_attributes\":");
    rc |= sw_sb_append_json_str(sb, op->after_attributes);
    rc |= sw_sb_appendf(
        sb,
        ",\"selection_before_start\":%d,\"selection_before_end\":%d",
        op->selection_before_start,
        op->selection_before_end
    );
    rc |= sw_sb_appendf(
        sb,
        ",\"selection_after_start\":%d,\"selection_after_end\":%d",
        op->selection_after_start,
        op->selection_after_end
    );
    rc |= sw_sb_appendf(sb, ",\"timestamp\":%lld", op->timestamp);
    rc |= sw_sb_append(sb, ",\"group_id\":");
    rc |= sw_sb_append_json_str(sb, op->group_id);
    rc |= sw_sb_append(sb, "}");
    return rc;
}

char *operation_to_json(const EditOperation *op) {
    if (op == NULL) {
        return NULL;
    }
    SWStringBuilder sb;
    if (sw_sb_init(&sb, 256) != SW_OK) {
        return NULL;
    }
    if (operation_append_json(&sb, op) != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}

/* ---------------- DocumentState Implementation ---------------- */

static void doc_clear_spans(DocumentState *doc) {
    if (doc == NULL) return;
    for (size_t i = 0; i < doc->span_count; i++) {
        sw_free(doc->spans[i].attributes);
        doc->spans[i].attributes = NULL;
    }
    doc->span_count = 0;
}

int doc_init(DocumentState *doc, const char *document_id, const char *branch_id, const char *initial_text) {
    if (doc == NULL) {
        return SW_ERR_NULL_PTR;
    }
    memset(doc, 0, sizeof(DocumentState));

    const char *text = initial_text ? initial_text : "";
    size_t len = strlen(text);
    size_t cap = len + 64;

    doc->document_id = sw_strdup(document_id ? document_id : "doc-default");
    doc->branch_id = sw_strdup(branch_id ? branch_id : "main");
    doc->text = (char *)sw_malloc(cap);

    if (!doc->document_id || !doc->branch_id || !doc->text) {
        doc_destroy(doc);
        return SW_ERR_ALLOC_FAILED;
    }

    memcpy(doc->text, text, len + 1);
    doc->text_len = len;
    doc->text_capacity = cap;
    doc->cursor_start = 0;
    doc->cursor_end = 0;
    doc->version = 0;
    return SW_OK;
}

void doc_destroy(DocumentState *doc) {
    if (doc == NULL) {
        return;
    }
    doc_clear_spans(doc);
    sw_free(doc->spans);
    doc->spans = NULL;
    doc->span_capacity = 0;

    sw_free(doc->document_id);
    sw_free(doc->branch_id);
    sw_free(doc->text);
    doc->document_id = NULL;
    doc->branch_id = NULL;
    doc->text = NULL;
    doc->text_len = 0;
    doc->text_capacity = 0;
}

int doc_reset(DocumentState *doc, const char *document_id, const char *branch_id, const char *initial_text) {
    if (doc == NULL) {
        return SW_ERR_NULL_PTR;
    }
    DocumentState fresh;
    int rc = doc_init(&fresh, document_id, branch_id, initial_text);
    if (rc != SW_OK) {
        return rc;
    }
    doc_destroy(doc);
    *doc = fresh;
    return SW_OK;
}

static int doc_ensure_text_capacity(DocumentState *doc, size_t needed_len) {
    size_t required = needed_len + 1;
    if (required <= doc->text_capacity) {
        return SW_OK;
    }
    size_t new_cap = doc->text_capacity == 0 ? 64 : doc->text_capacity;
    while (new_cap < required) {
        new_cap *= 2;
    }
    char *new_text = (char *)sw_realloc(doc->text, new_cap);
    if (new_text == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    doc->text = new_text;
    doc->text_capacity = new_cap;
    return SW_OK;
}

static int doc_splice_bytes(
    DocumentState *doc,
    size_t byte_pos,
    size_t remove_bytes,
    const char *insert_str,
    size_t insert_bytes
) {
    if (byte_pos + remove_bytes > doc->text_len) {
        return SW_ERR_INVALID_RANGE;
    }
    size_t new_len = doc->text_len - remove_bytes + insert_bytes;
    int rc = doc_ensure_text_capacity(doc, new_len);
    if (rc != SW_OK) {
        return rc;
    }
    size_t tail_bytes = doc->text_len - (byte_pos + remove_bytes);
    if (remove_bytes != insert_bytes && tail_bytes > 0) {
        memmove(
            doc->text + byte_pos + insert_bytes,
            doc->text + byte_pos + remove_bytes,
            tail_bytes
        );
    }
    if (insert_bytes > 0 && insert_str != NULL) {
        memcpy(doc->text + byte_pos, insert_str, insert_bytes);
    }
    doc->text_len = new_len;
    doc->text[new_len] = '\0';
    return SW_OK;
}

static int doc_upsert_span(DocumentState *doc, int start, int end, const char *attributes) {
    const char *attrs = attributes ? attributes : "{}";
    for (size_t i = 0; i < doc->span_count; i++) {
        if (doc->spans[i].start == start && doc->spans[i].end == end) {
            if (strcmp(attrs, "{}") == 0) {
                sw_free(doc->spans[i].attributes);
                if (i + 1 < doc->span_count) {
                    memmove(
                        &doc->spans[i],
                        &doc->spans[i + 1],
                        (doc->span_count - i - 1) * sizeof(FormatSpan)
                    );
                }
                doc->span_count--;
                return SW_OK;
            }
            char *copy = sw_strdup(attrs);
            if (copy == NULL) {
                return SW_ERR_ALLOC_FAILED;
            }
            sw_free(doc->spans[i].attributes);
            doc->spans[i].attributes = copy;
            return SW_OK;
        }
    }
    if (strcmp(attrs, "{}") == 0) {
        return SW_OK;
    }
    if (doc->span_count == doc->span_capacity) {
        size_t new_cap = doc->span_capacity == 0 ? 8 : doc->span_capacity * 2;
        FormatSpan *new_spans = (FormatSpan *)sw_realloc(doc->spans, new_cap * sizeof(FormatSpan));
        if (new_spans == NULL) {
            return SW_ERR_ALLOC_FAILED;
        }
        doc->spans = new_spans;
        doc->span_capacity = new_cap;
    }
    char *copy = sw_strdup(attrs);
    if (copy == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    doc->spans[doc->span_count].start = start;
    doc->spans[doc->span_count].end = end;
    doc->spans[doc->span_count].attributes = copy;
    doc->span_count++;
    return SW_OK;
}

int doc_can_apply(const DocumentState *doc, const EditOperation *op) {
    if (doc == NULL || op == NULL || doc->text == NULL) {
        return SW_ERR_NULL_PTR;
    }
    int rc = operation_validate(op);
    if (rc != SW_OK) {
        return rc;
    }

    size_t byte_pos = 0;
    rc = utf16_offset_to_byte_offset(doc->text, doc->text_len, op->position, &byte_pos);
    if (rc != SW_OK) {
        return SW_ERR_INVALID_POS;
    }

    size_t before_bytes = strlen(op->before_content);
    switch (op->operation_type) {
        case OP_INSERT:
        case OP_PASTE:
            if (before_bytes > 0) {
                if (byte_pos + before_bytes > doc->text_len) {
                    return SW_ERR_INVALID_RANGE;
                }
                if (memcmp(doc->text + byte_pos, op->before_content, before_bytes) != 0) {
                    return SW_ERR_INVALID_RANGE;
                }
            }
            return SW_OK;

        case OP_DELETE:
        case OP_REPLACE:
            if (byte_pos + before_bytes > doc->text_len) {
                return SW_ERR_INVALID_RANGE;
            }
            if (memcmp(doc->text + byte_pos, op->before_content, before_bytes) != 0) {
                return SW_ERR_INVALID_RANGE;
            }
            return SW_OK;

        case OP_FORMAT: {
            int doc_u16_len = utf16_len_of_utf8_str(doc->text, doc->text_len);
            if (op->position + op->length > doc_u16_len) {
                return SW_ERR_INVALID_RANGE;
            }
            return SW_OK;
        }

        default:
            return SW_ERR_INVALID_OP;
    }
}

int doc_can_apply_inverse(const DocumentState *doc, const EditOperation *op) {
    if (doc == NULL || op == NULL || doc->text == NULL) {
        return SW_ERR_NULL_PTR;
    }
    int rc = operation_validate(op);
    if (rc != SW_OK) {
        return rc;
    }

    size_t byte_pos = 0;
    rc = utf16_offset_to_byte_offset(doc->text, doc->text_len, op->position, &byte_pos);
    if (rc != SW_OK) {
        return SW_ERR_INVALID_POS;
    }

    size_t after_bytes = strlen(op->after_content);
    switch (op->operation_type) {
        case OP_INSERT:
        case OP_PASTE:
        case OP_REPLACE:
            if (byte_pos + after_bytes > doc->text_len) {
                return SW_ERR_INVALID_RANGE;
            }
            if (after_bytes > 0 && memcmp(doc->text + byte_pos, op->after_content, after_bytes) != 0) {
                return SW_ERR_INVALID_RANGE;
            }
            return SW_OK;

        case OP_DELETE:
            return SW_OK;

        case OP_FORMAT: {
            int doc_u16_len = utf16_len_of_utf8_str(doc->text, doc->text_len);
            if (op->position + op->length > doc_u16_len) {
                return SW_ERR_INVALID_RANGE;
            }
            return SW_OK;
        }

        default:
            return SW_ERR_INVALID_OP;
    }
}

int doc_apply(DocumentState *doc, const EditOperation *op) {
    int rc = doc_can_apply(doc, op);
    if (rc != SW_OK) {
        return rc;
    }

    size_t byte_pos = 0;
    rc = utf16_offset_to_byte_offset(doc->text, doc->text_len, op->position, &byte_pos);
    if (rc != SW_OK) {
        return rc;
    }

    size_t before_bytes = strlen(op->before_content);
    size_t after_bytes = strlen(op->after_content);

    switch (op->operation_type) {
        case OP_INSERT:
        case OP_PASTE:
        case OP_REPLACE:
            rc = doc_splice_bytes(doc, byte_pos, before_bytes, op->after_content, after_bytes);
            if (rc != SW_OK) return rc;
            if (strcmp(op->after_attributes, "{}") != 0) {
                int end_pos = op->position + utf16_len_of_utf8_str(op->after_content, after_bytes);
                rc = doc_upsert_span(doc, op->position, end_pos, op->after_attributes);
                if (rc != SW_OK) return rc;
            }
            break;

        case OP_DELETE:
            rc = doc_splice_bytes(doc, byte_pos, before_bytes, "", 0);
            if (rc != SW_OK) return rc;
            break;

        case OP_FORMAT:
            rc = doc_upsert_span(doc, op->position, op->position + op->length, op->after_attributes);
            if (rc != SW_OK) return rc;
            break;

        default:
            return SW_ERR_INVALID_OP;
    }

    doc->cursor_start = op->selection_after_start;
    doc->cursor_end = op->selection_after_end;
    doc->version += 1;
    return SW_OK;
}

int doc_apply_inverse(DocumentState *doc, const EditOperation *op) {
    int rc = doc_can_apply_inverse(doc, op);
    if (rc != SW_OK) {
        return rc;
    }

    size_t byte_pos = 0;
    rc = utf16_offset_to_byte_offset(doc->text, doc->text_len, op->position, &byte_pos);
    if (rc != SW_OK) {
        return rc;
    }

    size_t before_bytes = strlen(op->before_content);
    size_t after_bytes = strlen(op->after_content);

    switch (op->operation_type) {
        case OP_INSERT:
        case OP_PASTE:
        case OP_REPLACE: {
            if (strcmp(op->after_attributes, "{}") != 0) {
                int end_pos = op->position + utf16_len_of_utf8_str(op->after_content, after_bytes);
                rc = doc_upsert_span(doc, op->position, end_pos, op->before_attributes);
                if (rc != SW_OK) return rc;
            }
            rc = doc_splice_bytes(doc, byte_pos, after_bytes, op->before_content, before_bytes);
            if (rc != SW_OK) return rc;
            break;
        }

        case OP_DELETE:
            rc = doc_splice_bytes(doc, byte_pos, 0, op->before_content, before_bytes);
            if (rc != SW_OK) return rc;
            break;

        case OP_FORMAT:
            rc = doc_upsert_span(doc, op->position, op->position + op->length, op->before_attributes);
            if (rc != SW_OK) return rc;
            break;

        default:
            return SW_ERR_INVALID_OP;
    }

    doc->cursor_start = op->selection_before_start;
    doc->cursor_end = op->selection_before_end;
    doc->version += 1;
    return SW_OK;
}

int doc_append_state_json(SWStringBuilder *sb, const DocumentState *doc) {
    if (sb == NULL || doc == NULL) {
        return SW_ERR_NULL_PTR;
    }
    int rc = SW_OK;
    rc |= sw_sb_append(sb, "{");
    rc |= sw_sb_append(sb, "\"document_id\":");
    rc |= sw_sb_append_json_str(sb, doc->document_id);
    rc |= sw_sb_append(sb, ",\"branch_id\":");
    rc |= sw_sb_append_json_str(sb, doc->branch_id);
    rc |= sw_sb_append(sb, ",\"text\":");
    rc |= sw_sb_append_json_str(sb, doc->text);
    rc |= sw_sb_appendf(
        sb,
        ",\"byte_length\":%zu,\"utf16_length\":%d,\"cursor_start\":%d,\"cursor_end\":%d,\"version\":%lld",
        doc->text_len,
        utf16_len_of_utf8_str(doc->text, doc->text_len),
        doc->cursor_start,
        doc->cursor_end,
        doc->version
    );
    rc |= sw_sb_append(sb, ",\"format_spans\":[");
    for (size_t i = 0; i < doc->span_count; i++) {
        if (i > 0) rc |= sw_sb_append(sb, ",");
        rc |= sw_sb_appendf(sb, "{\"start\":%d,\"end\":%d,\"attributes\":", doc->spans[i].start, doc->spans[i].end);
        rc |= sw_sb_append_json_str(sb, doc->spans[i].attributes);
        rc |= sw_sb_append(sb, "}");
    }
    rc |= sw_sb_append(sb, "]}");
    return rc;
}

char *doc_get_attributes_at(const DocumentState *doc, int position, int length) {
    if (doc == NULL) {
        return NULL;
    }
    int end = position + length;
    for (size_t i = doc->span_count; i > 0; i--) {
        const FormatSpan *sp = &doc->spans[i - 1];
        if (sp->start == position && sp->end == end) {
            return sw_strdup(sp->attributes);
        }
    }
    return sw_strdup("{}");
}
