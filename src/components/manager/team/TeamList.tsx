"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Search, UserRound } from "lucide-react";
import { getTeamMembers } from "@/services/api/team.service";
import type { TeamMember } from "@/types/team";
import { TeamAlert, TeamShell, TEAM_ROOT, primaryButton, inputClass, teamDetailPath } from "./TeamShell";

function MemberCard({ member }: { member: TeamMember }) {
  const territoryLabel =
    member.territory?.name ||
    (member.role === "manager" ? "Gestão" : "Território não informado");
  const status = member.isActive
    ? `Ativa · ${territoryLabel} · ${member.activeTasksCount} ${member.activeTasksCount === 1 ? "tarefa" : "tarefas"}`
    : "Acesso desativado · histórico preservado";
  return <Link href={teamDetailPath(member.id)}
    className="group flex min-h-[86px] items-center justify-between gap-3 rounded-[14px] border border-[#E9E0D4] bg-white px-5 py-4 transition hover:border-[#C94F32] hover:bg-[#FFFDFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C94F32]">
    <div className="flex min-w-0 items-center gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F4EFE6] text-[#584A57]"><UserRound size={22} aria-hidden/></span>
      <span className="min-w-0">
        <span className="block truncate text-[16px] font-bold">{member.name}</span>
        <span className="mt-1 block text-[13px] leading-5 text-[#716B67]">{status}</span>
        <span className="block truncate text-[12px] text-[#918A84]">{member.email}</span>
      </span>
    </div>
    <ChevronRight size={20} className="shrink-0 text-[#716B67] group-hover:text-[#C94F32]" aria-hidden/>
  </Link>;
}

export function TeamList() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const trimmed = search.trim();
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const query = useQuery({
    queryKey: ["manager", "team", "list", debouncedSearch, page],
    queryFn: () => getTeamMembers(debouncedSearch, page, 10),
    staleTime: 30_000,
    placeholderData: (previous) => previous,
  });

  const items = query.data?.data ?? [];
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, query.data?.totalPages ?? 1);
  const isUpdating = query.isFetching || query.isPlaceholderData;
  const noResults =
    !query.isPending &&
    !query.isError &&
    !isUpdating &&
    items.length === 0 &&
    (page === 1 || total === 0);

  return <TeamShell>
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <label className="block w-full max-w-[450px]">
        <span className="mb-2 block text-[13px] font-semibold">Nome ou e-mail</span>
        <span className="relative block">
          <Search size={19} aria-hidden className="pointer-events-none absolute left-4 top-[15px] text-[#716B67]"/>
          <input type="search" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            maxLength={100} placeholder="Buscar profissional" aria-label="Buscar profissional por nome ou e-mail"
            className={`${inputClass} pl-11`} />
        </span>
      </label>
      <Link href={`${TEAM_ROOT}/novo`} className={primaryButton}><Plus size={18} aria-hidden/>Adicionar agente</Link>
    </div>
    {query.isPending && !query.data ? <div className="mt-10 text-[14px] text-[#716B67]" role="status">Carregando profissionais...</div> : null}
    {query.isError ? <div className="mt-8 space-y-4">
      <TeamAlert warning>{query.error instanceof Error ? query.error.message : "Não foi possível carregar a equipe."}</TeamAlert>
      <button type="button" className="text-[13px] font-bold text-[#C94F32] underline" onClick={() => void query.refetch()}>Tentar novamente</button>
    </div> : null}
    {noResults ? <div className="flex min-h-[430px] flex-col items-center justify-center px-4 text-center" role="status">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#F4EFE6] text-[#C94F32]"><Search size={29} strokeWidth={1.7} aria-hidden/></span>
      <h2 className="text-[20px] font-bold">{debouncedSearch ? "Nenhum agente encontrado" : "Nenhum agente cadastrado"}</h2>
      <p className="mt-2 max-w-[340px] text-[14px] leading-6 text-[#716B67]">{debouncedSearch ? "Tente outro nome ou termo de busca." : "Adicione uma conta interna quando houver equipe disponível."}</p>
    </div> : null}
    {!query.isError && !isUpdating && items.length === 0 && page > 1 && total > 0 ? <div className="mt-8 space-y-3" role="status">
      <TeamAlert>Nenhum profissional nesta página.</TeamAlert>
      <button type="button" className="text-[13px] font-bold text-[#C94F32] underline" onClick={() => setPage(1)}>Voltar para a primeira página</button>
    </div> : null}
    {!query.isError && items.length > 0 ? <>
      <div
        className={`mt-7 space-y-3 transition-opacity ${isUpdating ? "opacity-60" : "opacity-100"}`}
        aria-label="Profissionais cadastrados"
        aria-busy={isUpdating}
      >
        {items.map(member => <MemberCard key={member.id} member={member}/>)}
      </div>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E9E0D4] pt-5 text-[13px] text-[#716B67]">
        <span>{total} profissional(is)</span>
        <div className="flex items-center gap-3">
          <button aria-label="Página anterior" type="button" disabled={page === 1 || query.isFetching}
            className="rounded-lg border border-[#E9E0D4] p-2 disabled:opacity-40" onClick={() => setPage(n => Math.max(n - 1, 1))}><ChevronLeft size={18}/></button>
          <span>Página {page} de {totalPages}</span>
          <button aria-label="Próxima página" type="button" disabled={page >= totalPages || query.isFetching}
            className="rounded-lg border border-[#E9E0D4] p-2 disabled:opacity-40" onClick={() => setPage(n => n + 1)}><ChevronRight size={18}/></button>
        </div>
      </div>
    </> : null}
  </TeamShell>;
}
