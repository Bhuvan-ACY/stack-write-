#ifndef SMARTWRITE_BRANCH_H
#define SMARTWRITE_BRANCH_H

#include "history.h"
#include <stddef.h>

typedef struct {
    char *branch_id;
    char *branch_name;
    char *document_id;
    char *parent_branch_id;
    long long parent_version;
    long long created_at;
    long long updated_at;
    char *snapshot_text;
    HistoryLog history;
} TimeBranch;

typedef struct {
    TimeBranch *branches;
    size_t count;
    size_t capacity;
    char *active_branch_id;
} BranchManager;

int branch_manager_init(BranchManager *mgr, const char *document_id, const char *initial_text);
void branch_manager_destroy(BranchManager *mgr);

int branch_create(
    BranchManager *mgr,
    const char *branch_id,
    const char *branch_name,
    const char *parent_branch_id,
    long long parent_version,
    const char *snapshot_text,
    long long timestamp
);

TimeBranch *branch_find(BranchManager *mgr, const char *branch_id);
const TimeBranch *branch_find_const(const BranchManager *mgr, const char *branch_id);
int branch_rename(BranchManager *mgr, const char *branch_id, const char *new_name, long long timestamp);
int branch_delete(BranchManager *mgr, const char *branch_id);
int branch_set_active(BranchManager *mgr, const char *branch_id, const char *current_snapshot);
char *branch_list_json(const BranchManager *mgr);
char *branch_compare_json(const BranchManager *mgr, const char *branch_a_id, const char *branch_b_id);

#endif /* SMARTWRITE_BRANCH_H */
