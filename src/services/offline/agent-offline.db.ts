import type { AgentWorkOccurrenceApiItem } from "@/types/agent-priorities";
import type { InspectionDraft } from "@/controllers/agent/inspection-outcome.controller";

const DB_NAME = "mapeia-agent-offline-v1";
const STORE = "records";
export const OFFLINE_CHANGE_EVENT = "mapeia-offline-change";

export type OfflineInspection = {
  id: string;
  agentId: string;
  occurrenceId: string;
  draft: InspectionDraft;
  performedAt: string;
  status: "pending" | "needs-review";
  attempts: number;
  lastError?: string;
};
type Stored = { key: string; value: unknown };

async function transaction<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore, done: (result:T)=>void, fail:(reason:Error)=>void)=>void):Promise<T>{
  if(typeof indexedDB==="undefined") throw new Error("IndexedDB indisponível");
  const database=await new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>{
      if(!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE,{keyPath:"key"});
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error??new Error("Erro ao abrir IndexedDB"));
  });
  return new Promise<T>((resolve,reject)=>{
    const tx=database.transaction(STORE,mode);
    let value:T;
    let complete=false;
    tx.oncomplete=()=>{database.close();if(complete)resolve(value);};
    tx.onerror=()=>{database.close();reject(tx.error??new Error("Erro ao salvar offline"));};
    tx.onabort=()=>{database.close();reject(tx.error??new Error("Transação interrompida"));};
    operation(tx.objectStore(STORE),(result)=>{value=result;complete=true;},reject);
  });
}
export async function putOffline(key:string,value:unknown):Promise<void>{
  await transaction<void>("readwrite",(store,done,fail)=>{
    const request=store.put({key,value});
    request.onsuccess=()=>done(undefined);
    request.onerror=()=>fail(request.error??new Error("Falha na gravação"));
  });
  if(typeof window!=="undefined")window.dispatchEvent(new Event(OFFLINE_CHANGE_EVENT));
}
export function readOffline<T>(key:string):Promise<T|null>{
  return transaction<T|null>("readonly",(store,done,fail)=>{
    const request=store.get(key);
    request.onsuccess=()=>done((request.result as Stored|undefined)?.value as T??null);
    request.onerror=()=>fail(request.error??new Error("Falha na leitura"));
  });
}
export async function removeOffline(key:string):Promise<void>{
  await transaction<void>("readwrite",(store,done,fail)=>{
    const request=store.delete(key);
    request.onsuccess=()=>done(undefined);
    request.onerror=()=>fail(request.error??new Error("Falha na exclusão"));
  });
  if(typeof window!=="undefined")window.dispatchEvent(new Event(OFFLINE_CHANGE_EVENT));
}
export function listOffline<T>(prefix:string):Promise<T[]>{
  return transaction<T[]>("readonly",(store,done,fail)=>{
    const items:T[]=[];
    const request=store.openCursor();
    request.onsuccess=()=>{
      const cursor=request.result;
      if(!cursor){done(items);return;}
      const record=cursor.value as Stored;
      if(record.key.startsWith(prefix))items.push(record.value as T);
      cursor.continue();
    };
    request.onerror=()=>fail(request.error??new Error("Falha na listagem"));
  });
}
export const cacheWorklist=(agentId:string,list:AgentWorkOccurrenceApiItem[])=>putOffline(`worklist:${agentId}`,list);
export const readWorklist=(agentId:string)=>readOffline<AgentWorkOccurrenceApiItem[]>(`worklist:${agentId}`);
export async function saveDraftOffline(agentId:string,id:string,draft:InspectionDraft){
  await putOffline(`draft:${agentId}:${id}`,draft);
  await putOffline(`draft-pending:${agentId}:${id}`,{occurrenceId:id,draft});
}
export async function markDraftSynced(agentId:string,id:string,confirmed?:InspectionDraft){
  const key=`draft-pending:${agentId}:${id}`;
  if(!confirmed){await removeOffline(key);return;}
  await transaction<void>("readwrite",(store,done,fail)=>{
    const read=store.get(key);
    read.onsuccess=()=>{
      const pending=(read.result as Stored|undefined)?.value as {draft:InspectionDraft}|undefined;
      // Do not clear a newer edit while an older request finishes.
      if(!pending || JSON.stringify(pending.draft)!==JSON.stringify(confirmed)){
        done(undefined);
        return;
      }
      const deletion=store.delete(key);
      deletion.onsuccess=()=>done(undefined);
      deletion.onerror=()=>fail(deletion.error??new Error("Erro ao confirmar rascunho"));
    };
    read.onerror=()=>fail(read.error??new Error("Erro ao conferir rascunho"));
  });
  if(typeof window!=="undefined")window.dispatchEvent(new Event(OFFLINE_CHANGE_EVENT));
}
export const listPendingDrafts=(agentId:string)=>
  listOffline<{occurrenceId:string;draft:InspectionDraft}>(`draft-pending:${agentId}:`);
export const readDraftOffline=(agentId:string,id:string)=>readOffline<InspectionDraft>(`draft:${agentId}:${id}`);
export async function deleteDraftOffline(agentId:string,id:string){
  await removeOffline(`draft:${agentId}:${id}`);
  await markDraftSynced(agentId,id);
}
export const listDraftsOffline=(agentId:string)=>listOffline<InspectionDraft>(`draft:${agentId}:`);
export function listDraftEntries(agentId:string):Promise<{occurrenceId:string;draft:InspectionDraft}[]>{
  return transaction<{occurrenceId:string;draft:InspectionDraft}[]>("readonly",(store,done,fail)=>{
    const result:{occurrenceId:string;draft:InspectionDraft}[]=[];
    const prefix=`draft:${agentId}:`;
    const request=store.openCursor();
    request.onsuccess=()=>{
      const cursor=request.result;
      if(!cursor){done(result);return;}
      const record=cursor.value as Stored;
      if(record.key.startsWith(prefix))result.push({
        occurrenceId:record.key.slice(prefix.length),
        draft:record.value as InspectionDraft,
      });
      cursor.continue();
    };
    request.onerror=()=>fail(request.error??new Error("Falha ao listar vistorias locais"));
  });
}
export async function enqueueInspection(agentId:string,occurrenceId:string,draft:InspectionDraft){
  const existing = (await listQueuedInspections(agentId)).find(job=>job.occurrenceId===occurrenceId);
  if(existing) return existing; // One stable client request ID per occurrence.
  const id=crypto.randomUUID();
  const item:OfflineInspection={id,agentId,occurrenceId,draft,performedAt:new Date().toISOString(),status:"pending",attempts:0};
  await putOffline(`queue:${agentId}:${id}`,item);
  return item;
}
export const listQueuedInspections=(agentId:string)=>listOffline<OfflineInspection>(`queue:${agentId}:`);
export const updateQueuedInspection=(job:OfflineInspection)=>putOffline(`queue:${job.agentId}:${job.id}`,job);
export const removeQueuedInspection=(job:OfflineInspection)=>removeOffline(`queue:${job.agentId}:${job.id}`);
