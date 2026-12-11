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


test('fix(agent): detail requests fresh signed evidence URLs', async () => {
  let count = 0;
  const requested = [];
  const detail = load('src/services/api/occurrence-details.service.ts', {
    '@/services/api/api.config': {
      buildApiUrl: (p) => '/api/' + p,
      getAuthHeaders: (headers) => ({ ...headers, Authorization: 'Bearer authenticated-agent' }),
    },
    '@/controllers/auth.controller': { getAuthSession: () => null },
    '@/services/offline/agent-offline.db': {
      putOffline: async () => {}, readOffline: async () => null, readWorklist: async () => [],
    },
    zod: require('zod'),
  }, {
    fetch: async (url, options) => {
      requested.push({ url, options });
      count += 1;
      return { ok: true, json: async () => ({
        id: 'occ-1', protocol: 'AB123', address: 'Rua Teste',
        description: 'Teste', situationType: null,
        latitude: -9.75, longitude: -36.66,
        createdAt: '2026-12-11T00:00:00Z', updatedAt: '2026-12-11T00:00:00Z',
        status: { key: 'accepted', name: 'Validada' },
        priority: 'high', isArchived: false, archivedAt: null, assignedAgent: null,
        media: [{ id: 'photo-1', url: 'https://example.invalid/image.jpg?signature=' + count, type: 'photo' }],
      }) };
    },
  });
  const first = await detail.getOccurrenceDetails('occ-1');
  const refreshed = await detail.getOccurrenceDetails('occ-1');
  assert.equal(requested[0].url, '/api/occurrences/occ-1');
  assert.equal(requested[0].options.cache, 'no-store');
  assert.equal(requested[1].options.cache, 'no-store');
  assert.notEqual(first.media[0].url, refreshed.media[0].url, 'Refetch uses newly signed URL');
});
