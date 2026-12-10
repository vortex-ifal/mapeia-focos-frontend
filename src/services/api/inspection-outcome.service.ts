import { z } from "zod";

import { buildApiUrl, getAuthHeaders } from "@/services/api/api.config";
import type {
  InspectionDraft,
  InspectionOutcome,
} from "@/controllers/agent/inspection-outcome.controller";

const inspectionOutcomeSchema = z.enum([
  "focus_eliminated",
  "larvicide_applied",
  "property_closed",
  "resident_refused",
  "abandoned_property",
  "return_required",
]);

const inspectionApiResponseSchema = z.object({
  id: z.string(),
  occurrenceId: z.string(),
  agentId: z.string(),
  status: z.enum(["draft", "completed"]),
  condition: z.string().nullable(),
  actionsTaken: z.string().nullable(),
  notes: z.string().nullable(),
  result: inspectionOutcomeSchema.nullable(),
  inspectedAt: z.string(),
});

const inspectionApiListResponseSchema = z.array(inspectionApiResponseSchema);

export type InspectionApiResponse = {
  id: string;
  occurrenceId: string;
  agentId: string;
  status: "draft" | "completed";
  condition: string | null;
  actionsTaken: string | null;
  notes: string | null;
  result: InspectionOutcome | null;
  inspectedAt: string;
};

/**
 * Rotas oficiais da T058/T060 (Swagger):
 * GET/PUT  /api/occurrences/{id}/inspections/draft
 * GET/POST /api/occurrences/{id}/inspections
 *
 * buildApiUrl acrescenta /api e evita duplicá-lo quando já existe na base.
 */
function inspectionEndpoints(occurrenceId: string) {
  const inspections = buildApiUrl(
    `occurrences/${encodeURIComponent(occurrenceId)}/inspections`,
  );
  return {
    inspections,
    draft: `${inspections}/draft`,
  };
}

async function extractApiMessage(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (body?.message) {
      return Array.isArray(body.message)
        ? body.message.join(", ")
        : String(body.message);
    }
  } catch {
    // Response body may be empty or non-JSON.
  }

  return null;
}

async function readError(response: Response): Promise<never> {
  if (response.status === 401) {
    throw new Error("Sessão expirada. Entre novamente.");
  }

  const apiMessage = await extractApiMessage(response);
  if (apiMessage) {
    throw new Error(apiMessage);
  }

  if (response.status === 403) {
    throw new Error("A ocorrência não está atribuída a este agente.");
  }
  if (response.status === 404) {
    throw new Error("Ocorrência ou vistoria não encontrada.");
  }
  if (response.status === 409) {
    throw new Error("Esta ocorrência não está disponível para vistoria.");
  }
  throw new Error(
    `Não foi possível processar a vistoria (HTTP ${response.status}).`,
  );
}

async function parseInspectionResponse(
  response: Response,
): Promise<InspectionApiResponse> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("A API retornou uma resposta inválida para a vistoria.");
  }

  const parsed = inspectionApiResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(
      "A API retornou os dados da vistoria em formato inesperado.",
    );
  }

  return parsed.data;
}

async function parseInspectionListResponse(
  response: Response,
): Promise<InspectionApiResponse[]> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("A API retornou uma lista de vistorias inválida.");
  }

  const parsed = inspectionApiListResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(
      "A API retornou a lista de vistorias em formato inesperado.",
    );
  }

  return parsed.data;
}

function inspectionHeaders(json = false): Record<string, string> {
  return getAuthHeaders({
    Accept: "application/json",
    ...(json ? { "Content-Type": "application/json" } : {}),
  });
}

export async function getInspectionDraft(
  occurrenceId: string,
): Promise<InspectionApiResponse | null> {
  const response = await fetch(inspectionEndpoints(occurrenceId).draft, {
    method: "GET",
    headers: inspectionHeaders(),
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) return readError(response);
  return parseInspectionResponse(response);
}

export async function saveInspectionDraft(
  occurrenceId: string,
  draft: InspectionDraft,
): Promise<InspectionApiResponse> {
  const response = await fetch(inspectionEndpoints(occurrenceId).draft, {
    method: "PUT",
    headers: inspectionHeaders(true),
    body: JSON.stringify({
      condition: draft.condition.trim() || undefined,
      actionsTaken: draft.actionsTaken.trim() || undefined,
      notes: draft.notes.trim() || undefined,
    }),
  });
  if (!response.ok) return readError(response);
  return parseInspectionResponse(response);
}

export async function submitInspectionOutcome(
  occurrenceId: string,
  draft: InspectionDraft,
  metadata: {clientRequestId:string;performedAt:string},
): Promise<InspectionApiResponse> {
  if (!draft.outcome) {
    throw new Error("Selecione um desfecho antes de concluir.");
  }
  if (
    !draft.condition.trim() ||
    draft.condition.trim().length > 100 ||
    !draft.actionsTaken.trim()
  ) {
    throw new Error(
      "Informe a condição encontrada (até 100 caracteres) e as ações realizadas.",
    );
  }

  const response = await fetch(inspectionEndpoints(occurrenceId).inspections, {
    method: "POST",
    headers: inspectionHeaders(true),
    body: JSON.stringify({
      condition: draft.condition.trim(),
      actionsTaken: draft.actionsTaken.trim(),
      notes: draft.notes.trim(),
      result: draft.outcome,
      clientRequestId: metadata.clientRequestId,
      performedAt: metadata.performedAt,
    }),
  });
  if (!response.ok) return readError(response);
  return parseInspectionResponse(response);
}

/** Lista as vistorias já registradas para uma ocorrência. */
export async function listOccurrenceInspections(
  occurrenceId: string,
): Promise<InspectionApiResponse[]> {
  const response = await fetch(inspectionEndpoints(occurrenceId).inspections, {
    method: "GET",
    headers: inspectionHeaders(),
    cache: "no-store",
  });
  if (!response.ok) return readError(response);
  return parseInspectionListResponse(response);
}
