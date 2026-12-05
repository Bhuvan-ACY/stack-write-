#ifndef SMARTWRITE_ENGINE_H
#define SMARTWRITE_ENGINE_H

#include "stack.h"
#include "operation.h"
#include "undo.h"
#include "redo.h"
#include "history.h"
#include "branch.h"
#include "checkpoint.h"
#include "recovery.h"

/*
 * Public C / WebAssembly API for SmartWrite Engine.
 *
 * Memory Ownership Contract:
 * - All `const char *` parameters are read-only inputs owned by caller.
 * - All `char *` return values are heap-allocated in C; caller MUST release them
 *   by calling `engine_free_string(ptr)`.
 */

/* Core mandatory engine lifecycle and Undo/Redo API */
int engine_initialize(void);
int engine_record_operation(const char *operation_json);
int engine_undo(void);
int engine_redo(void);
int engine_can_undo(void);
int engine_can_redo(void);
int engine_get_undo_size(void);
int engine_get_redo_size(void);
int engine_clear_history(void);
void engine_destroy(void);

/* Extended state inspection & configuration API */
void engine_free_string(char *ptr);
int engine_reset_document(const char *document_id, const char *branch_id, const char *initial_text);
int engine_set_stack_max_capacity(int max_capacity);
int engine_set_grouping_interval(int interval_ms);
int engine_get_undo_capacity(void);
int engine_get_redo_capacity(void);
int engine_is_undo_full(void);
int engine_is_redo_full(void);
int engine_get_last_error_code(void);
char *engine_get_last_error_message(void);

char *engine_get_document_text(void);
char *engine_get_document_state_json(void);
char *engine_get_undo_stack_json(void);
char *engine_get_redo_stack_json(void);
char *engine_get_last_transition_json(void);
char *engine_get_stats_json(void);

/* Chronological history & Replay API */
char *engine_get_history_json(void);
char *engine_replay_project_json(const char *initial_text, int target_index);

/* Recovery checksum helpers */
char *engine_compute_checksum(const char *content_text, const char *content_attributes);
int engine_verify_checksum(const char *content_text, const char *content_attributes, const char *expected_checksum);

/* Stack Laboratory interactive C Stack API */
int lab_stack_init(int max_capacity);
int lab_stack_push(const char *label, const char *op_type);
char *lab_stack_pop(void);
char *lab_stack_peek(void);
int lab_stack_is_empty(void);
int lab_stack_is_full(void);
int lab_stack_size(void);
int lab_stack_capacity(void);
int lab_stack_clear(void);
char *lab_stack_to_json(void);

#endif /* SMARTWRITE_ENGINE_H */
