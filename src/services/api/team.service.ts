import { z } from "zod";
import { buildApiUrl, getAuthHeaders } from "@/services/api/api.config";
import type { TeamCreatePayload, TeamListResponse, TeamMemberDetail, TeamRole, TeamUpdatePayload, Territory } from "@/types/team";

const role=z.enum(["agent","manager"]);
const territory=z.object({id:z.string().uuid(),name:z.string()});
const member=z.object({
  id:z.string().uuid(), name:z.string(),email:z.string(),
  role,isActive:z.boolean(),activeTasksCount:z.number(),
  territory:territory.nullable(),
});
const assignment=z.object({
  occurrenceId:z.string(), protocol:z.string(),address:z.string(),
  priority:z.enum(["low","medium","high"]).nullable(),
  statusKey:z.string(),statusName:z.string(),
  assignedAt:z.string(),notes:z.string().nullable(),
});
const detail=member.omit({activeTasksCount:true}).extend({
  createdAt:z.string(),updatedAt:z.string(),assignments:z.array(assignment),
});
const list=z.object({
  data:z.array(member),page:z.number(),pageSize:z.number(),total:z.number(),totalPages:z.number(),
});
const created=z.object({id:z.string()});
async function errorFrom(response:Response):Promise<Error>{
  try{
    const content=await response.json() as {message?:string|string[]};
    if(content.message) return new Error(Array.isArray(content.message)?content.message.join("; "):content.message);
  }catch{ /* Backend might return no JSON error body. */ }
  const fallback:Record<number,string>={
    400:"Verifique os dados informados.",401:"Sessão expirada. Entre novamente.",
    403:"Acesso permitido apenas à gestão.",404:"Profissional não encontrado.",
    409:"Não foi possível realizar a alteração devido a um conflito nos dados.",
    422:"Território inválido para o nível de acesso selecionado.",
  };
  return new Error(fallback[response.status]??`Não foi possível concluir a operação (HTTP ${response.status}).`);
}
async function request(path: string, options?: RequestInit): Promise<Response> {
  let response: Response;

  try {
    response = await fetch(buildApiUrl(path), {
      ...options,
      headers: getAuthHeaders({
        Accept: "application/json",
        ...(options?.body ? { "Content-Type": "application/json" } : {}),
        ...((options?.headers ?? {}) as Record<string, string>),
      }),
      cache: "no-store",
    });
  } catch (networkError) {
    throw new Error(
      "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.",
      { cause: networkError },
    );
  }

  if (!response.ok) throw await errorFrom(response);
  return response;
}

async function parseJson<T>(
  response: Response,
  schema: z.ZodType<T>,
  invalidFormatMessage: string,
): Promise<T> {
  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new Error("A API retornou uma resposta inválida.");
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(invalidFormatMessage);
  }

  return parsed.data;
}

export async function getTeamMembers(search: string, page = 1, pageSize = 10): Promise<TeamListResponse> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (search.trim()) query.set("search", search.trim());
  const response = await request(`team?${query.toString()}`);
  return parseJson(
    response,
    list,
    "A API retornou a lista de profissionais em formato inesperado.",
  );
}

export async function getTeamTerritories(): Promise<Territory[]> {
  const response = await request("team/territories");
  return parseJson(
    response,
    z.array(territory),
    "A API retornou os territórios em formato inesperado.",
  );
}

export async function getTeamMember(id: string): Promise<TeamMemberDetail> {
  const response = await request(`team/${encodeURIComponent(id)}`);
  return parseJson(
    response,
    detail,
    "A API retornou os dados do profissional em formato inesperado.",
  );
}

export async function createTeamMember(payload: TeamCreatePayload): Promise<string> {
  const response = await request("team", { method: "POST", body: JSON.stringify(payload) });
  return (
    await parseJson(
      response,
      created,
      "A API retornou uma resposta inesperada ao criar o acesso.",
    )
  ).id;
}
export async function updateTeamMember(id:string,payload:TeamUpdatePayload):Promise<void>{
  await request(`team/${encodeURIComponent(id)}`,{method:"PATCH",body:JSON.stringify(payload)});
}
export async function deactivateTeamMember(id:string):Promise<void>{
  await request(`team/${encodeURIComponent(id)}/deactivate`,{method:"PATCH"});
}
export const TEAM_ROLES:{value:TeamRole;label:string}[]=[
  {value:"agent",label:"Agente"},
  {value:"manager",label:"Gestor"},
];
