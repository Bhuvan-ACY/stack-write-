#include "history.h"
#include "branch.h"
#include "checkpoint.h"
#include "recovery.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void test_history_and_non_mutating_replay(void) {
    HistoryLog log;
    assert(history_init(&log, 4, 100) == SW_OK);

    EditOperation *op1 = operation_create(
        "h1", OP_INSERT, "doc-1", "main", 0, 0, "", "Alpha", "{}", "{}", 0, 0, 5, 5, 10, "g"
    );
    EditOperation *op2 = operation_create(
        "h2", OP_INSERT, "doc-1", "main", 5, 0, "", " Beta", "{}", "{}", 5, 5, 10, 10, 20, "g"
    );

    assert(history_append(&log, HIST_ACTION_EDIT, op1, "INSERT Alpha") == SW_OK);
    assert(history_append(&log, HIST_ACTION_EDIT, op2, "INSERT Beta") == SW_OK);
    assert(history_append(&log, HIST_ACTION_UNDO, op2, "UNDO Beta") == SW_OK);

    assert(history_count(&log) == 3);

    char *proj0 = history_replay_project_json(&log, "", 0);
    assert(proj0 != NULL && strstr(proj0, "\"text\":\"Alpha\"") != NULL);
    sw_free(proj0);

    char *proj1 = history_replay_project_json(&log, "", 1);
    assert(proj1 != NULL && strstr(proj1, "\"text\":\"Alpha Beta\"") != NULL);
    sw_free(proj1);

    char *proj2 = history_replay_project_json(&log, "", 2);
    assert(proj2 != NULL && strstr(proj2, "\"text\":\"Alpha\"") != NULL);
    assert(strstr(proj2, "\"size\":1") != NULL);
    sw_free(proj2);

    char *hist_json = history_to_json(&log);
    assert(hist_json != NULL && strstr(hist_json, "\"count\":3") != NULL);
    sw_free(hist_json);

    operation_destroy(op1);
    operation_destroy(op2);
    history_destroy(&log);
    assert(sw_test_get_active_allocations() == 0);
}

static void test_branches_checkpoints_and_recovery(void) {
    BranchManager bm;
    assert(branch_manager_init(&bm, "doc-1", "Initial text") == SW_OK);
    assert(branch_create(&bm, "exp-1", "Draft B", "main", 1, "Initial text v2", 200) == SW_OK);
    assert(branch_rename(&bm, "exp-1", "Alternate Ending", 250) == SW_OK);
    assert(branch_set_active(&bm, "exp-1", "Initial text") == SW_OK);

    assert(branch_delete(&bm, "exp-1") == SW_ERR_INVALID_ARG);
    assert(branch_set_active(&bm, "main", "Initial text v2") == SW_OK);

    char *cmp = branch_compare_json(&bm, "main", "exp-1");
    assert(cmp != NULL && strstr(cmp, "\"identical\":false") != NULL);
    sw_free(cmp);

    assert(branch_delete(&bm, "exp-1") == SW_OK);
    assert(branch_delete(&bm, "main") == SW_ERR_INVALID_ARG);
    branch_manager_destroy(&bm);

    CheckpointManager cm;
    assert(checkpoint_manager_init(&cm) == SW_OK);
    assert(checkpoint_create(&cm, "cp-1", "First Review", "Ready for QA", "doc-1", "main", 5, "Body", "{}", 300, 0) == SW_OK);
    assert(checkpoint_toggle_favorite(&cm, "cp-1") == SW_OK);
    assert(checkpoint_find(&cm, "cp-1")->is_favorite == 1);
    assert(checkpoint_rename(&cm, "cp-1", "QA Signed", "Approved") == SW_OK);
    assert(checkpoint_delete(&cm, "cp-1") == SW_OK);
    checkpoint_manager_destroy(&cm);

    RecoveryManager rm;
    assert(recovery_manager_init(&rm) == SW_OK);
    assert(recovery_record_snapshot(&rm, "snap-1", "sess-1", "doc-1", "main", "Saved content", "{}", 500, 480, 4) == SW_OK);
    const RecoverySnapshot *latest = recovery_get_latest(&rm, "doc-1");
    assert(latest != NULL);
    assert(recovery_validate_snapshot(latest) == SW_OK);
    assert(recovery_verify_checksum("Tampered content", "{}", latest->checksum) == SW_ERR_CORRUPT_DATA);
    recovery_manager_destroy(&rm);

    assert(sw_test_get_active_allocations() == 0);
}

int main(void) {
    sw_test_reset_alloc_stats();
    test_history_and_non_mutating_replay();
    test_branches_checkpoints_and_recovery();
    printf("[PASS] test_history.c: all tests passed with 0 memory leaks.\n");
    return 0;
}
