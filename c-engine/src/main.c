#include "smartwrite_engine.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define SW_KEEP EMSCRIPTEN_KEEPALIVE
#else
#define SW_KEEP
#endif

typedef struct {
    int initialized;
    DocumentState doc;
    Stack undo_stack;
    Stack redo_stack;
    Stack lab_stack;
    HistoryLog history;
    BranchManager branches;
    CheckpointManager checkpoints;
    RecoveryManager recovery;

    int grouping_interval_ms;
    int last_error_code;
    char last_error_msg[256];

    char last_transition_action[32];
    EditOperation *last_transition_op;
    size_t total_ops_recorded;
    size_t total_undos;
    size_t total_redos;
    size_t lab_next_id;
} SmartWriteEngine;

static SmartWriteEngine g_engine = {0};

static void set_error(int code, const char *detail) {
    g_engine.last_error_code = code;
    if (detail != NULL && detail[0] != '\0') {
        snprintf(g_engine.last_error_msg, sizeof(g_engine.last_error_msg), "%s", detail);
    } else {
        snprintf(g_engine.last_error_msg, sizeof(g_engine.last_error_msg), "%s", sw_status_message(code));
    }
}

static void record_last_transition(const char *action, const EditOperation *op) {
    snprintf(
        g_engine.last_transition_action,
        sizeof(g_engine.last_transition_action),
        "%s",
        action ? action : "NONE"
    );
    operation_destroy(g_engine.last_transition_op);
    g_engine.last_transition_op = op ? operation_clone(op) : NULL;
}

SW_KEEP
void engine_free_string(char *ptr) {
    sw_free(ptr);
}

SW_KEEP
int engine_initialize(void) {
    if (g_engine.initialized) {
        engine_destroy();
    }
    memset(&g_engine, 0, sizeof(g_engine));

    if (doc_init(&g_engine.doc, "doc-default", "main", "") != SW_OK ||
        stack_init(&g_engine.undo_stack, SW_DEFAULT_STACK_CAPACITY, SW_DEFAULT_MAX_STACK_CAPACITY) != SW_OK ||
        stack_init(&g_engine.redo_stack, SW_DEFAULT_STACK_CAPACITY, SW_DEFAULT_MAX_STACK_CAPACITY) != SW_OK ||
        stack_init(&g_engine.lab_stack, 8, 12) != SW_OK ||
        history_init(&g_engine.history, 32, 4096) != SW_OK ||
        branch_manager_init(&g_engine.branches, "doc-default", "") != SW_OK ||
        checkpoint_manager_init(&g_engine.checkpoints) != SW_OK ||
        recovery_manager_init(&g_engine.recovery) != SW_OK) {
        engine_destroy();
        set_error(SW_ERR_ALLOC_FAILED, "Failed to allocate SmartWrite C engine structures");
        return SW_ERR_ALLOC_FAILED;
    }

    g_engine.initialized = 1;
    g_engine.grouping_interval_ms = 0;
    g_engine.lab_next_id = 1;
    snprintf(g_engine.last_transition_action, sizeof(g_engine.last_transition_action), "INIT");
    set_error(SW_OK, "Engine initialized");
    return SW_OK;
}

SW_KEEP
void engine_destroy(void) {
    operation_destroy(g_engine.last_transition_op);
    g_engine.last_transition_op = NULL;

    recovery_manager_destroy(&g_engine.recovery);
    checkpoint_manager_destroy(&g_engine.checkpoints);
    branch_manager_destroy(&g_engine.branches);
    history_destroy(&g_engine.history);
    stack_destroy(&g_engine.lab_stack);
    stack_destroy(&g_engine.redo_stack);
    stack_destroy(&g_engine.undo_stack);
    doc_destroy(&g_engine.doc);

    g_engine.initialized = 0;
    g_engine.total_ops_recorded = 0;
    g_engine.total_undos = 0;
    g_engine.total_redos = 0;
}

SW_KEEP
int engine_reset_document(const char *document_id, const char *branch_id, const char *initial_text) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return SW_ERR_NOT_INITIALIZED;
    }
    int rc = doc_reset(&g_engine.doc, document_id, branch_id, initial_text);
    if (rc != SW_OK) {
        set_error(rc, "Failed to reset document state");
        return rc;
    }
    stack_clear(&g_engine.undo_stack);
    stack_clear(&g_engine.redo_stack);
    history_clear(&g_engine.history);
    record_last_transition("RESET", NULL);
    set_error(SW_OK, "Document reset");
    return SW_OK;
}

