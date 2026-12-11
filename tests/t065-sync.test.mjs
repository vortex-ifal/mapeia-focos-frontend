import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require=createRequire(path.join(project,'package.json'));
const ts=require('typescript');
const {indexedDB,IDBKeyRange}=require('fake-indexeddb');
const globals={
 indexedDB, IDBKeyRange, crypto:globalThis.crypto,
 navigator:{onLine:true,serviceWorker:null},
 window:{dispatchEvent(){}}, sessionStorage:{removeItem(){}},
 Event:class Event{constructor(type){this.type=type}},
 CustomEvent:class CustomEvent{constructor(type,options){this.type=type;this.detail=options?.detail}},
};
const session={id:'agent-t065-test',role:'agent',token:'test-token',name:'Agent Test'};
const auth={
 getAuthSession:()=>session,
 getAuthToken:()=>session.token,
 hasActiveAgentSession:()=>true,
};
const saved=[];
let unavailable=false, lossOnce=false, networkResponse=201;
globals.fetch=async (_url,init)=>{
 if(!globals.navigator.onLine || unavailable)throw new Error('offline');
 const payload=JSON.parse(init.body);
 if(init.method==='PUT')return {ok:true,status:200};
 if(init.method!=='POST')throw new Error('unexpected method');
 assert.ok(payload.clientRequestId && payload.performedAt);
 assert.equal(payload.result,'focus_eliminated');
 const existing=saved.find(x=>x.clientRequestId===payload.clientRequestId);
 if(!existing)saved.push(payload);
 else assert.deepEqual(existing,payload,'Replay must preserve payload and UUID');
 if(lossOnce){lossOnce=false;throw new Error('response lost AFTER database commit');}
 return {ok:networkResponse>=200&&networkResponse<300,status:networkResponse};
};
function load(file,cache=new Map()){
 if(cache.has(file))return cache.get(file);
 const text=fs.readFileSync(path.join(project,file),'utf8');
 const out=ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const loadedModule={exports:{}};cache.set(file,loadedModule.exports);
 const mockRequire=(name)=>{
  if(name==='@/controllers/auth.controller')return auth;
  if(name==='@/controllers/agent/inspection.controller')return {clearLocalInspectionDraft(){}};
  if(name==='@/controllers/agent/inspection-outcome.controller')return {inspectionDraftKey:(id,agent)=>id+agent};
  if(name==='@/services/api/api.config')return {buildApiUrl:x=>'/api/'+x};
  if(name==='@/services/offline/agent-offline.db')return load('src/services/offline/agent-offline.db.ts',cache);
  throw new Error('unexpected module: '+name);
 };
 const context=vm.createContext({...globals,module:loadedModule,exports:loadedModule.exports,require:mockRequire,console,URL,Date,JSON,Promise,setTimeout,clearTimeout,Buffer});
 vm.runInContext(out,context,{filename:file});
 return loadedModule.exports;
}
test('T065: IndexedDB persistence and idempotent POST replay after network loss', async () => {
const draft={condition:'Foco encontrado',actionsTaken:'Criadouros eliminados',notes:'Orientação dada',outcome:'focus_eliminated'};
const db=load('src/services/offline/agent-offline.db.ts');
const sync=load('src/services/offline/inspection-sync.ts');
await db.saveDraftOffline(session.id,'occ-persisted',draft);
assert.deepEqual(JSON.parse(JSON.stringify(await db.readDraftOffline(session.id,'occ-persisted'))),draft,'Draft survives reopen');
const job=await db.enqueueInspection(session.id,'occ-persisted',draft);
assert.equal((await db.enqueueInspection(session.id,'occ-persisted',draft)).id,job.id,'Stable UUID for duplicate local submit');
assert.equal((await db.listQueuedInspections(session.id)).length,1);
globals.navigator.onLine=false;
await sync.syncPendingInspections();
assert.equal((await db.listQueuedInspections(session.id)).length,1,'Queue survives no internet');
globals.navigator.onLine=true;
lossOnce=true;
await sync.syncPendingInspections();
assert.equal(saved.length,1,'Server committed before response loss');
assert.equal((await db.listQueuedInspections(session.id)).length,1,'Loss must NOT remove queue');
const reloaded=new Map();
const newDb=load('src/services/offline/agent-offline.db.ts',reloaded);
const newSync=load('src/services/offline/inspection-sync.ts',reloaded);
assert.equal((await newDb.listQueuedInspections(session.id))[0].id,job.id,'App reopen preserves UUID');
await newSync.syncPendingInspections();
assert.equal(saved.length,1,'Replay does not duplicate server record');
assert.equal((await newDb.listQueuedInspections(session.id)).length,0,'Queue removes only after success');
assert.equal((await newDb.listPendingDrafts(session.id)).length,0,'Pending drafts cleared after success');
assert.equal(await newDb.readDraftOffline(session.id,'occ-persisted'),null,'Draft cleared after confirmation');
await newDb.enqueueInspection(session.id,'occ-error',draft);
networkResponse=409;
await newSync.syncPendingInspections();
const afterConflict=(await newDb.listQueuedInspections(session.id))[0];
assert.equal(afterConflict.status,'needs-review','Conflict requires review');
assert.equal(afterConflict.attempts,1,'First conflict increments attempts once');

// Automatic sync must not keep retrying needs-review jobs indefinitely.
await newSync.syncPendingInspections();
const afterAutoRetry=(await newDb.listQueuedInspections(session.id))[0];
assert.equal(afterAutoRetry.attempts,1,'Automatic sync skips needs-review jobs');

// Explicit manual retry (includeNeedsReview) retries and clears on success.
networkResponse=201;
await newSync.syncPendingInspections({includeNeedsReview:true});
assert.equal((await newDb.listQueuedInspections(session.id)).length,0,'Explicit retry clears resolved job');

// Partial registration draft save must preserve previously selected outcome.
await newDb.saveDraftOffline(session.id,'occ-preserve',{...draft,outcome:'larvicide_applied'});
await newDb.saveDraftOffline(session.id,'occ-preserve',{condition:'Atualizada',actionsTaken:draft.actionsTaken,notes:draft.notes});
const preserved=await newDb.readDraftOffline(session.id,'occ-preserve');
assert.equal(preserved.outcome,'larvicide_applied','Registration save preserves existing outcome');
assert.equal(preserved.condition,'Atualizada','Registration save updates text fields');

// Enqueuing removes draft-pending so currentSyncState does not double-count.
await newDb.enqueueInspection(session.id,'occ-preserve',preserved);
const syncState=await newSync.currentSyncState();
assert.equal(syncState.pending,1,'Queued occurrence is counted once in pending state');
});