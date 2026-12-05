#ifndef SMARTWRITE_CHECKPOINT_H
#define SMARTWRITE_CHECKPOINT_H

#include "common.h"
#include <stddef.h>

typedef struct {
    char *checkpoint_id;
    char *name;
    char *description;
    char *document_id;
    char *branch_id;
    long long version;
    char *snapshot_text;
    char *snapshot_attributes;
    long long created_at;
    int is_favorite;
    int is_automatic;
} Checkpoint;

typedef struct {
    Checkpoint *items;
    size_t count;
    size_t capacity;
} CheckpointManager;

int checkpoint_manager_init(CheckpointManager *mgr);
void checkpoint_manager_destroy(CheckpointManager *mgr);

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
);

const Checkpoint *checkpoint_find(const CheckpointManager *mgr, const char *checkpoint_id);
int checkpoint_rename(CheckpointManager *mgr, const char *checkpoint_id, const char *new_name, const char *new_desc);
int checkpoint_toggle_favorite(CheckpointManager *mgr, const char *checkpoint_id);
int checkpoint_delete(CheckpointManager *mgr, const char *checkpoint_id);
char *checkpoint_list_json(const CheckpointManager *mgr);

#endif /* SMARTWRITE_CHECKPOINT_H */
