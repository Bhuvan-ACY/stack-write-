#include "checkpoint.h"

#include <stdlib.h>
#include <string.h>

static void checkpoint_free_fields(Checkpoint *cp) {
    if (cp == NULL) return;
    sw_free(cp->checkpoint_id);
    sw_free(cp->name);
    sw_free(cp->description);
    sw_free(cp->document_id);
    sw_free(cp->branch_id);
    sw_free(cp->snapshot_text);
    sw_free(cp->snapshot_attributes);
    memset(cp, 0, sizeof(Checkpoint));
}

int checkpoint_manager_init(CheckpointManager *mgr) {
    if (mgr == NULL) return SW_ERR_NULL_PTR;
    memset(mgr, 0, sizeof(CheckpointManager));
    mgr->capacity = 8;
    mgr->items = (Checkpoint *)sw_calloc(mgr->capacity, sizeof(Checkpoint));
    if (mgr->items == NULL) {
        mgr->capacity = 0;
        return SW_ERR_ALLOC_FAILED;
    }
    return SW_OK;
}

void checkpoint_manager_destroy(CheckpointManager *mgr) {
    if (mgr == NULL) return;
    for (size_t i = 0; i < mgr->count; i++) {
        checkpoint_free_fields(&mgr->items[i]);
    }
    sw_free(mgr->items);
    memset(mgr, 0, sizeof(CheckpointManager));
}

int checkpoint_create(
    CheckpointManager *mgr,
    const char *checkpoint_id,
    const char *name,
    const char *description,
    const char *document_id,
    const char *branch_id,
    long long version,
    const char *snapshot_text,
    const char *snapshot_attributes,
    long long created_at,
    int is_automatic
) {
    if (mgr == NULL || checkpoint_id == NULL || checkpoint_id[0] == '\0' ||
        name == NULL || name[0] == '\0') {
        return SW_ERR_INVALID_ARG;
    }
    if (checkpoint_find(mgr, checkpoint_id) != NULL) {
        return SW_ERR_DUPLICATE;
    }
    if (mgr->count == mgr->capacity) {
        size_t new_cap = mgr->capacity == 0 ? 8 : mgr->capacity * 2;
        Checkpoint *new_arr = (Checkpoint *)sw_realloc(mgr->items, new_cap * sizeof(Checkpoint));
        if (new_arr == NULL) return SW_ERR_ALLOC_FAILED;
        mgr->items = new_arr;
        mgr->capacity = new_cap;
    }

    Checkpoint *cp = &mgr->items[mgr->count];
    memset(cp, 0, sizeof(Checkpoint));
    cp->checkpoint_id = sw_strdup(checkpoint_id);
    cp->name = sw_strdup(name);
    cp->description = sw_strdup(description ? description : "");
    cp->document_id = sw_strdup(document_id ? document_id : "");
    cp->branch_id = sw_strdup(branch_id ? branch_id : "main");
    cp->version = version;
    cp->snapshot_text = sw_strdup(snapshot_text ? snapshot_text : "");
    cp->snapshot_attributes = sw_strdup(snapshot_attributes ? snapshot_attributes : "{}");
    cp->created_at = created_at;
    cp->is_favorite = 0;
    cp->is_automatic = is_automatic ? 1 : 0;

    if (!cp->checkpoint_id || !cp->name || !cp->description ||
        !cp->document_id || !cp->branch_id || !cp->snapshot_text ||
        !cp->snapshot_attributes) {
        checkpoint_free_fields(cp);
        return SW_ERR_ALLOC_FAILED;
    }

    mgr->count += 1;
    return SW_OK;
}

const Checkpoint *checkpoint_find(const CheckpointManager *mgr, const char *checkpoint_id) {
    if (mgr == NULL || checkpoint_id == NULL) return NULL;
    for (size_t i = 0; i < mgr->count; i++) {
        if (strcmp(mgr->items[i].checkpoint_id, checkpoint_id) == 0) {
            return &mgr->items[i];
        }
    }
    return NULL;
}

