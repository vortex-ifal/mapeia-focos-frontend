"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { toast } from "react-toastify";
import { z } from "zod";
import { createTeamMember, getTeamMember, getTeamTerritories, TEAM_ROLES, updateTeamMember } from "@/services/api/team.service";
import type { TeamCreatePayload, TeamMemberDetail, TeamRole, TeamUpdatePayload } from "@/types/team";
import { inputClass, primaryButton, TeamAlert, TeamShell, TEAM_ROOT, teamDetailPath } from "./TeamShell";

const commonSchema=z.object({
  name:z.string().trim().min(3,"Informe o nome completo."),
  email:z.email("Informe um e-mail válido."),
  role:z.enum(["agent","manager"]),
  territoryId:z.string().optional(),
}).superRefine((value,ctx)=>{
  if(value.role==="agent" && !z.uuid().safeParse(value.territoryId).success){
    ctx.addIssue({code:"custom",path:["territoryId"],message:"Selecione um território para o agente."});
  }
});
const createSchema=commonSchema.safeExtend({
  cpf:z.string().regex(/^\d{11}$/,"Informe um CPF com 11 dígitos."),
  password:z.string().min(6,"A senha precisa ter pelo menos 6 caracteres.").max(72),
});
type FormState = { name: string; email: string; role: TeamRole; territoryId: string; cpf: string; password: string };
type FormField = keyof FormState;
type FieldErrors = Partial<Record<FormField, string>>;
const empty: FormState = { name: "", email: "", role: "agent", territoryId: "", cpf: "", password: "" };

