import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = vi.fn();
}

const require = createRequire(import.meta.url);
const wasmJsPath = path.resolve(process.cwd(), 'public/wasm/smartwrite.js');
const wasmBinPath = path.resolve(process.cwd(), 'public/wasm/smartwrite.wasm');

(globalThis as unknown as { __SMARTWRITE_CREATE_MODULE__?: () => Promise<unknown> }).__SMARTWRITE_CREATE_MODULE__ =
  async () => {
    const code = fs.readFileSync(wasmJsPath, 'utf8');
    const cjsModule = { exports: {} as unknown };
    const wrapper = new Function('exports', 'require', 'module', '__filename', '__dirname', code);
    wrapper(cjsModule.exports, require, cjsModule, wasmJsPath, path.dirname(wasmJsPath));
    const createSmartWriteModule = cjsModule.exports as (
      opts?: Record<string, unknown>
    ) => Promise<unknown>;
    const wasmBinary = fs.readFileSync(wasmBinPath);
    return createSmartWriteModule({
      instantiateWasm: (
        imports: WebAssembly.Imports,
        successCallback: (instance: WebAssembly.Instance, module?: WebAssembly.Module) => void
      ) => {
        WebAssembly.instantiate(wasmBinary, imports).then((result) => {
          successCallback(result.instance, result.module);
        });
        return {};
      },
    });
  };
