import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DualStackPanel } from '@/components/stack/StackVisualizer';
import { SmartWriteTipTapEditor } from '@/components/editor/SmartWriteTipTapEditor';
import { StackLabPage } from '@/pages/StackLab';
import { DEFAULT_USER_SETTINGS } from '@/services/settingsService';
import { stackEngine } from '@/services/wasm/stackEngine';

describe('SmartWrite UI & TipTap-WASM Integration', () => {
  beforeEach(async () => {
    await stackEngine.ensureReady();
    await stackEngine.resetDocument('ui-doc', 'main', '');
  });

  it('renders DualStackPanel directly from C/WASM stack snapshots', async () => {
    await stackEngine.recordOperation({
      operation_id: 'ui-op-1',
      operation_type: 'INSERT',
      document_id: 'ui-doc',
      branch_id: 'main',
      position: 0,
      length: 0,
      before_content: '',
      after_content: 'Bauhaus',
      selection_before_start: 0,
      selection_before_end: 0,
      selection_after_start: 7,
      selection_after_end: 7,
      timestamp: Date.now(),
      group_id: 'ui',
    });
    await stackEngine.recordOperation({
      operation_id: 'ui-op-2',
      operation_type: 'INSERT',
      document_id: 'ui-doc',
      branch_id: 'main',
      position: 7,
      length: 0,
      before_content: '',
      after_content: ' Text',
      selection_before_start: 7,
      selection_before_end: 7,
      selection_after_start: 12,
      selection_after_end: 12,
      timestamp: Date.now(),
      group_id: 'ui',
    });
    await stackEngine.undo();

    const snap = await stackEngine.getSnapshot();
    render(
      <DualStackPanel
        undoStack={snap.undoStack}
        redoStack={snap.redoStack}
        showDetails
        lastAction="POP Undo -> PUSH Redo"
      />
    );

    expect(screen.getByText('Undo Stack')).toBeInTheDocument();
    expect(screen.getByText('Redo Stack')).toBeInTheDocument();
    expect(screen.getByText('+"Bauhaus"')).toBeInTheDocument();
    expect(screen.getByText('+" Text"')).toBeInTheDocument();
  });

  it('disables TipTap built-in history and intercepts Ctrl+Z / Ctrl+Y for C/WASM', async () => {
    const onRecord = vi.fn().mockResolvedValue(true);
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const onSave = vi.fn();

    const ref = React.createRef<{ getEditor: () => { extensionManager: { extensions: Array<{ name: string }> } } | null }>();

    render(
      <SmartWriteTipTapEditor
        ref={ref as never}
        documentId="ui-doc"
        branchId="main"
        initialContentJson={{ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }] }}
        settings={DEFAULT_USER_SETTINGS}
        onRecordOperation={onRecord}
        onUndoShortcut={onUndo}
        onRedoShortcut={onRedo}
        onSaveShortcut={onSave}
      />
    );

    await waitFor(() => {
      expect(ref.current?.getEditor()).not.toBeNull();
    });

    const extNames = ref.current!.getEditor()!.extensionManager.extensions.map((e) => e.name);
    expect(extNames).not.toContain('history');

    const editorArea = screen.getByTestId('smartwrite-editor-area');
    fireEvent.keyDown(editorArea, { key: 'z', ctrlKey: true });
    expect(onUndo).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(editorArea, { key: 'y', ctrlKey: true });
    expect(onRedo).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(editorArea, { key: 'z', ctrlKey: true, shiftKey: true });
    expect(onRedo).toHaveBeenCalledTimes(2);
  });

  it('drives StackLabPage interactively through real C/WASM functions', async () => {
    render(
      <MemoryRouter>
        <StackLabPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Allocated C Stack/i)).toBeInTheDocument();
    });

    const input = screen.getByLabelText('Element Payload Label');
    fireEvent.change(input, { target: { value: 'Frame Alpha' } });
    fireEvent.click(screen.getByRole('button', { name: /Push\(element\)/i }));

    await waitFor(() => {
      expect(screen.getByText('Frame Alpha')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Peek\(\)/i }));
    await waitFor(() => {
      expect(screen.getByText(/PEEK RESULT:/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Pop\(\)/i }));
    await waitFor(() => {
      expect(screen.getByText(/EMPTY STACK/i)).toBeInTheDocument();
    });
  });
});
