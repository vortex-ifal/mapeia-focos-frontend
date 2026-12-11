"use client";

import {
  getAuthSession,
  getAuthToken,
  hasActiveAgentSession,
} from "@/controllers/auth.controller";
import {
  deleteDraftOffline,
  listPendingDrafts,
  listQueuedInspections,
  markDraftSynced,
  readDraftOffline,
  removeQueuedInspection,
  updateQueuedInspection,
  type OfflineInspection,
} from "@/services/offline/agent-offline.db";
import { buildApiUrl } from "@/services/api/api.config";
import { clearLocalInspectionDraft } from "@/controllers/agent/inspection.controller";
import { inspectionDraftKey } from "@/controllers/agent/inspection-outcome.controller";

/** The backend deduplicates submissions by clientRequestId and records performedAt. */
export const BACKEND_SUPPORTS_OFFLINE_SUBMISSION = true;

export type SyncState = {
  online: boolean;
  pending: number;
  needsReview: number;
  syncing: boolean;
};

export type SyncPendingOptions = {
  includeNeedsReview?: boolean;
};

export const SYNC_STATE_EVENT = "mapeia-offline-sync-state";
let active = false;

export async function currentSyncState(): Promise<SyncState> {
  const agentId = getAuthSession()?.id;
  const jobs = agentId ? await listQueuedInspections(agentId) : [];
  const drafts = agentId ? await listPendingDrafts(agentId) : [];
  const queuedOccurrenceIds = new Set(jobs.map((job) => job.occurrenceId));
  const pendingDraftsCount = drafts.filter(
    (entry) => !queuedOccurrenceIds.has(entry.occurrenceId),
  ).length;

  return {
    online: typeof navigator !== "undefined" ? navigator.onLine : true,
    pending:
      jobs.filter((job) => job.status === "pending").length + pendingDraftsCount,
    needsReview: jobs.filter((job) => job.status === "needs-review").length,
    syncing: active,
  };
}

async function signalStatus(): Promise<void> {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SYNC_STATE_EVENT));
  }
}

export async function syncPendingInspections(
  options: SyncPendingOptions = {},
): Promise<void> {
  if (
    active ||
    typeof navigator === "undefined" ||
    !navigator.onLine ||
    !hasActiveAgentSession()
  ) {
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
    const queuedJobs = await listQueuedInspections(agentId);

    for (const { occurrenceId, draft } of drafts) {
      if (queuedJobs.some((job) => job.occurrenceId === occurrenceId)) {
        continue;
      }

      try {
        const response = await fetch(
          buildApiUrl(
            `occurrences/${encodeURIComponent(occurrenceId)}/inspections/draft`,
          ),
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              condition: draft.condition?.trim() || undefined,
              actionsTaken: draft.actionsTaken?.trim() || undefined,
              notes: draft.notes?.trim() || undefined,
            }),
          },
        );
        if (response.ok) {
          await markDraftSynced(agentId, occurrenceId, draft);
        } else if (response.status === 401 || response.status === 403) {
          break;
        }
      } catch {
        break;
      }
    }

    if (!BACKEND_SUPPORTS_OFFLINE_SUBMISSION) return;

    const includeNeedsReview = options.includeNeedsReview === true;

    for (const job of queuedJobs) {
      if (
        job.status !== "pending" &&
        !(includeNeedsReview && job.status === "needs-review")
      ) {
        continue;
      }

      const request = {
        condition: job.draft.condition.trim(),
        actionsTaken: job.draft.actionsTaken.trim(),
        notes: job.draft.notes.trim(),
        result: job.draft.outcome,
        clientRequestId: job.id,
        performedAt: job.performedAt,
      };

      try {
        const response = await fetch(
          buildApiUrl(
            `occurrences/${encodeURIComponent(job.occurrenceId)}/inspections`,
          ),
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify(request),
          },
        );

        if (response.ok) {
          // Server has confirmed the idempotent completion; retain queue until
          // local cleanup succeeds, so a crash will safely retry the same UUID.
          await deleteDraftOffline(agentId, job.occurrenceId);
          await removeQueuedInspection(job);
          clearLocalInspectionDraft(job.occurrenceId);
          try {
            sessionStorage.removeItem(
              inspectionDraftKey(job.occurrenceId, agentId),
            );
          } catch {
            // Another session can still recover from IndexedDB.
          }
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("mapeia-inspection-synced", {
                detail: { occurrenceId: job.occurrenceId },
              }),
            );
          }
          continue;
        }

        if (response.status === 401 || response.status === 403) {
          break;
        }

        if (
          response.status === 400 ||
          response.status === 404 ||
          response.status === 409 ||
          response.status === 422
        ) {
          await updateQueuedInspection({
            ...job,
            status: "needs-review",
            attempts: job.attempts + 1,
            lastError: `HTTP ${response.status}: revisão necessária.`,
          });
          continue;
        }

        // Network/server errors are retriable with the same UUID.
        await updateQueuedInspection({
          ...job,
          status: "pending",
          attempts: job.attempts + 1,
          lastError: `HTTP ${response.status}: nova tentativa ao reconectar.`,
        });
        break;
      } catch {
        // The backend handles replays for a request whose response was lost.
        await updateQueuedInspection({
          ...job,
          status: "pending",
          attempts: job.attempts + 1,
          lastError:
            "Sem confirmação: nova tentativa com mesmo identificador.",
        });
        break;
      }
    }
  } finally {
    active = false;
    await signalStatus();
  }
}

export async function registerSyncRequest(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  const registration = await navigator.serviceWorker.ready;
  if ("sync" in registration) {
    try {
      await (
        registration as ServiceWorkerRegistration & {
          sync: { register: (tag: string) => Promise<void> };
        }
      ).sync.register("mapeia-agent-inspections");
    } catch {
      // Fallback: online/visibility retry while the app is open.
    }
  }
}

export async function queuedWorkStatus(): Promise<OfflineInspection[]> {
  const id = getAuthSession()?.id;
  return id ? listQueuedInspections(id) : [];
}

export async function getSavedDraft(occurrenceId: string) {
  const id = getAuthSession()?.id;
  return id ? readDraftOffline(id, occurrenceId) : null;
}

export function startOfflineSyncListener(): () => void {
  if (typeof window === "undefined") return () => {};

  const run = () => {
    void syncPendingInspections();
  };
  const onVisibility = () => {
    if (document.visibilityState === "visible") run();
  };
  const onMessage = (event: MessageEvent) => {
    if (event.data?.type === "MAPEIA_SYNC_REQUEST") run();
  };

  window.addEventListener("online", run);
  window.addEventListener("focus", run);
  window.addEventListener("pageshow", run);
  document.addEventListener("visibilitychange", onVisibility);
  navigator.serviceWorker?.addEventListener("message", onMessage);

  run();
  void signalStatus();

  return () => {
    window.removeEventListener("online", run);
    window.removeEventListener("focus", run);
    window.removeEventListener("pageshow", run);
    document.removeEventListener("visibilitychange", onVisibility);
    navigator.serviceWorker?.removeEventListener("message", onMessage);
  };
}
