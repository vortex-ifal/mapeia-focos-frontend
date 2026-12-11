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

export type OfflineDraftInput = Omit<InspectionDraft, "outcome"> & {
  outcome?: InspectionDraft["outcome"];
};

type Stored = { key: string; value: unknown };

function dispatchOfflineChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OFFLINE_CHANGE_EVENT));
  }
}

async function transaction<T>(
  mode: IDBTransactionMode,
  operation: (
    store: IDBObjectStore,
    done: (result: T) => void,
    fail: (reason: Error) => void,
  ) => void,
): Promise<T> {
  if (typeof indexedDB === "undefined") {
    throw new Error("IndexedDB indisponível");
  }

  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Erro ao abrir IndexedDB"));
  });

  return new Promise<T>((resolve, reject) => {
    const tx = database.transaction(STORE, mode);
    let value: T;
    let complete = false;

    tx.oncomplete = () => {
      database.close();
      if (complete) resolve(value);
    };
    tx.onerror = () => {
      database.close();
      reject(tx.error ?? new Error("Erro ao salvar offline"));
    };
    tx.onabort = () => {
      database.close();
      reject(tx.error ?? new Error("Transação interrompida"));
    };

    operation(
      tx.objectStore(STORE),
      (result) => {
        value = result;
        complete = true;
      },
      reject,
    );
  });
}

export async function putOffline(key: string, value: unknown): Promise<void> {
  await transaction<void>("readwrite", (store, done, fail) => {
    const request = store.put({ key, value });
    request.onsuccess = () => done(undefined);
    request.onerror = () => fail(request.error ?? new Error("Falha na gravação"));
  });
  dispatchOfflineChange();
}

export function readOffline<T>(key: string): Promise<T | null> {
  return transaction<T | null>("readonly", (store, done, fail) => {
    const request = store.get(key);
    request.onsuccess = () =>
      done(((request.result as Stored | undefined)?.value as T) ?? null);
    request.onerror = () => fail(request.error ?? new Error("Falha na leitura"));
  });
}

export async function removeOffline(key: string): Promise<void> {
  await transaction<void>("readwrite", (store, done, fail) => {
    const request = store.delete(key);
    request.onsuccess = () => done(undefined);
    request.onerror = () => fail(request.error ?? new Error("Falha na exclusão"));
  });
  dispatchOfflineChange();
}

export function listOffline<T>(prefix: string): Promise<T[]> {
  return transaction<T[]>("readonly", (store, done, fail) => {
    const items: T[] = [];
    const range =
      typeof IDBKeyRange !== "undefined"
        ? IDBKeyRange.bound(prefix, `${prefix}\uffff`)
        : undefined;
    const request = store.openCursor(range);
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) {
        done(items);
        return;
      }
      const record = cursor.value as Stored;
      if (record.key.startsWith(prefix)) {
        items.push(record.value as T);
      }
      cursor.continue();
    };
    request.onerror = () => fail(request.error ?? new Error("Falha na listagem"));
  });
}

export const cacheWorklist = (
  agentId: string,
  list: AgentWorkOccurrenceApiItem[],
) => putOffline(`worklist:${agentId}`, list);

export const readWorklist = (agentId: string) =>
  readOffline<AgentWorkOccurrenceApiItem[]>(`worklist:${agentId}`);

export async function saveDraftOffline(
  agentId: string,
  id: string,
  draft: OfflineDraftInput,
): Promise<InspectionDraft> {
  const draftKey = `draft:${agentId}:${id}`;
  const pendingKey = `draft-pending:${agentId}:${id}`;

  const savedDraft = await transaction<InspectionDraft>(
    "readwrite",
    (store, done, fail) => {
      const writeDraft = (merged: InspectionDraft) => {
        const putDraft = store.put({ key: draftKey, value: merged });
        putDraft.onerror = () =>
          fail(putDraft.error ?? new Error("Falha ao salvar rascunho offline"));

        const putPending = store.put({
          key: pendingKey,
          value: { occurrenceId: id, draft: merged },
        });
        putPending.onsuccess = () => done(merged);
        putPending.onerror = () =>
          fail(
            putPending.error ??
              new Error("Falha ao enfileirar rascunho offline"),
          );
      };

      // Preserve previously selected outcome/media when registration step updates text fields.
      if (draft.outcome === undefined || draft.media === undefined) {
        const readRequest = store.get(draftKey);
        readRequest.onsuccess = () => {
          const existing = (readRequest.result as Stored | undefined)?.value as
            | InspectionDraft
            | undefined;
          const merged: InspectionDraft = {
            condition: draft.condition,
            actionsTaken: draft.actionsTaken,
            notes: draft.notes,
            outcome:
              draft.outcome !== undefined
                ? draft.outcome
                : (existing?.outcome ?? null),
            ...(draft.media !== undefined
              ? { media: draft.media }
              : existing?.media !== undefined
                ? { media: existing.media }
                : {}),
          };
          writeDraft(merged);
        };
        readRequest.onerror = () =>
          fail(
            readRequest.error ?? new Error("Falha ao ler rascunho existente"),
          );
        return;
      }

      writeDraft(draft as InspectionDraft);
    },
  );

  dispatchOfflineChange();
  return savedDraft;
}

