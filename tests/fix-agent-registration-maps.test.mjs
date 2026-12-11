import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'package.json'));
const ts = require('typescript');

function load(file, mocks = {}, globals = {}) {
  const code = ts.transpileModule(
    fs.readFileSync(path.join(root, file), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText;
  const loadedModule = { exports: {} };
  const context = vm.createContext({
    module: loadedModule, exports: loadedModule.exports,
    require: (name) => {
      assert.ok(name in mocks, 'Unexpected dependency: ' + name);
      return mocks[name];
    },
    ...globals,
  });
  vm.runInContext(code, context, { filename: file });
  return loadedModule.exports;
}

test('fix(agent): POST keeps the agent authorization and validates successful persistence', async () => {
  const calls = [];
  let payload = { id: 'occ-real-id', protocol: 'AB123' };
  const occurrence = load(
    'src/services/api/occurrence.service.ts',
    { './api.config': {
      buildApiUrl: (p) => '/api/' + p,
      getAuthHeaders: (headers) => ({ ...headers, Authorization: 'Bearer authenticated-agent' }),
    }},
    { fetch: async (...args) => {
      calls.push(args);
      return { ok: true, status: 201, json: async () => payload };
    }},
  );
  const input = { address: 'Rua Teste, 10', situationType: 'possible_focus', description: 'Teste controlado', latitude: -9.75, longitude: -36.66 };
  const created = await occurrence.createOccurrence(input);
  assert.equal(created.id, 'occ-real-id');
  assert.equal(calls[0][0], '/api/occurrences');
  assert.equal(calls[0][1].headers.Authorization, 'Bearer authenticated-agent');
  assert.equal(JSON.parse(calls[0][1].body).latitude, -9.75);
  payload = {};
  await assert.rejects(() => occurrence.createOccurrence(input), /confirmar o registro/);
  payload = null;
  await assert.rejects(() => occurrence.createOccurrence(input), /confirmar o registro/);
});

test('fix(agent): map coordinates accept real positions and reject invalid ones', () => {
  const { hasValidCoordinates } = load('src/utils/map-coordinates.ts');
  assert.equal(hasValidCoordinates({ latitude: -9.75, longitude: -36.66 }), true);
  assert.equal(hasValidCoordinates({ latitude: 0, longitude: 0 }), false);
  assert.equal(hasValidCoordinates({ latitude: null, longitude: -36.66 }), false);
  assert.equal(hasValidCoordinates({ latitude: 91, longitude: 0 }), false);
  assert.equal(hasValidCoordinates({ latitude: NaN, longitude: -36.66 }), false);
  assert.equal(hasValidCoordinates({ latitude: -9.75, longitude: 181 }), false);
});
