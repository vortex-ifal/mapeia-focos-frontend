"use client";

import { getAuthSession, getAuthToken, hasActiveAgentSession } from "@/controllers/auth.controller";
import {
  listPendingDrafts, markDraftSynced, listQueuedInspections, readDraftOffline,
  removeQueuedInspection, updateQueuedInspection, type OfflineInspection,
} from "@/services/offline/agent-offline.db";
import { buildApiUrl } from "@/services/api/api.config";

/**
 * The published API does not yet document a durable idempotency key or a
 * client-supplied inspection timestamp. Disable final POST retries until
 * the backend contract supports both: avoiding duplicates takes priority.
 */
export const BACKEND_SUPPORTS_OFFLINE_SUBMISSION = false;

export type SyncState = { online: boolean; pending: number; needsReview: number; syncing: boolean };
export const SYNC_STATE_EVENT = "mapeia-offline-sync-state";
let active = false;

export async function currentSyncState(): Promise<SyncState> {
  const agentId = getAuthSession()?.id;
  const jobs = agentId ? await listQueuedInspections(agentId) : [];
  const drafts = agentId ? await listPendingDrafts(agentId) : [];
  return {
    online: typeof navigator !== "undefined" ? navigator.onLine : true,
    pending: jobs.filter(job => job.status === "pending").length + drafts.length,
    needsReview: jobs.filter(job => job.status === "needs-review").length,
    syncing: active,
  };
}
async function signalStatus() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SYNC_STATE_EVENT));
}
export async function syncPendingInspections() {
  if (active || typeof navigator === "undefined" || !navigator.onLine || !hasActiveAgentSession()) {
    await signalStatus();
    return;
  }
  const agentId = getAuthSession()?.id;
  const token = getAuthToken();
  if (!agentId || !token) return;
  active = true;
  await signalStatus();
  try {
    // PUT of an agent's active draft is safe to retry; the same draft is updated.
    const drafts = await listPendingDrafts(agentId);
    for (const {occurrenceId,draft} of drafts) {
      try {
        const response = await fetch(buildApiUrl(`occurrences/${encodeURIComponent(occurrenceId)}/inspections/draft`),{
          method:"PUT",
          headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json",Accept:"application/json"},
          body:JSON.stringify({
            condition:draft.condition?.trim() || undefined,
            actionsTaken:draft.actionsTaken?.trim() || undefined,
            notes:draft.notes?.trim() || undefined,
          }),
        });
        if (response.ok) await markDraftSynced(agentId,occurrenceId,draft);
        else if (response.status===401 || response.status===403) break;
      } catch {
        break;
      }
    }

    // Never auto-submit a completed inspection without backend idempotency.
    if (!BACKEND_SUPPORTS_OFFLINE_SUBMISSION) return;

    const jobs = await listQueuedInspections(agentId);
    for (const job of jobs) {
      if (job.status !== "pending") continue;
      const request = {
        condition:job.draft.condition,
        actionsTaken:job.draft.actionsTaken,
        notes:job.draft.notes,
        result:job.draft.outcome,
        clientRequestId:job.id,
        performedAt:job.performedAt,
      };
      try {
        const response=await fetch(buildApiUrl(`occurrences/${encodeURIComponent(job.occurrenceId)}/inspections`),{
          method:"POST",
          headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json",Accept:"application/json"},
          body:JSON.stringify(request),
        });
        if(response.ok) await removeQueuedInspection(job);
        else {
          if(response.status===401 || response.status===403) break;
          await updateQueuedInspection({...job,status:"needs-review",attempts:job.attempts+1,lastError:`HTTP ${response.status}`});
          break;
        }
      } catch {
        await updateQueuedInspection({...job,status:"needs-review",attempts:job.attempts+1,lastError:"Confirmação indisponível; confira no servidor antes de reenviar."});
        break;
      }
    }
  } finally {
    active=false;
    await signalStatus();
  }
}
export async function registerSyncRequest() {
  if(typeof navigator==="undefined" || !("serviceWorker" in navigator))return;
  const registration=await navigator.serviceWorker.ready;
  if("sync" in registration) {
    try {
      await (registration as ServiceWorkerRegistration & {sync:{register:(tag:string)=>Promise<void>}}).sync.register("mapeia-agent-inspections");
    } catch { /* Fallback: online/visibility retry while the app is open. */ }
  }
}
export async function queuedWorkStatus():Promise<OfflineInspection[]> {
  const id=getAuthSession()?.id;
  return id?listQueuedInspections(id):[];
}
export async function getSavedDraft(occurrenceId:string){
  const id=getAuthSession()?.id;
  return id?readDraftOffline(id,occurrenceId):null;
}
export function startOfflineSyncListener(){
  if(typeof window==="undefined")return ()=>{};
  const run=()=>{void syncPendingInspections();};
  window.addEventListener("online",run);
  window.addEventListener("focus",run);
  const onMessage=(e:MessageEvent)=>{
    if(e.data?.type==="MAPEIA_SYNC_REQUEST")run();
  };
  navigator.serviceWorker?.addEventListener("message",onMessage);
  void signalStatus();
  return ()=>{
    window.removeEventListener("online",run);
    window.removeEventListener("focus",run);
    navigator.serviceWorker?.removeEventListener("message",onMessage);
  };
}