SW_KEEP
int engine_set_stack_max_capacity(int max_capacity) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return SW_ERR_NOT_INITIALIZED;
    }
    if (max_capacity < 0) {
        set_error(SW_ERR_INVALID_ARG, "Stack capacity cannot be negative");
        return SW_ERR_INVALID_ARG;
    }
    int rc = stack_set_max_capacity(&g_engine.undo_stack, (size_t)max_capacity);
    if (rc != SW_OK) {
        set_error(rc, "Undo stack exceeds requested max capacity");
        return rc;
    }
    rc = stack_set_max_capacity(&g_engine.redo_stack, (size_t)max_capacity);
    if (rc != SW_OK) {
        set_error(rc, "Redo stack exceeds requested max capacity");
        return rc;
    }
    set_error(SW_OK, "Stack capacity updated");
    return SW_OK;
}

SW_KEEP
int engine_set_grouping_interval(int interval_ms) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return SW_ERR_NOT_INITIALIZED;
    }
    if (interval_ms < 0) {
        set_error(SW_ERR_INVALID_ARG, "Grouping interval cannot be negative");
        return SW_ERR_INVALID_ARG;
    }
    g_engine.grouping_interval_ms = interval_ms;
    set_error(SW_OK, "Grouping interval updated");
    return SW_OK;
}

SW_KEEP
int engine_record_operation(const char *operation_json) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return SW_ERR_NOT_INITIALIZED;
    }
    if (operation_json == NULL) {
        set_error(SW_ERR_NULL_PTR, "Null operation JSON");
        return SW_ERR_NULL_PTR;
    }

    EditOperation *op = operation_from_json(operation_json);
    if (op == NULL) {
        set_error(SW_ERR_INVALID_ARG, "Failed to parse operation JSON");
        return SW_ERR_INVALID_ARG;
    }

    EditOperation *history_copy = operation_clone(op);
    if (history_copy == NULL) {
        operation_destroy(op);
        set_error(SW_ERR_ALLOC_FAILED, NULL);
        return SW_ERR_ALLOC_FAILED;
    }

    int coalesced = 0;
    int rc = undo_record_edit(
        &g_engine.doc,
        &g_engine.undo_stack,
        &g_engine.redo_stack,
        op,
        g_engine.grouping_interval_ms,
        &coalesced
    );
    if (rc != SW_OK) {
        operation_destroy(history_copy);
        operation_destroy(op);
        set_error(rc, NULL);
        return rc;
    }

    history_append(&g_engine.history, HIST_ACTION_EDIT, history_copy, operation_type_to_string(history_copy->operation_type));
    record_last_transition("EDIT", history_copy);
    operation_destroy(history_copy);

    g_engine.total_ops_recorded += 1;
    set_error(SW_OK, coalesced ? "Edit coalesced onto Undo Stack" : "Edit pushed onto Undo Stack");
    return SW_OK;
}

SW_KEEP
int engine_undo(void) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return SW_ERR_NOT_INITIALIZED;
    }
    const EditOperation *undone_op = NULL;
    int rc = undo_execute(&g_engine.doc, &g_engine.undo_stack, &g_engine.redo_stack, &undone_op);
    if (rc != SW_OK) {
        set_error(rc, NULL);
        return rc;
    }

    history_append(&g_engine.history, HIST_ACTION_UNDO, undone_op, "UNDO");
    record_last_transition("UNDO", undone_op);
    g_engine.total_undos += 1;
    set_error(SW_OK, "Undo applied; operation moved to Redo Stack");
    return SW_OK;
}

SW_KEEP
int engine_redo(void) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return SW_ERR_NOT_INITIALIZED;
    }
    const EditOperation *redone_op = NULL;
    int rc = redo_execute(&g_engine.doc, &g_engine.undo_stack, &g_engine.redo_stack, &redone_op);
    if (rc != SW_OK) {
        set_error(rc, NULL);
        return rc;
    }

    history_append(&g_engine.history, HIST_ACTION_REDO, redone_op, "REDO");
    record_last_transition("REDO", redone_op);
    g_engine.total_redos += 1;
    set_error(SW_OK, "Redo applied; operation moved to Undo Stack");
    return SW_OK;
}

SW_KEEP
int engine_can_undo(void) {
    if (!g_engine.initialized) return 0;
    return stack_is_empty(&g_engine.undo_stack) ? 0 : 1;
}

SW_KEEP
int engine_can_redo(void) {
    if (!g_engine.initialized) return 0;
    return stack_is_empty(&g_engine.redo_stack) ? 0 : 1;
}

