#include "history.h"
#include "undo.h"
#include "redo.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static const char *history_action_to_string(HistoryActionKind kind) {
    switch (kind) {
        case HIST_ACTION_EDIT: return "EDIT";
        case HIST_ACTION_UNDO: return "UNDO";
        case HIST_ACTION_REDO: return "REDO";
        case HIST_ACTION_CHECKPOINT: return "CHECKPOINT";
        case HIST_ACTION_BRANCH: return "BRANCH";
        default: return "UNKNOWN";
    }
}

int history_init(HistoryLog *log, size_t initial_capacity, size_t max_entries) {
    if (log == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (initial_capacity == 0) {
        initial_capacity = 32;
    }
    log->entries = (HistoryEntry *)sw_calloc(initial_capacity, sizeof(HistoryEntry));
    if (log->entries == NULL) {
        log->count = 0;
        log->capacity = 0;
        log->max_entries = max_entries;
        log->next_seq = 1;
        return SW_ERR_ALLOC_FAILED;
    }
    log->count = 0;
    log->capacity = initial_capacity;
    log->max_entries = max_entries;
    log->next_seq = 1;
    return SW_OK;
}

int history_clear(HistoryLog *log) {
    if (log == NULL) {
        return SW_ERR_NULL_PTR;
    }
    for (size_t i = 0; i < log->count; i++) {
        operation_destroy(log->entries[i].operation);
        log->entries[i].operation = NULL;
        sw_free(log->entries[i].summary);
        log->entries[i].summary = NULL;
    }
    log->count = 0;
    return SW_OK;
}

void history_destroy(HistoryLog *log) {
    if (log == NULL) {
        return;
    }
    history_clear(log);
    sw_free(log->entries);
    log->entries = NULL;
    log->capacity = 0;
    log->max_entries = 0;
    log->next_seq = 1;
}

int history_append(
    HistoryLog *log,
    HistoryActionKind action_kind,
    const EditOperation *op,
    const char *summary
) {
    if (log == NULL) {
        return SW_ERR_NULL_PTR;
    }
    if (log->max_entries > 0 && log->count >= log->max_entries) {
        operation_destroy(log->entries[0].operation);
        sw_free(log->entries[0].summary);
        if (log->count > 1) {
            memmove(&log->entries[0], &log->entries[1], (log->count - 1) * sizeof(HistoryEntry));
        }
        log->count -= 1;
    }
    if (log->count == log->capacity) {
        size_t new_cap = log->capacity == 0 ? 32 : log->capacity * 2;
        HistoryEntry *new_entries = (HistoryEntry *)sw_realloc(
            log->entries,
            new_cap * sizeof(HistoryEntry)
        );
        if (new_entries == NULL) {
            return SW_ERR_ALLOC_FAILED;
        }
        log->entries = new_entries;
        log->capacity = new_cap;
    }

    EditOperation *cloned = op ? operation_clone(op) : NULL;
    if (op != NULL && cloned == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    char *summary_copy = sw_strdup(summary ? summary : history_action_to_string(action_kind));
    if (summary_copy == NULL) {
        operation_destroy(cloned);
        return SW_ERR_ALLOC_FAILED;
    }

    HistoryEntry *entry = &log->entries[log->count];
    entry->sequence_number = log->next_seq++;
    entry->action_kind = action_kind;
    entry->operation = cloned;
    entry->recorded_at = op ? op->timestamp : 0;
    entry->summary = summary_copy;
    log->count += 1;
    return SW_OK;
}

size_t history_count(const HistoryLog *log) {
    return log ? log->count : 0;
}

const HistoryEntry *history_get_at(const HistoryLog *log, size_t index) {
    if (log == NULL || index >= log->count) {
        return NULL;
    }
    return &log->entries[index];
}

char *history_to_json(const HistoryLog *log) {
    if (log == NULL) {
        return NULL;
    }
    SWStringBuilder sb;
    if (sw_sb_init(&sb, 512) != SW_OK) {
        return NULL;
    }
    int rc = sw_sb_appendf(&sb, "{\"count\":%zu,\"entries\":[", log->count);
    for (size_t i = 0; i < log->count; i++) {
        const HistoryEntry *e = &log->entries[i];
        if (i > 0) rc |= sw_sb_append(&sb, ",");
        rc |= sw_sb_appendf(
            &sb,
            "{\"sequence_number\":%zu,\"action_kind\":",
            e->sequence_number
        );
        rc |= sw_sb_append_json_str(&sb, history_action_to_string(e->action_kind));
        rc |= sw_sb_appendf(&sb, ",\"recorded_at\":%lld,\"summary\":", e->recorded_at);
        rc |= sw_sb_append_json_str(&sb, e->summary);
        rc |= sw_sb_append(&sb, ",\"operation\":");
        if (e->operation != NULL) {
            rc |= operation_append_json(&sb, e->operation);
        } else {
            rc |= sw_sb_append(&sb, "null");
        }
        rc |= sw_sb_append(&sb, "}");
    }
    rc |= sw_sb_append(&sb, "]}");
    if (rc != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}

char *history_replay_project_json(
    const HistoryLog *log,
    const char *initial_text,
    int target_index
) {
    if (log == NULL) {
        return NULL;
    }

    DocumentState temp_doc;
    Stack temp_undo;
    Stack temp_redo;

    if (doc_init(&temp_doc, "replay-doc", "replay", initial_text ? initial_text : "") != SW_OK) {
        return NULL;
    }
    if (stack_init(&temp_undo, 16, SW_DEFAULT_MAX_STACK_CAPACITY) != SW_OK) {
        doc_destroy(&temp_doc);
        return NULL;
    }
    if (stack_init(&temp_redo, 16, SW_DEFAULT_MAX_STACK_CAPACITY) != SW_OK) {
        stack_destroy(&temp_undo);
        doc_destroy(&temp_doc);
        return NULL;
    }

    int clamped_target = target_index;
    if (clamped_target >= (int)log->count) {
        clamped_target = (int)log->count - 1;
    }
    if (clamped_target < -1) {
        clamped_target = -1;
    }

    const HistoryEntry *active_entry = NULL;
    for (int i = 0; i <= clamped_target; i++) {
        const HistoryEntry *entry = &log->entries[i];
        active_entry = entry;
        if (entry->action_kind == HIST_ACTION_EDIT && entry->operation != NULL) {
            EditOperation *clone = operation_clone(entry->operation);
            if (clone != NULL) {
                if (undo_record_edit(&temp_doc, &temp_undo, &temp_redo, clone, 0, NULL) != SW_OK) {
                    operation_destroy(clone);
                }
            }
        } else if (entry->action_kind == HIST_ACTION_UNDO) {
            undo_execute(&temp_doc, &temp_undo, &temp_redo, NULL);
        } else if (entry->action_kind == HIST_ACTION_REDO) {
            redo_execute(&temp_doc, &temp_undo, &temp_redo, NULL);
        }
    }

    char *undo_json = stack_to_json(&temp_undo, "undo_stack");
    char *redo_json = stack_to_json(&temp_redo, "redo_stack");

    SWStringBuilder sb;
    char *result = NULL;
    if (undo_json != NULL && redo_json != NULL && sw_sb_init(&sb, 1024) == SW_OK) {
        int rc = SW_OK;
        rc |= sw_sb_appendf(
            &sb,
            "{\"target_index\":%d,\"total_count\":%zu,\"document\":",
            clamped_target,
            log->count
        );
        rc |= doc_append_state_json(&sb, &temp_doc);
        rc |= sw_sb_append(&sb, ",\"undo_stack\":");
        rc |= sw_sb_append(&sb, undo_json);
        rc |= sw_sb_append(&sb, ",\"redo_stack\":");
        rc |= sw_sb_append(&sb, redo_json);
        rc |= sw_sb_append(&sb, ",\"active_operation\":");
        if (active_entry != NULL && active_entry->operation != NULL) {
            rc |= operation_append_json(&sb, active_entry->operation);
        } else {
            rc |= sw_sb_append(&sb, "null");
        }
        rc |= sw_sb_append(&sb, "}");
        if (rc == SW_OK) {
            result = sw_sb_detach(&sb);
        } else {
            sw_sb_destroy(&sb);
        }
    }

    sw_free(undo_json);
    sw_free(redo_json);
    stack_destroy(&temp_redo);
    stack_destroy(&temp_undo);
    doc_destroy(&temp_doc);
    return result;
}
