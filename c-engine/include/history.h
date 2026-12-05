#ifndef SMARTWRITE_HISTORY_H
#define SMARTWRITE_HISTORY_H

#include "operation.h"
#include "stack.h"
#include <stddef.h>

typedef enum {
    HIST_ACTION_EDIT = 1,
    HIST_ACTION_UNDO = 2,
    HIST_ACTION_REDO = 3,
    HIST_ACTION_CHECKPOINT = 4,
    HIST_ACTION_BRANCH = 5
} HistoryActionKind;

typedef struct {
    size_t sequence_number;
    HistoryActionKind action_kind;
    EditOperation *operation; /* Owned clone */
    long long recorded_at;
    char *summary;
} HistoryEntry;

typedef struct {
    HistoryEntry *entries;
    size_t count;
    size_t capacity;
    size_t max_entries;
    size_t next_seq;
} HistoryLog;

int history_init(HistoryLog *log, size_t initial_capacity, size_t max_entries);
void history_destroy(HistoryLog *log);
int history_clear(HistoryLog *log);

int history_append(
    HistoryLog *log,
    HistoryActionKind action_kind,
    const EditOperation *op,
    const char *summary
);

size_t history_count(const HistoryLog *log);
const HistoryEntry *history_get_at(const HistoryLog *log, size_t index);
char *history_to_json(const HistoryLog *log);

/*
 * Projects historical document and stack states up to target_index (inclusive, 0-based)
 * onto an isolated temporary DocumentState and temporary Undo/Redo Stacks.
 * Never mutates the live document or live Undo/Redo Stacks.
 */
char *history_replay_project_json(
    const HistoryLog *log,
    const char *initial_text,
    int target_index
);

#endif /* SMARTWRITE_HISTORY_H */