SW_KEEP
int engine_get_undo_size(void) {
    if (!g_engine.initialized) return 0;
    return (int)stack_size(&g_engine.undo_stack);
}

SW_KEEP
int engine_get_redo_size(void) {
    if (!g_engine.initialized) return 0;
    return (int)stack_size(&g_engine.redo_stack);
}

SW_KEEP
int engine_get_undo_capacity(void) {
    if (!g_engine.initialized) return 0;
    return (int)stack_capacity(&g_engine.undo_stack);
}

SW_KEEP
int engine_get_redo_capacity(void) {
    if (!g_engine.initialized) return 0;
    return (int)stack_capacity(&g_engine.redo_stack);
}

SW_KEEP
int engine_is_undo_full(void) {
    if (!g_engine.initialized) return 0;
    return stack_is_full(&g_engine.undo_stack);
}

SW_KEEP
int engine_is_redo_full(void) {
    if (!g_engine.initialized) return 0;
    return stack_is_full(&g_engine.redo_stack);
}

SW_KEEP
int engine_clear_history(void) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return SW_ERR_NOT_INITIALIZED;
    }
    stack_clear(&g_engine.undo_stack);
    stack_clear(&g_engine.redo_stack);
    history_clear(&g_engine.history);
    record_last_transition("CLEAR", NULL);
    set_error(SW_OK, "Stacks and history cleared");
    return SW_OK;
}

SW_KEEP
int engine_get_last_error_code(void) {
    return g_engine.last_error_code;
}

SW_KEEP
char *engine_get_last_error_message(void) {
    return sw_strdup(g_engine.last_error_msg);
}

SW_KEEP
char *engine_get_document_text(void) {
    if (!g_engine.initialized || g_engine.doc.text == NULL) {
        return sw_strdup("");
    }
    return sw_strdup(g_engine.doc.text);
}