function TeamFormFields({ mode, initial }: { mode: "create" | "edit"; initial?: TeamMemberDetail }) {
  const router = useRouter();
  const client = useQueryClient();
  const [form, setForm] = useState<FormState>(initial ? {
    name: initial.name, email: initial.email, role: initial.role, territoryId: initial.territory?.id ?? "", cpf: "", password: "",
  } : empty);
  const [touched, setTouched] = useState<Partial<Record<FormField, boolean>>>({});
  const [formError, setFormError] = useState("");
  const territories = useQuery({
    queryKey: ["manager", "team", "territories"],
    queryFn: getTeamTerritories, staleTime: 5 * 60_000,
  });
  const set = (field: FormField, value: string) => setForm(prev => ({ ...prev, [field]: value }));
  const markTouched = (field: FormField) => setTouched(prev => (prev[field] ? prev : { ...prev, [field]: true }));

  const validation = useMemo(() => {
    const data = { ...form, cpf: form.cpf.replace(/\D/g, "") };
    const schema = mode === "create" ? createSchema : commonSchema;
    const result = schema.safeParse(data);
    const errors: FieldErrors = {};

    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0] as FormField | undefined;
        if (field && !errors[field]) {
          errors[field] = issue.message;
        }
      }
    }

    const territoryReady = form.role === "manager" || (!territories.isPending && !territories.isError);
    return { valid: territoryReady && result.success, errors };
  }, [form, mode, territories.isPending, territories.isError]);

  const valid = validation.valid;
  const fieldError = (field: FormField): string | undefined =>
    touched[field] ? validation.errors[field] : undefined;

  const mutation = useMutation({
    mutationFn: async () => {
      const values = { ...form, name: form.name.trim(), email: form.email.trim().toLowerCase(), cpf: form.cpf.replace(/\D/g, "") };
      if (mode === "create") {
        const parsed = createSchema.parse(values);
        const payload: TeamCreatePayload = parsed.role === "agent"
          ? { ...parsed, role: "agent", territoryId: parsed.territoryId! }
          : { name: parsed.name, email: parsed.email, cpf: parsed.cpf, password: parsed.password, role: "manager" };
        return createTeamMember(payload);
      }
      if (!initial) throw new Error("Profissional não carregado.");
      const parsed = commonSchema.parse(values);
      const payload: TeamUpdatePayload = {
        name: parsed.name, email: parsed.email, role: parsed.role,
        ...(parsed.role === "agent" ? { territoryId: parsed.territoryId } : {}),
      };
      await updateTeamMember(initial.id, payload);
      return initial.id;
    },
    onSuccess: async id => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["manager", "team"] }),
        client.invalidateQueries({ queryKey: ["assignment", "agents"] }),
      ]);
      toast.success(mode === "create" ? "Acesso criado com sucesso." : "Dados atualizados com sucesso.");
      router.replace(teamDetailPath(id));
    },
    onError: e => setFormError(e instanceof Error ? e.message : "Não foi possível salvar os dados."),
  });

  const nameError = fieldError("name");
  const emailError = fieldError("email");
  const territoryError = form.role === "agent" ? fieldError("territoryId") : undefined;
  const cpfError = fieldError("cpf");
  const passwordError = fieldError("password");

  return <form className="w-full max-w-[620px] space-y-5" onSubmit={event => {
    event.preventDefault();
    setFormError("");
    setTouched({ name: true, email: true, role: true, territoryId: true, cpf: true, password: true });
    if (valid && !mutation.isPending) mutation.mutate();
  }}>
    <label className="block text-mf-label font-semibold">Nome completo *
      <input name="name" autoComplete="name" required minLength={3} maxLength={255} value={form.name}
        onChange={e => set("name", e.target.value)} onBlur={() => markTouched("name")}
        aria-invalid={Boolean(nameError)}
        placeholder="Nome completo" className={`${inputClass} mt-2`}/>
      {nameError ? <span role="alert" className="mt-1.5 block text-mf-caption font-normal text-mf-danger">{nameError}</span> : null}
    </label>
    <label className="block text-mf-label font-semibold">E-mail institucional *
      <input type="email" name="email" autoComplete="email" required maxLength={255} value={form.email}
        onChange={e => set("email", e.target.value)} onBlur={() => markTouched("email")}
        aria-invalid={Boolean(emailError)}
        placeholder="nome@instituicao.gov.br" className={`${inputClass} mt-2`}/>
      {emailError ? <span role="alert" className="mt-1.5 block text-mf-caption font-normal text-mf-danger">{emailError}</span> : null}
    </label>
    <label className="block text-mf-label font-semibold">Nível de acesso *
      <select name="role" required className={`${inputClass} mt-2`} value={form.role}
        onChange={e => setForm(prev => ({ ...prev, role: e.target.value as TeamRole, territoryId: "" }))}
        onBlur={() => markTouched("role")}>
        {TEAM_ROLES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </label>
    <label className="block text-mf-label font-semibold">Território de atuação {form.role === "agent" ? "*" : ""}
      <select name="territoryId" required={form.role === "agent"} disabled={form.role === "manager" || territories.isPending || territories.isError}
        value={form.role === "manager" ? "" : form.territoryId}
        onChange={event => set("territoryId", event.target.value)} onBlur={() => markTouched("territoryId")}
        aria-invalid={Boolean(territoryError)}
        className={`${inputClass} mt-2`}>
        <option value="">{form.role === "manager" ? "Não se aplica a gestores" : territories.isPending ? "Carregando territórios..." : "Selecionar região"}</option>
        {territories.data?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      {territoryError ? <span role="alert" className="mt-1.5 block text-mf-caption font-normal text-mf-danger">{territoryError}</span> : null}
    </label>
    {territories.isError ? <TeamAlert warning>Não foi possível carregar os territórios. <button type="button" className="underline" onClick={() => void territories.refetch()}>Tentar novamente</button></TeamAlert> : null}
    {form.role === "agent" && territories.data?.length === 0 ? <TeamAlert warning>Nenhum território disponível para vincular o agente.</TeamAlert> : null}
    {mode === "create" ? <>
      <label className="block text-mf-label font-semibold">CPF *
        <input name="cpf" inputMode="numeric" autoComplete="off" required maxLength={14} value={form.cpf}
          onChange={e => set("cpf", e.target.value)} onBlur={() => markTouched("cpf")}
          aria-invalid={Boolean(cpfError)}
          placeholder="Somente números" className={`${inputClass} mt-2`}/>
        {cpfError ? <span role="alert" className="mt-1.5 block text-mf-caption font-normal text-mf-danger">{cpfError}</span> : null}
      </label>
      <label className="block text-mf-label font-semibold">Senha inicial *
        <input name="password" type="password" autoComplete="new-password" required minLength={6} maxLength={72}
          value={form.password} onChange={e => set("password", e.target.value)} onBlur={() => markTouched("password")}
          aria-invalid={Boolean(passwordError)}
          placeholder="Mínimo de 6 caracteres" className={`${inputClass} mt-2`}/>
        {passwordError ? <span role="alert" className="mt-1.5 block text-mf-caption font-normal text-mf-danger">{passwordError}</span> : null}
      </label>
    </> : null}
    {formError ? <TeamAlert warning>{formError}</TeamAlert> : null}
    <button type="submit" className={primaryButton} disabled={!valid || mutation.isPending}>{mutation.isPending ? "Salvando..." : mode === "create" ? "Criar acesso" : "Salvar alterações"}</button>
  </form>;
}

export function TeamMemberForm({ mode, id }: { mode: "create" | "edit"; id?: string }) {
  const query = useQuery({ queryKey: ["manager", "team", "detail", id], queryFn: () => getTeamMember(id!), enabled: mode === "edit" && Boolean(id) });
  return <TeamShell>
    <Link href={mode === "edit" && id ? teamDetailPath(id) : TEAM_ROOT} className="mb-5 inline-flex items-center gap-1.5 text-mf-label font-semibold text-mf-info hover:text-mf-primary">
      <ChevronLeft size={17}/>Voltar
    </Link>
    <h2 className="mb-7 text-mf-h3 font-bold">{mode === "create" ? "Provisionar novo acesso" : "Editar dados e permissões"}</h2>
    {mode === "create" ? <TeamFormFields mode="create"/> : null}
    {mode === "edit" && query.isPending ? <p role="status">Carregando dados do profissional...</p> : null}
    {mode === "edit" && query.isError ? <div className="space-y-4">
      <TeamAlert warning>{query.error instanceof Error ? query.error.message : "Não foi possível carregar os dados."}</TeamAlert>
      <button type="button" className="text-mf-label font-bold text-mf-primary underline" onClick={() => void query.refetch()}>Tentar novamente</button>
    </div> : null}
    {mode === "edit" && query.data ? <TeamFormFields key={`${query.data.id}:${query.data.updatedAt}`} mode="edit" initial={query.data}/> : null}
  </TeamShell>;
}
