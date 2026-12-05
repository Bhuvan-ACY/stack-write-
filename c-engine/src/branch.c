#include "branch.h"

#include <stdlib.h>
#include <string.h>

static void branch_free_fields(TimeBranch *b) {
    if (b == NULL) return;
    sw_free(b->branch_id);
    sw_free(b->branch_name);
    sw_free(b->document_id);
    sw_free(b->parent_branch_id);
    sw_free(b->snapshot_text);
    history_destroy(&b->history);
    memset(b, 0, sizeof(TimeBranch));
}

int branch_manager_init(BranchManager *mgr, const char *document_id, const char *initial_text) {
    if (mgr == NULL) {
        return SW_ERR_NULL_PTR;
    }
    memset(mgr, 0, sizeof(BranchManager));
    mgr->capacity = 8;
    mgr->branches = (TimeBranch *)sw_calloc(mgr->capacity, sizeof(TimeBranch));
    if (mgr->branches == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    mgr->active_branch_id = sw_strdup("main");
    if (mgr->active_branch_id == NULL) {
        sw_free(mgr->branches);
        mgr->branches = NULL;
        return SW_ERR_ALLOC_FAILED;
    }

    int rc = branch_create(
        mgr,
        "main",
        "Main Branch",
        "",
        0,
        initial_text ? initial_text : "",
        0
    );
    if (rc != SW_OK) {
        branch_manager_destroy(mgr);
        return rc;
    }
    if (document_id != NULL) {
        char *doc_copy = sw_strdup(document_id);
        if (doc_copy == NULL) {
            branch_manager_destroy(mgr);
            return SW_ERR_ALLOC_FAILED;
        }
        sw_free(mgr->branches[0].document_id);
        mgr->branches[0].document_id = doc_copy;
    }
    return SW_OK;
}

void branch_manager_destroy(BranchManager *mgr) {
    if (mgr == NULL) return;
    for (size_t i = 0; i < mgr->count; i++) {
        branch_free_fields(&mgr->branches[i]);
    }
    sw_free(mgr->branches);
    sw_free(mgr->active_branch_id);
    memset(mgr, 0, sizeof(BranchManager));
}

TimeBranch *branch_find(BranchManager *mgr, const char *branch_id) {
    if (mgr == NULL || branch_id == NULL) return NULL;
    for (size_t i = 0; i < mgr->count; i++) {
        if (strcmp(mgr->branches[i].branch_id, branch_id) == 0) {
            return &mgr->branches[i];
        }
    }
    return NULL;
}

const TimeBranch *branch_find_const(const BranchManager *mgr, const char *branch_id) {
    if (mgr == NULL || branch_id == NULL) return NULL;
    for (size_t i = 0; i < mgr->count; i++) {
        if (strcmp(mgr->branches[i].branch_id, branch_id) == 0) {
            return &mgr->branches[i];
        }
    }
    return NULL;
}

int branch_create(
    BranchManager *mgr,
    const char *branch_id,
    const char *branch_name,
    const char *parent_branch_id,
    long long parent_version,
    const char *snapshot_text,
    long long timestamp
) {
    if (mgr == NULL || branch_id == NULL || branch_id[0] == '\0') {
        return SW_ERR_INVALID_ARG;
    }
    if (branch_find(mgr, branch_id) != NULL) {
        return SW_ERR_DUPLICATE;
    }
    if (mgr->count == mgr->capacity) {
        size_t new_cap = mgr->capacity == 0 ? 8 : mgr->capacity * 2;
        TimeBranch *new_arr = (TimeBranch *)sw_realloc(mgr->branches, new_cap * sizeof(TimeBranch));
        if (new_arr == NULL) {
            return SW_ERR_ALLOC_FAILED;
        }
        mgr->branches = new_arr;
        mgr->capacity = new_cap;
    }

    TimeBranch *b = &mgr->branches[mgr->count];
    memset(b, 0, sizeof(TimeBranch));
    b->branch_id = sw_strdup(branch_id);
    b->branch_name = sw_strdup(branch_name ? branch_name : branch_id);
    b->document_id = sw_strdup(mgr->count > 0 && mgr->branches[0].document_id ? mgr->branches[0].document_id : "doc-default");
    b->parent_branch_id = sw_strdup(parent_branch_id ? parent_branch_id : "");
    b->parent_version = parent_version;
    b->created_at = timestamp;
    b->updated_at = timestamp;
    b->snapshot_text = sw_strdup(snapshot_text ? snapshot_text : "");

    if (!b->branch_id || !b->branch_name || !b->document_id ||
        !b->parent_branch_id || !b->snapshot_text ||
        history_init(&b->history, 16, 4096) != SW_OK) {
        branch_free_fields(b);
        return SW_ERR_ALLOC_FAILED;
    }

    mgr->count += 1;
    return SW_OK;
}

int branch_rename(BranchManager *mgr, const char *branch_id, const char *new_name, long long timestamp) {
    if (mgr == NULL || branch_id == NULL || new_name == NULL || new_name[0] == '\0') {
        return SW_ERR_INVALID_ARG;
    }
    TimeBranch *b = branch_find(mgr, branch_id);
    if (b == NULL) {
        return SW_ERR_NOT_FOUND;
    }
    char *copy = sw_strdup(new_name);
    if (copy == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    sw_free(b->branch_name);
    b->branch_name = copy;
    b->updated_at = timestamp;
    return SW_OK;
}

int branch_delete(BranchManager *mgr, const char *branch_id) {
    if (mgr == NULL || branch_id == NULL) {
        return SW_ERR_INVALID_ARG;
    }
    if (strcmp(branch_id, "main") == 0) {
        return SW_ERR_INVALID_ARG;
    }
    if (mgr->active_branch_id && strcmp(mgr->active_branch_id, branch_id) == 0) {
        return SW_ERR_INVALID_ARG;
    }
    for (size_t i = 0; i < mgr->count; i++) {
        if (strcmp(mgr->branches[i].branch_id, branch_id) == 0) {
            branch_free_fields(&mgr->branches[i]);
            if (i + 1 < mgr->count) {
                memmove(&mgr->branches[i], &mgr->branches[i + 1], (mgr->count - i - 1) * sizeof(TimeBranch));
            }
            mgr->count -= 1;
            return SW_OK;
        }
    }
    return SW_ERR_NOT_FOUND;
}

int branch_set_active(BranchManager *mgr, const char *branch_id, const char *current_snapshot) {
    if (mgr == NULL || branch_id == NULL) {
        return SW_ERR_INVALID_ARG;
    }
    TimeBranch *target = branch_find(mgr, branch_id);
    if (target == NULL) {
        return SW_ERR_NOT_FOUND;
    }
    if (mgr->active_branch_id != NULL && current_snapshot != NULL) {
        TimeBranch *cur = branch_find(mgr, mgr->active_branch_id);
        if (cur != NULL) {
            char *snap = sw_strdup(current_snapshot);
            if (snap == NULL) return SW_ERR_ALLOC_FAILED;
            sw_free(cur->snapshot_text);
            cur->snapshot_text = snap;
        }
    }
    char *new_active = sw_strdup(branch_id);
    if (new_active == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    sw_free(mgr->active_branch_id);
    mgr->active_branch_id = new_active;
    return SW_OK;
}

char *branch_list_json(const BranchManager *mgr) {
    if (mgr == NULL) return NULL;
    SWStringBuilder sb;
    if (sw_sb_init(&sb, 512) != SW_OK) return NULL;
    int rc = SW_OK;
    rc |= sw_sb_append(&sb, "{\"active_branch_id\":");
    rc |= sw_sb_append_json_str(&sb, mgr->active_branch_id);
    rc |= sw_sb_append(&sb, ",\"branches\":[");
    for (size_t i = 0; i < mgr->count; i++) {
        const TimeBranch *b = &mgr->branches[i];
        if (i > 0) rc |= sw_sb_append(&sb, ",");
        rc |= sw_sb_append(&sb, "{\"branch_id\":");
        rc |= sw_sb_append_json_str(&sb, b->branch_id);
        rc |= sw_sb_append(&sb, ",\"branch_name\":");
        rc |= sw_sb_append_json_str(&sb, b->branch_name);
        rc |= sw_sb_append(&sb, ",\"parent_branch_id\":");
        rc |= sw_sb_append_json_str(&sb, b->parent_branch_id);
        rc |= sw_sb_appendf(
            &sb,
            ",\"parent_version\":%lld,\"created_at\":%lld,\"updated_at\":%lld,\"operation_count\":%zu",
            b->parent_version,
            b->created_at,
            b->updated_at,
            b->history.count
        );
        rc |= sw_sb_append(&sb, ",\"snapshot_text\":");
        rc |= sw_sb_append_json_str(&sb, b->snapshot_text);
        rc |= sw_sb_append(&sb, "}");
    }
    rc |= sw_sb_append(&sb, "]}");
    if (rc != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}

char *branch_compare_json(const BranchManager *mgr, const char *branch_a_id, const char *branch_b_id) {
    const TimeBranch *a = branch_find_const(mgr, branch_a_id);
    const TimeBranch *b = branch_find_const(mgr, branch_b_id);
    if (a == NULL || b == NULL) return NULL;

    size_t len_a = strlen(a->snapshot_text);
    size_t len_b = strlen(b->snapshot_text);
    size_t min_len = len_a < len_b ? len_a : len_b;
    size_t common_prefix = 0;
    while (common_prefix < min_len && a->snapshot_text[common_prefix] == b->snapshot_text[common_prefix]) {
        common_prefix++;
    }

    SWStringBuilder sb;
    if (sw_sb_init(&sb, 512) != SW_OK) return NULL;
    int rc = SW_OK;
    rc |= sw_sb_append(&sb, "{\"branch_a\":");
    rc |= sw_sb_append_json_str(&sb, a->branch_id);
    rc |= sw_sb_append(&sb, ",\"branch_b\":");
    rc |= sw_sb_append_json_str(&sb, b->branch_id);
    rc |= sw_sb_appendf(
        &sb,
        ",\"identical\":%s,\"common_prefix_bytes\":%zu,\"len_a\":%zu,\"len_b\":%zu",
        strcmp(a->snapshot_text, b->snapshot_text) == 0 ? "true" : "false",
        common_prefix,
        len_a,
        len_b
    );
    rc |= sw_sb_append(&sb, ",\"text_a\":");
    rc |= sw_sb_append_json_str(&sb, a->snapshot_text);
    rc |= sw_sb_append(&sb, ",\"text_b\":");
    rc |= sw_sb_append_json_str(&sb, b->snapshot_text);
    rc |= sw_sb_append(&sb, "}");
    if (rc != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}