SW_KEEP
char *engine_get_document_state_json(void) {
    if (!g_engine.initialized) return NULL;
    SWStringBuilder sb;
    if (sw_sb_init(&sb, 512) != SW_OK) return NULL;
    if (doc_append_state_json(&sb, &g_engine.doc) != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}

SW_KEEP
char *engine_get_undo_stack_json(void) {
    if (!g_engine.initialized) return NULL;
    return stack_to_json(&g_engine.undo_stack, "undo_stack");
}

SW_KEEP
char *engine_get_redo_stack_json(void) {
    if (!g_engine.initialized) return NULL;
    return stack_to_json(&g_engine.redo_stack, "redo_stack");
}

SW_KEEP
char *engine_get_last_transition_json(void) {
    if (!g_engine.initialized) return NULL;
    SWStringBuilder sb;
    if (sw_sb_init(&sb, 512) != SW_OK) return NULL;

    int rc = SW_OK;
    rc |= sw_sb_append(&sb, "{\"action\":");
    rc |= sw_sb_append_json_str(&sb, g_engine.last_transition_action);
    rc |= sw_sb_append(&sb, ",\"document\":");
    rc |= doc_append_state_json(&sb, &g_engine.doc);
    rc |= sw_sb_append(&sb, ",\"operation\":");
    if (g_engine.last_transition_op != NULL) {
        rc |= operation_append_json(&sb, g_engine.last_transition_op);
    } else {
        rc |= sw_sb_append(&sb, "null");
    }
    rc |= sw_sb_append(&sb, "}");
    if (rc != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}

SW_KEEP
char *engine_get_stats_json(void) {
    if (!g_engine.initialized) return NULL;
    SWStringBuilder sb;
    if (sw_sb_init(&sb, 256) != SW_OK) return NULL;
    int rc = sw_sb_appendf(
        &sb,
        "{\"total_ops_recorded\":%zu,\"total_undos\":%zu,\"total_redos\":%zu,"
        "\"undo_size\":%zu,\"redo_size\":%zu,\"history_count\":%zu}",
        g_engine.total_ops_recorded,
        g_engine.total_undos,
        g_engine.total_redos,
        stack_size(&g_engine.undo_stack),
        stack_size(&g_engine.redo_stack),
        history_count(&g_engine.history)
    );
    if (rc != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}

SW_KEEP
char *engine_get_history_json(void) {
    if (!g_engine.initialized) return NULL;
    return history_to_json(&g_engine.history);
}

SW_KEEP
char *engine_replay_project_json(const char *initial_text, int target_index) {
    if (!g_engine.initialized) return NULL;
    return history_replay_project_json(&g_engine.history, initial_text, target_index);
}

SW_KEEP
char *engine_compute_checksum(const char *content_text, const char *content_attributes) {
    return recovery_compute_checksum(content_text, content_attributes);
}

SW_KEEP
int engine_verify_checksum(const char *content_text, const char *content_attributes, const char *expected_checksum) {
    return recovery_verify_checksum(content_text, content_attributes, expected_checksum);
}

/* ---------------- Stack Laboratory C API ---------------- */

SW_KEEP
int lab_stack_init(int max_capacity) {
    if (!g_engine.initialized) {
        int init_rc = engine_initialize();
        if (init_rc != SW_OK) return init_rc;
    }
    if (max_capacity <= 0) {
        max_capacity = 8;
    }
    stack_destroy(&g_engine.lab_stack);
    int rc = stack_init(&g_engine.lab_stack, (size_t)max_capacity, (size_t)max_capacity);
    if (rc == SW_OK) {
        g_engine.lab_next_id = 1;
        set_error(SW_OK, "Lab stack initialized");
    } else {
        set_error(rc, "Failed to initialize lab stack");
    }
    return rc;
}

SW_KEEP
int lab_stack_push(const char *label, const char *op_type) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return SW_ERR_NOT_INITIALIZED;
    }
    if (stack_is_full(&g_engine.lab_stack)) {
        set_error(SW_ERR_STACK_FULL, "Lab stack overflow: maximum capacity reached");
        return SW_ERR_STACK_FULL;
    }

    char id_buf[32];
    snprintf(id_buf, sizeof(id_buf), "lab-%zu", g_engine.lab_next_id++);

    OperationType type = operation_type_from_string(op_type);
    if (type == OP_NONE) type = OP_INSERT;

    EditOperation *op = operation_create(
        id_buf,
        type,
        "lab",
        "lab",
        (int)stack_size(&g_engine.lab_stack),
        0,
        type == OP_DELETE ? (label ? label : "ITEM") : "",
        type == OP_DELETE ? "" : (label ? label : "ITEM"),
        "{}",
        "{}",
        0,
        0,
        0,
        0,
        (long long)g_engine.lab_next_id,
        "lab"
    );
    if (op == NULL) {
        set_error(SW_ERR_ALLOC_FAILED, NULL);
        return SW_ERR_ALLOC_FAILED;
    }

    int rc = stack_push(&g_engine.lab_stack, op);
    if (rc != SW_OK) {
        operation_destroy(op);
        set_error(rc, NULL);
        return rc;
    }
    set_error(SW_OK, "Pushed element onto C Lab Stack");
    return SW_OK;
}

SW_KEEP
char *lab_stack_pop(void) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return NULL;
    }
    EditOperation *popped = NULL;
    int rc = stack_pop(&g_engine.lab_stack, &popped);
    if (rc != SW_OK || popped == NULL) {
        set_error(rc, "Lab stack underflow: stack is empty");
        return NULL;
    }
    char *json = operation_to_json(popped);
    operation_destroy(popped);
    set_error(SW_OK, "Popped top element from C Lab Stack");
    return json;
}

SW_KEEP
char *lab_stack_peek(void) {
    if (!g_engine.initialized) {
        set_error(SW_ERR_NOT_INITIALIZED, NULL);
        return NULL;
    }
    const EditOperation *top = stack_peek(&g_engine.lab_stack);
    if (top == NULL) {
        set_error(SW_ERR_STACK_EMPTY, "Lab stack is empty: nothing to peek");
        return NULL;
    }
    set_error(SW_OK, "Peeked top element in O(1)");
    return operation_to_json(top);
}

SW_KEEP
int lab_stack_is_empty(void) {
    if (!g_engine.initialized) return 1;
    return stack_is_empty(&g_engine.lab_stack);
}

SW_KEEP
int lab_stack_is_full(void) {
    if (!g_engine.initialized) return 0;
    return stack_is_full(&g_engine.lab_stack);
}

SW_KEEP
int lab_stack_size(void) {
    if (!g_engine.initialized) return 0;
    return (int)stack_size(&g_engine.lab_stack);
}

SW_KEEP
int lab_stack_capacity(void) {
    if (!g_engine.initialized) return 0;
    return (int)stack_max_capacity(&g_engine.lab_stack);
}

SW_KEEP
int lab_stack_clear(void) {
    if (!g_engine.initialized) return SW_ERR_NOT_INITIALIZED;
    int rc = stack_clear(&g_engine.lab_stack);
    set_error(rc, "Cleared C Lab Stack");
    return rc;
}

SW_KEEP
char *lab_stack_to_json(void) {
    if (!g_engine.initialized) return NULL;
    return stack_to_json(&g_engine.lab_stack, "lab_stack");
}