export async function markDraftSynced(
  agentId: string,
  id: string,
  confirmed?: InspectionDraft,
): Promise<void> {
  const key = `draft-pending:${agentId}:${id}`;
  if (!confirmed) {
    await removeOffline(key);
    return;
  }

  await transaction<void>("readwrite", (store, done, fail) => {
    const read = store.get(key);
    read.onsuccess = () => {
      const pending = (read.result as Stored | undefined)?.value as
        | { draft: InspectionDraft }
        | undefined;
      // Do not clear a newer edit while an older request finishes.
      if (
        !pending ||
        JSON.stringify(pending.draft) !== JSON.stringify(confirmed)
      ) {
        done(undefined);
        return;
      }
      const deletion = store.delete(key);
      deletion.onsuccess = () => done(undefined);
      deletion.onerror = () =>
        fail(deletion.error ?? new Error("Erro ao confirmar rascunho"));
    };
    read.onerror = () =>
      fail(read.error ?? new Error("Erro ao conferir rascunho"));
  });

  dispatchOfflineChange();
}

export const listPendingDrafts = (agentId: string) =>
  listOffline<{ occurrenceId: string; draft: InspectionDraft }>(
    `draft-pending:${agentId}:`,
  );

export const readDraftOffline = (agentId: string, id: string) =>
  readOffline<InspectionDraft>(`draft:${agentId}:${id}`);

export async function deleteDraftOffline(
  agentId: string,
  id: string,
): Promise<void> {
  await removeOffline(`draft:${agentId}:${id}`);
  await markDraftSynced(agentId, id);
}

export const listDraftsOffline = (agentId: string) =>
  listOffline<InspectionDraft>(`draft:${agentId}:`);

export function listDraftEntries(
  agentId: string,
): Promise<{ occurrenceId: string; draft: InspectionDraft }[]> {
  return transaction<{ occurrenceId: string; draft: InspectionDraft }[]>(
    "readonly",
    (store, done, fail) => {
      const result: { occurrenceId: string; draft: InspectionDraft }[] = [];
      const prefix = `draft:${agentId}:`;
      const range =
        typeof IDBKeyRange !== "undefined"
          ? IDBKeyRange.bound(prefix, `${prefix}\uffff`)
          : undefined;
      const request = store.openCursor(range);
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) {
          done(result);
          return;
        }
        const record = cursor.value as Stored;
        if (record.key.startsWith(prefix)) {
          result.push({
            occurrenceId: record.key.slice(prefix.length),
            draft: record.value as InspectionDraft,
          });
        }
        cursor.continue();
      };
      request.onerror = () =>
        fail(request.error ?? new Error("Falha ao listar vistorias locais"));
    },
  );
}

export async function enqueueInspection(
  agentId: string,
  occurrenceId: string,
  draft: InspectionDraft,
): Promise<OfflineInspection> {
  const existing = (await listQueuedInspections(agentId)).find(
    (job) => job.occurrenceId === occurrenceId,
  );
  if (existing) {
    return existing; // One stable client request ID per occurrence.
  }

  const id = crypto.randomUUID();
  const item: OfflineInspection = {
    id,
    agentId,
    occurrenceId,
    draft,
    performedAt: new Date().toISOString(),
    status: "pending",
    attempts: 0,
  };
  await putOffline(`queue:${agentId}:${id}`, item);
  await markDraftSynced(agentId, occurrenceId);
  return item;
}

export const listQueuedInspections = (agentId: string) =>
  listOffline<OfflineInspection>(`queue:${agentId}:`);

export const updateQueuedInspection = (job: OfflineInspection) =>
  putOffline(`queue:${job.agentId}:${job.id}`, job);

export const removeQueuedInspection = (job: OfflineInspection) =>
  removeOffline(`queue:${job.agentId}:${job.id}`);
