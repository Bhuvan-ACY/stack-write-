CC ?= gcc
EMCC ?= emcc
CFLAGS = -std=c11 -Wall -Wextra -Werror -Iinclude
SAN_FLAGS = -fsanitize=address,undefined -g

SRC_FILES = \
	src/common.c \
	src/operation.c \
	src/stack.c \
	src/undo.c \
	src/redo.c \
	src/history.c \
	src/branch.c \
	src/checkpoint.c \
	src/recovery.c \
	src/main.c

WASM_OUT_DIR = ../frontend/public/wasm

.PHONY: all test test-san wasm clean

all: test

build:
	mkdir -p build

test: build
	$(CC) $(CFLAGS) tests/test_stack.c src/common.c src/operation.c src/stack.c -o build/test_stack && ./build/test_stack
	$(CC) $(CFLAGS) tests/test_operation.c src/common.c src/operation.c -o build/test_operation && ./build/test_operation
	$(CC) $(CFLAGS) tests/test_undo.c src/common.c src/operation.c src/stack.c src/undo.c -o build/test_undo && ./build/test_undo
	$(CC) $(CFLAGS) tests/test_redo.c src/common.c src/operation.c src/stack.c src/undo.c src/redo.c -o build/test_redo && ./build/test_redo
	$(CC) $(CFLAGS) tests/test_history.c $(filter-out src/main.c,$(SRC_FILES)) -o build/test_history && ./build/test_history
	$(CC) $(CFLAGS) tests/test_memory.c $(SRC_FILES) -o build/test_memory && ./build/test_memory

test-san: build
	$(CC) $(CFLAGS) $(SAN_FLAGS) tests/test_stack.c src/common.c src/operation.c src/stack.c -o build/test_stack_san && ./build/test_stack_san
	$(CC) $(CFLAGS) $(SAN_FLAGS) tests/test_operation.c src/common.c src/operation.c -o build/test_operation_san && ./build/test_operation_san
	$(CC) $(CFLAGS) $(SAN_FLAGS) tests/test_undo.c src/common.c src/operation.c src/stack.c src/undo.c -o build/test_undo_san && ./build/test_undo_san
	$(CC) $(CFLAGS) $(SAN_FLAGS) tests/test_redo.c src/common.c src/operation.c src/stack.c src/undo.c src/redo.c -o build/test_redo_san && ./build/test_redo_san
	$(CC) $(CFLAGS) $(SAN_FLAGS) tests/test_history.c $(filter-out src/main.c,$(SRC_FILES)) -o build/test_history_san && ./build/test_history_san
	$(CC) $(CFLAGS) $(SAN_FLAGS) tests/test_memory.c $(SRC_FILES) -o build/test_memory_san && ./build/test_memory_san

wasm:
	mkdir -p $(WASM_OUT_DIR)
	$(EMCC) $(SRC_FILES) \
		-I include \
		-std=c11 -Wall -Wextra -Werror -Wno-version-check \
		-o $(WASM_OUT_DIR)/smartwrite.js \
		-O2 \
		-s WASM=1 \
		-s MODULARIZE=1 \
		-s EXPORT_NAME=createSmartWriteModule \
		-s ALLOW_MEMORY_GROWTH=1 \
		-s ENVIRONMENT=web,worker,node \
		-s EXPORTED_FUNCTIONS=@exports.json \
		-s EXPORTED_RUNTIME_METHODS=ccall,cwrap,UTF8ToString,stringToUTF8,lengthBytesUTF8

clean:
	rm -rf build
