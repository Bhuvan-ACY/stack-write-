#ifndef SMARTWRITE_RECOVERY_H
#define SMARTWRITE_RECOVERY_H

#include "common.h"
#include <stddef.h>

typedef struct {
    char *snapshot_id;
    char *session_id;
    char *document_id;
    char *branch_id;
    char *content_text;
    char *content_attributes;
    char *checksum;
    long long timestamp;
    long long last_saved_at;
    size_t op_count;
} RecoverySnapshot;

typedef struct {
    RecoverySnapshot *snapshots;
    size_t count;
    size_t capacity;
} RecoveryManager;

int recovery_manager_init(RecoveryManager *mgr);
void recovery_manager_destroy(RecoveryManager *mgr);

/* Deterministic FNV-1a 64-bit hex checksum in C for snapshot integrity validation */
char *recovery_compute_checksum(const char *content_text, const char *content_attributes);
int recovery_verify_checksum(const char *content_text, const char *content_attributes, const char *expected_checksum);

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
);

const RecoverySnapshot *recovery_get_latest(const RecoveryManager *mgr, const char *document_id);
int recovery_validate_snapshot(const RecoverySnapshot *snap);
char *recovery_list_json(const RecoveryManager *mgr);

#endif /* SMARTWRITE_RECOVERY_H */