int checkpoint_rename(CheckpointManager *mgr, const char *checkpoint_id, const char *new_name, const char *new_desc) {
    if (mgr == NULL || checkpoint_id == NULL || new_name == NULL || new_name[0] == '\0') {
        return SW_ERR_INVALID_ARG;
    }
    for (size_t i = 0; i < mgr->count; i++) {
        if (strcmp(mgr->items[i].checkpoint_id, checkpoint_id) == 0) {
            char *name_copy = sw_strdup(new_name);
            char *desc_copy = sw_strdup(new_desc ? new_desc : mgr->items[i].description);
            if (!name_copy || !desc_copy) {
                sw_free(name_copy);
                sw_free(desc_copy);
                return SW_ERR_ALLOC_FAILED;
            }
            sw_free(mgr->items[i].name);
            sw_free(mgr->items[i].description);
            mgr->items[i].name = name_copy;
            mgr->items[i].description = desc_copy;
            return SW_OK;
        }
    }
    return SW_ERR_NOT_FOUND;
}

int checkpoint_toggle_favorite(CheckpointManager *mgr, const char *checkpoint_id) {
    if (mgr == NULL || checkpoint_id == NULL) return SW_ERR_INVALID_ARG;
    for (size_t i = 0; i < mgr->count; i++) {
        if (strcmp(mgr->items[i].checkpoint_id, checkpoint_id) == 0) {
            mgr->items[i].is_favorite = !mgr->items[i].is_favorite;
            return SW_OK;
        }
    }
    return SW_ERR_NOT_FOUND;
}

int checkpoint_delete(CheckpointManager *mgr, const char *checkpoint_id) {
    if (mgr == NULL || checkpoint_id == NULL) return SW_ERR_INVALID_ARG;
    for (size_t i = 0; i < mgr->count; i++) {
        if (strcmp(mgr->items[i].checkpoint_id, checkpoint_id) == 0) {
            checkpoint_free_fields(&mgr->items[i]);
            if (i + 1 < mgr->count) {
                memmove(&mgr->items[i], &mgr->items[i + 1], (mgr->count - i - 1) * sizeof(Checkpoint));
            }
            mgr->count -= 1;
            return SW_OK;
        }
    }
    return SW_ERR_NOT_FOUND;
}

char *checkpoint_list_json(const CheckpointManager *mgr) {
    if (mgr == NULL) return NULL;
    SWStringBuilder sb;
    if (sw_sb_init(&sb, 512) != SW_OK) return NULL;
    int rc = sw_sb_appendf(&sb, "{\"count\":%zu,\"checkpoints\":[", mgr->count);
    for (size_t i = 0; i < mgr->count; i++) {
        const Checkpoint *cp = &mgr->items[i];
        if (i > 0) rc |= sw_sb_append(&sb, ",");
        rc |= sw_sb_append(&sb, "{\"checkpoint_id\":");
        rc |= sw_sb_append_json_str(&sb, cp->checkpoint_id);
        rc |= sw_sb_append(&sb, ",\"name\":");
        rc |= sw_sb_append_json_str(&sb, cp->name);
        rc |= sw_sb_append(&sb, ",\"description\":");
        rc |= sw_sb_append_json_str(&sb, cp->description);
        rc |= sw_sb_append(&sb, ",\"document_id\":");
        rc |= sw_sb_append_json_str(&sb, cp->document_id);
        rc |= sw_sb_append(&sb, ",\"branch_id\":");
        rc |= sw_sb_append_json_str(&sb, cp->branch_id);
        rc |= sw_sb_appendf(
            &sb,
            ",\"version\":%lld,\"created_at\":%lld,\"is_favorite\":%s,\"is_automatic\":%s",
            cp->version,
            cp->created_at,
            cp->is_favorite ? "true" : "false",
            cp->is_automatic ? "true" : "false"
        );
        rc |= sw_sb_append(&sb, ",\"snapshot_text\":");
        rc |= sw_sb_append_json_str(&sb, cp->snapshot_text);
        rc |= sw_sb_append(&sb, ",\"snapshot_attributes\":");
        rc |= sw_sb_append_json_str(&sb, cp->snapshot_attributes);
        rc |= sw_sb_append(&sb, "}");
    }
    rc |= sw_sb_append(&sb, "]}");
    if (rc != SW_OK) {
        sw_sb_destroy(&sb);
        return NULL;
    }
    return sw_sb_detach(&sb);
}
