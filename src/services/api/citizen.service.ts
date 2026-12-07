import { z } from "zod";

import { buildApiUrl, getAuthHeaders } from "@/services/api/api.config";
import type {
  CitizenProfile,
  UpdateCitizenPasswordPayload,
  UpdateCitizenProfilePayload,
} from "@/types/citizen";
import type {
  OccurrenceListApiItem,
  OccurrencesListApiResponse,
} from "@/types/occurrences-list";

export class CitizenApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "CitizenApiError";
    this.status = status;
  }
}

const operationalStatusSchema = z.object({
  key: z.string(),
  name: z.string(),
});

const operationalPrioritySchema = z.enum(["low", "medium", "high"]);

const citizenOccurrenceItemSchema = z.object({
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
  isArchived: z.boolean(),
  archivedAt: z.string().nullable(),
});

const citizenOccurrencesListResponseSchema = z.object({
  data: z.array(citizenOccurrenceItemSchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

const citizenProfileResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
});

async function extractErrorMessage(
  response: Response,
  fallbackMessage: string,
): Promise<string> {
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

  return fallbackMessage;
}

async function fetchWithNetworkGuard(
  input: string,
  init: RequestInit,
): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    throw new CitizenApiError(
      "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.",
      503,
    );
  }
}

export async function getCitizenOccurrencesPage(
  page = 1,
  pageSize = 100,
): Promise<OccurrencesListApiResponse> {
  const searchParams = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });

  const endpoint = `${buildApiUrl("users/occurrences")}?${searchParams.toString()}`;

  const response = await fetchWithNetworkGuard(endpoint, {
    method: "GET",
    headers: getAuthHeaders({
      Accept: "application/json",
    }),
  });

  if (!response.ok) {
    throw new CitizenApiError(
      await extractErrorMessage(
        response,
        "Não foi possível carregar suas ocorrências.",
      ),
      response.status,
    );
  }

  let responseData: unknown;
  try {
    responseData = await response.json();
  } catch {
    throw new CitizenApiError("A API retornou uma resposta inválida.", 500);
  }

  const parsed = citizenOccurrencesListResponseSchema.safeParse(responseData);

  if (!parsed.success) {
    throw new CitizenApiError(
      "A API retornou suas ocorrências em formato inesperado.",
      500,
    );
  }

  return parsed.data;
}

export async function getAllCitizenOccurrences(): Promise<
  OccurrenceListApiItem[]
> {
  const firstPage = await getCitizenOccurrencesPage(1, 100);

  if (firstPage.totalPages <= 1) {
    return firstPage.data;
  }

  const remainingPages = await Promise.all(
    Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
      getCitizenOccurrencesPage(index + 2, 100),
    ),
  );

  return [
    ...firstPage.data,
    ...remainingPages.flatMap((pageResult) => pageResult.data),
  ];
}

export async function getCitizenProfile(): Promise<CitizenProfile> {
  const endpoint = buildApiUrl("users/profile");

  const response = await fetchWithNetworkGuard(endpoint, {
    method: "GET",
    headers: getAuthHeaders({
      Accept: "application/json",
    }),
  });

  if (!response.ok) {
    throw new CitizenApiError(
      await extractErrorMessage(
        response,
        "Não foi possível carregar os dados do seu perfil.",
      ),
      response.status,
    );
  }

  let responseData: unknown;
  try {
    responseData = await response.json();
  } catch {
    throw new CitizenApiError("A API retornou uma resposta inválida.", 500);
  }

  const parsed = citizenProfileResponseSchema.safeParse(responseData);

  if (!parsed.success) {
    throw new CitizenApiError(
      "A API retornou os dados do perfil em formato inesperado.",
      500,
    );
  }

  return parsed.data;
}

export async function updateCitizenProfile(
  payload: UpdateCitizenProfilePayload,
): Promise<void> {
  const endpoint = buildApiUrl("users/profile");

  const response = await fetchWithNetworkGuard(endpoint, {
    method: "PATCH",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
      Accept: "application/json",
    }),
    body: JSON.stringify({ name: payload.name }),
  });

  if (!response.ok) {
    throw new CitizenApiError(
      await extractErrorMessage(
        response,
        "Não foi possível atualizar o nome de exibição.",
      ),
      response.status,
    );
  }
}

export async function updateCitizenPassword(
  payload: UpdateCitizenPasswordPayload,
): Promise<void> {
  const endpoint = buildApiUrl("users/password");

  const response = await fetchWithNetworkGuard(endpoint, {
    method: "PATCH",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
      Accept: "application/json",
    }),
    body: JSON.stringify({
      currentPassword: payload.currentPassword,
      newPassword: payload.newPassword,
    }),
  });

  if (!response.ok) {
    throw new CitizenApiError(
      await extractErrorMessage(
        response,
        "Não foi possível atualizar a senha.",
      ),
      response.status,
    );
  }
}
