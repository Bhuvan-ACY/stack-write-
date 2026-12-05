export interface SmartWriteWasmModule {
  ccall: (
    ident: string,
    returnType: 'number' | 'string' | 'boolean' | null,
    argTypes: Array<'number' | 'string' | 'boolean'>,
    args: Array<number | string | boolean>
  ) => number;
  cwrap: (...args: unknown[]) => unknown;
  UTF8ToString: (ptr: number) => string;
  stringToUTF8: (str: string, outPtr: number, maxBytesToWrite: number) => void;
  lengthBytesUTF8: (str: string) => number;

  _engine_initialize: () => number;
  _engine_destroy: () => void;
  _engine_reset_document: (docPtr: number, branchPtr: number, textPtr: number) => number;
  _engine_set_stack_max_capacity: (maxCap: number) => number;
  _engine_set_grouping_interval: (intervalMs: number) => number;
  _engine_undo: () => number;
  _engine_redo: () => number;
  _engine_can_undo: () => number;
  _engine_can_redo: () => number;
  _engine_get_undo_size: () => number;
  _engine_get_redo_size: () => number;
  _engine_get_undo_capacity: () => number;
  _engine_get_redo_capacity: () => number;
  _engine_is_undo_full: () => number;
  _engine_is_redo_full: () => number;
  _engine_clear_history: () => number;
  _engine_get_last_error_code: () => number;
  _engine_get_last_error_message: () => number;
  _engine_get_document_text: () => number;
  _engine_get_document_state_json: () => number;
  _engine_get_undo_stack_json: () => number;
  _engine_get_redo_stack_json: () => number;
  _engine_get_last_transition_json: () => number;
  _engine_get_stats_json: () => number;
  _engine_get_history_json: () => number;
  _engine_free_string: (ptr: number) => void;

  _lab_stack_init: (maxCap: number) => number;
  _lab_stack_is_empty: () => number;
  _lab_stack_is_full: () => number;
  _lab_stack_size: () => number;
  _lab_stack_capacity: () => number;
  _lab_stack_clear: () => number;
}

type ModuleFactory = (options?: Record<string, unknown>) => Promise<SmartWriteWasmModule>;

let cachedModulePromise: Promise<SmartWriteWasmModule> | null = null;
let scriptLoadPromise: Promise<ModuleFactory> | null = null;

function loadWasmFactoryViaScriptTag(): Promise<ModuleFactory> {
  const win = window as unknown as { createSmartWriteModule?: ModuleFactory };
  if (typeof win.createSmartWriteModule === 'function') {
    return Promise.resolve(win.createSmartWriteModule);
  }
  if (!scriptLoadPromise) {
    scriptLoadPromise = new Promise<ModuleFactory>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-smartwrite-wasm="true"]');
      if (existing) {
        existing.addEventListener('load', () => {
          if (typeof win.createSmartWriteModule === 'function') {
            resolve(win.createSmartWriteModule);
          } else {
            reject(new Error('createSmartWriteModule not exposed after script load'));
          }
        });
        existing.addEventListener('error', () =>
          reject(new Error('Failed to load /wasm/smartwrite.js'))
        );
        return;
      }

      const script = document.createElement('script');
      script.src = '/wasm/smartwrite.js';
      script.async = true;
      script.dataset.smartwriteWasm = 'true';
      script.onload = () => {
        if (typeof win.createSmartWriteModule === 'function') {
          resolve(win.createSmartWriteModule);
        } else {
          scriptLoadPromise = null;
          reject(new Error('createSmartWriteModule global missing from /wasm/smartwrite.js'));
        }
      };
      script.onerror = () => {
        scriptLoadPromise = null;
        reject(new Error('Failed to load /wasm/smartwrite.js script tag'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptLoadPromise;
}

async function instantiateBrowserWasm(): Promise<SmartWriteWasmModule> {
  const testGlobal = globalThis as unknown as {
    __SMARTWRITE_CREATE_MODULE__?: (opts?: Record<string, unknown>) => Promise<SmartWriteWasmModule>;
  };

  if (testGlobal.__SMARTWRITE_CREATE_MODULE__) {
    return testGlobal.__SMARTWRITE_CREATE_MODULE__();
  }

  const factory = await loadWasmFactoryViaScriptTag();
  return factory({
    locateFile: (file: string) => (file.endsWith('.wasm') ? `/wasm/${file}` : file),
  });
}

export async function loadSmartWriteWasm(): Promise<SmartWriteWasmModule> {
  if (!cachedModulePromise) {
    cachedModulePromise = (async () => {
      const moduleInstance = await instantiateBrowserWasm();
      const rc = moduleInstance._engine_initialize();
      if (rc !== 0) {
        throw new Error(`SmartWrite C/WASM engine initialization failed with code ${rc}`);
      }
      return moduleInstance;
    })().catch((err) => {
      cachedModulePromise = null;
      throw err;
    });
  }
  return cachedModulePromise;
}

export function resetWasmLoaderForTesting(): void {
  cachedModulePromise = null;
  scriptLoadPromise = null;
}
