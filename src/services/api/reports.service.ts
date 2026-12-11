import { z } from "zod";

import { buildApiUrl, getAuthHeaders } from "@/services/api/api.config";
import type {
  ReportFile,
  ReportFileFormat,
  ReportIndicatorsResponse,
  ReportPreviewResponse,
  ReportQueryPayload,
  ReportTerritory,
} from "@/types/reports";

/**
 * Error raised by the reports API. `detail` holds the backend message when the
 * server answered with an error body, so the view can show it next to the
 * generic failure banner. Network failures have no detail.
 */
export class ReportRequestError extends Error {
  readonly status: number | null;
  readonly detail: string | null;

  constructor(message: string, status: number | null, detail: string | null) {
    super(message);
    this.name = "ReportRequestError";
    this.status = status;
    this.detail = detail;
  }
}

const kpisSchema = z.object({
  totalOccurrences: z.number(),
  resolutionRate: z.number(),
  averageAttendanceHours: z.number().nullable(),
  averageResolutionHours: z.number().nullable(),
});

const countItemSchema = z.object({
  key: z.string(),
  name: z.string(),
  count: z.number(),
});

const weeklyEvolutionItemSchema = z.object({
  key: z.string(),
  label: z.string(),
  count: z.number(),
});

const indicatorsResponseSchema = z.object({
  kpis: kpisSchema,
  statusDistribution: z.array(countItemSchema),
  weeklyEvolution: z.array(weeklyEvolutionItemSchema),
  regionalDistribution: z.array(countItemSchema),
});

const previewResponseSchema = z.object({
  kpis: kpisSchema,
  statusDistribution: z.array(countItemSchema),
});

const territoriesResponseSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
  }),
);

async function readErrorDetail(response: Response): Promise<string | null> {
  try {
    const errorData = await response.json();

    if (errorData?.message) {
      return Array.isArray(errorData.message)
        ? errorData.message.join(", ")
        : String(errorData.message);
    }
  } catch {
    // The response body may be empty or invalid JSON.
  }

  return null;
}

async function request(
  path: string,
  init: RequestInit,
  fallbackMessage: string,
): Promise<Response> {
  let response: Response;

  try {
    response = await fetch(buildApiUrl(path), init);
  } catch {
    throw new ReportRequestError(fallbackMessage, null, null);
  }

  if (!response.ok) {
    throw new ReportRequestError(
      fallbackMessage,
      response.status,
      await readErrorDetail(response),
    );
  }

  return response;
}

async function parseJson<T>(
  response: Response,
  schema: z.ZodType<T>,
  fallbackMessage: string,
): Promise<T> {
  let responseData: unknown;

  try {
    responseData = await response.json();
  } catch {
    throw new ReportRequestError(fallbackMessage, response.status, null);
  }

  const parsedResponse = schema.safeParse(responseData);

  if (!parsedResponse.success) {
    throw new ReportRequestError(fallbackMessage, response.status, null);
  }

  return parsedResponse.data;
}

export async function getReportTerritories(): Promise<ReportTerritory[]> {
  const fallbackMessage = "Não foi possível carregar os territórios.";

  const response = await request(
    "team/territories",
    {
      method: "GET",
      headers: getAuthHeaders({
        Accept: "application/json",
      }),
    },
    fallbackMessage,
  );

  return parseJson(response, territoriesResponseSchema, fallbackMessage);
}

export async function getIndicators(
  query: ReportQueryPayload,
): Promise<ReportIndicatorsResponse> {
  const fallbackMessage = "Não foi possível carregar os indicadores.";
  const searchParams = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value) {
      searchParams.set(key, value);
    }
  });

  const queryString = searchParams.toString();

  const response = await request(
    queryString ? `indicators?${queryString}` : "indicators",
    {
      method: "GET",
      headers: getAuthHeaders({
        Accept: "application/json",
      }),
    },
    fallbackMessage,
  );

  return parseJson(response, indicatorsResponseSchema, fallbackMessage);
}

export async function previewReport(
  query: ReportQueryPayload,
): Promise<ReportPreviewResponse> {
  const fallbackMessage = "Não foi possível gerar a prévia do relatório.";

  const response = await request(
    "reports/preview",
    {
      method: "POST",
      headers: getAuthHeaders({
        Accept: "application/json",
        "Content-Type": "application/json",
      }),
      body: JSON.stringify(query),
    },
    fallbackMessage,
  );

  return parseJson(response, previewResponseSchema, fallbackMessage);
}

function getFilenameFromDisposition(
  disposition: string | null,
): string | null {
  if (!disposition) {
    return null;
  }

  const match = /filename="?([^";]+)"?/i.exec(disposition);

  return match?.[1] ?? null;
}

export async function exportReport(
  query: ReportQueryPayload,
  format: ReportFileFormat,
): Promise<ReportFile> {
  const fallbackMessage = "Não foi possível gerar ou exportar o relatório.";

  const response = await request(
    "reports/export",
    {
      method: "POST",
      headers: getAuthHeaders({
        Accept: format === "pdf" ? "application/pdf" : "text/csv",
        "Content-Type": "application/json",
      }),
      body: JSON.stringify({ ...query, format }),
    },
    fallbackMessage,
  );

  let blob: Blob;

  try {
    blob = await response.blob();
  } catch {
    throw new ReportRequestError(fallbackMessage, response.status, null);
  }

  if (blob.size === 0) {
    throw new ReportRequestError(fallbackMessage, response.status, null);
  }

  return {
    blob,
    filename:
      getFilenameFromDisposition(response.headers.get("Content-Disposition")) ??
      `relatorio-mapeia-focos.${format}`,
  };
}
