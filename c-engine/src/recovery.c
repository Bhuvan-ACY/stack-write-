#include "recovery.h"

#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void recovery_free_snapshot(RecoverySnapshot *s) {
    if (s == NULL) return;
    sw_free(s->snapshot_id);
    sw_free(s->session_id);
    sw_free(s->document_id);
    sw_free(s->branch_id);
    sw_free(s->content_text);
    sw_free(s->content_attributes);
    sw_free(s->checksum);
    memset(s, 0, sizeof(RecoverySnapshot));
}

int recovery_manager_init(RecoveryManager *mgr) {
    if (mgr == NULL) return SW_ERR_NULL_PTR;
    memset(mgr, 0, sizeof(RecoveryManager));
    mgr->capacity = 8;
    mgr->snapshots = (RecoverySnapshot *)sw_calloc(mgr->capacity, sizeof(RecoverySnapshot));
    if (mgr->snapshots == NULL) {
        mgr->capacity = 0;
        return SW_ERR_ALLOC_FAILED;
    }
    return SW_OK;
}

void recovery_manager_destroy(RecoveryManager *mgr) {
    if (mgr == NULL) return;
    for (size_t i = 0; i < mgr->count; i++) {
        recovery_free_snapshot(&mgr->snapshots[i]);
    }
    sw_free(mgr->snapshots);
    memset(mgr, 0, sizeof(RecoveryManager));
}

static uint64_t fnv1a_update(uint64_t hash, const char *str) {
    if (str == NULL) return hash;
    const unsigned char *p = (const unsigned char *)str;
    while (*p) {
        hash ^= (uint64_t)(*p);
        hash *= 1099511628211ULL;
        p++;
    }
    return hash;
}

char *recovery_compute_checksum(const char *content_text, const char *content_attributes) {
    uint64_t hash = 14695981039346656037ULL;
    hash = fnv1a_update(hash, content_text ? content_text : "");
    hash = fnv1a_update(hash, "|");
    hash = fnv1a_update(hash, content_attributes ? content_attributes : "{}");

    char *out = (char *)sw_malloc(17);
    if (out == NULL) return NULL;
    snprintf(out, 17, "%016llx", (unsigned long long)hash);
    return out;
}

int recovery_verify_checksum(const char *content_text, const char *content_attributes, const char *expected_checksum) {
    if (expected_checksum == NULL || expected_checksum[0] == '\0') {
        return SW_ERR_CORRUPT_DATA;
    }
    char *actual = recovery_compute_checksum(content_text, content_attributes);
    if (actual == NULL) {
        return SW_ERR_ALLOC_FAILED;
    }
    int match = strcmp(actual, expected_checksum) == 0;
    sw_free(actual);
    return match ? SW_OK : SW_ERR_CORRUPT_DATA;
}

int recovery_record_snapshot(
    RecoveryManager *mgr,
    const char *snapshot_id,
    const char *session_id,
    const char *document_id,
    const char *branch_id,
    const char *content_text,
    const char *content_attributes,
    long long timestamp,
    long long last_saved_at,
    size_t op_count
) {
    if (mgr == NULL || snapshot_id == NULL || snapshot_id[0] == '\0') {
        return SW_ERR_INVALID_ARG;
    }
    for (size_t i = 0; i < mgr->count; i++) {
        if (strcmp(mgr->snapshots[i].snapshot_id, snapshot_id) == 0) {
            return SW_ERR_DUPLICATE;
        }
    }
    if (mgr->count == mgr->capacity) {
        size_t new_cap = mgr->capacity == 0 ? 8 : mgr->capacity * 2;
        RecoverySnapshot *new_arr = (RecoverySnapshot *)sw_realloc(
            mgr->snapshots,
            new_cap * sizeof(RecoverySnapshot)
        );
        if (new_arr == NULL) return SW_ERR_ALLOC_FAILED;
        mgr->snapshots = new_arr;
        mgr->capacity = new_cap;
    }

    RecoverySnapshot *s = &mgr->snapshots[mgr->count];
    memset(s, 0, sizeof(RecoverySnapshot));
    s->snapshot_id = sw_strdup(snapshot_id);
    s->session_id = sw_strdup(session_id ? session_id : "session-default");
    s->document_id = sw_strdup(document_id ? document_id : "");
    s->branch_id = sw_strdup(branch_id ? branch_id : "main");
    s->content_text = sw_strdup(content_text ? content_text : "");
    s->content_attributes = sw_strdup(content_attributes ? content_attributes : "{}");
    s->checksum = recovery_compute_checksum(s->content_text, s->content_attributes);
    s->timestamp = timestamp;
    s->last_saved_at = last_saved_at;
    s->op_count = op_count;

    if (!s->snapshot_id || !s->session_id || !s->document_id ||
        !s->branch_id || !s->content_text || !s->content_attributes || !s->checksum) {
        recovery_free_snapshot(s);
        return SW_ERR_ALLOC_FAILED;
    }

    mgr->count += 1;
    return SW_OK;
}

const RecoverySnapshot *recovery_get_latest(const RecoveryManager *mgr, const char *document_id) {
    if (mgr == NULL || document_id == NULL) return NULL;
    for (size_t i = mgr->count; i > 0; i--) {
        if (strcmp(mgr->snapshots[i - 1].document_id, document_id) == 0) {
            return &mgr->snapshots[i - 1];
        }
    }
    return NULL;
}

int recovery_validate_snapshot(const RecoverySnapshot *snap) {
    if (snap == NULL) return SW_ERR_NULL_PTR;
    return recovery_verify_checksum(snap->content_text, snap->content_attributes, snap->checksum);
}

char *recovery_list_json(const RecoveryManager *mgr) {
    if (mgr == NULL) return NULL;
    SWStringBuilder sb;
    if (sw_sb_init(&sb, 512) != SW_OK) return NULL;
    int rc = sw_sb_appendf(&sb, "{\"count\":%zu,\"snapshots\":[", mgr->count);
    for (size_t i = 0; i < mgr->count; i++) {
        const RecoverySnapshot *s = &mgr->snapshots[i];
        if (i > 0) rc |= sw_sb_append(&sb, ",");
        rc |= sw_sb_append(&sb, "{\"snapshot_id\":");
        rc |= sw_sb_append_json_str(&sb, s->snapshot_id);
        rc |= sw_sb_append(&sb, ",\"session_id\":");
        rc |= sw_sb_append_json_str(&sb, s->session_id);
        rc |= sw_sb_append(&sb, ",\"document_id\":");
        rc |= sw_sb_append_json_str(&sb, s->document_id);
        rc |= sw_sb_append(&sb, ",\"branch_id\":");
        rc |= sw_sb_append_json_str(&sb, s->branch_id);
        rc |= sw_sb_append(&sb, ",\"checksum\":");
        rc |= sw_sb_append_json_str(&sb, s->checksum);
        rc |= sw_sb_appendf(
            &sb,
            ",\"timestamp\":%lld,\"last_saved_at\":%lld,\"op_count\":%zu,\"valid\":%s}",
            s->timestamp,
            s->last_saved_at,
            s->op_count,
            recovery_validate_snapshot(s) == SW_OK ? "true" : "false"
        );
    }
    rc |= sw_sb_append(&sb, "]}");
    if (rc != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}
