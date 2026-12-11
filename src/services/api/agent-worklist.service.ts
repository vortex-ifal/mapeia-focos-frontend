import { z } from "zod";

import { buildApiUrl, getAuthHeaders } from "@/services/api/api.config";
import type { AgentWorkOccurrenceApiItem } from "@/types/agent-priorities";
import { getAuthSession } from "@/controllers/auth.controller";
import { cacheWorklist, readWorklist } from "@/services/offline/agent-offline.db";

const operationalStatusSchema = z.object({
  key: z.string(),
  name: z.string(),
});

const operationalPrioritySchema = z.enum(["low", "medium", "high"]);

const agentOccurrenceSchema = z.object({
  id: z.string(),
  protocol: z.string(),
  address: z.string(),
  description: z.string(),

  situationType: z.string().nullable(),

  latitude: z.number().nullable(),

  longitude: z.number().nullable(),

  createdAt: z.string(),
  updatedAt: z.string(),

  status: operationalStatusSchema,

  priority: operationalPrioritySchema.nullable(),
});

const agentWorklistSchema = z.array(agentOccurrenceSchema);

async function getErrorMessage(
  response: Response,
  fallbackMessage: string,
): Promise<string> {
  try {
    const data = await response.json();

    if (data?.message) {
      return Array.isArray(data.message)
        ? data.message.join(", ")
        : String(data.message);
    }
  } catch {
    // The response body may be empty or invalid JSON.
  }

  return fallbackMessage;
}

export async function getAgentWorklist(): Promise<
  AgentWorkOccurrenceApiItem[]
> {
  const endpoint = buildApiUrl("agents/occurrences");

  const agentId = getAuthSession()?.id;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "GET",
      headers: getAuthHeaders({ Accept: "application/json" }),
      cache: "no-store",
    });
  } catch (error) {
    if (!agentId) throw error;
    const cached = await readWorklist(agentId);
    if (cached) return cached;
    throw error;
  }

  if (!response.ok) {
    throw new Error(
      await getErrorMessage(
        response,
        "Não foi possível carregar as prioridades do dia.",
      ),
    );
  }

  let responseData: unknown;

  try {
    responseData = await response.json();
  } catch {
    throw new Error("Não foi possível carregar as informações. Tente novamente.");
  }

  const parsed = agentWorklistSchema.safeParse(responseData);

  if (!parsed.success) {
    throw new Error("Não foi possível carregar as prioridades. Tente novamente.");
  }

  if (agentId) {
    try { await cacheWorklist(agentId, parsed.data); }
    catch { /* Online data remains available if IndexedDB is blocked. */ }
  }
  if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
    const paths=parsed.data.flatMap(item=>{
      const base=`/dia-em-campo/ocorrencias/${encodeURIComponent(item.id)}`;
      return [base,`${base}/vistoria`,`${base}/desfecho`];
    });
    void navigator.serviceWorker.ready.then(registration=>{
      registration.active?.postMessage({type:"CACHE_AGENT_ROUTES",paths});
    }).catch(()=>{});
  }
  return parsed.data;
}