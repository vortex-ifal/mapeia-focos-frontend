"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, ShieldCheck, UserRound } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getTeamMember } from "@/services/api/team.service";
import { getOccurrenceDetails } from "@/services/api/occurrence-details.service";
import type { TeamAssignment } from "@/types/team";
import { TeamAlert, TeamShell, TEAM_ROOT, secondaryButton, primaryButton, teamEditPath, teamDeactivatePath } from "./TeamShell";
import type { TeamMemberDetail } from "@/types/team";

export function TeamMemberSummary({ member }: { member: TeamMemberDetail }) {
  const territoryLabel =
    member.territory?.name ??
    (member.role === "manager" ? "Gestão" : "Território não informado");
  const taskLabel = `${member.assignments.length} ${member.assignments.length === 1 ? "tarefa" : "tarefas"}`;

  return <div className="flex items-center gap-4 rounded-[14px] border border-[#E9E0D4] px-5 py-5">
    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#F4EFE6]"><UserRound size={27} className="text-[#584A57]"/></span>
    <span className="min-w-0">
      <strong className="block truncate text-[18px]">{member.name}</strong>
      <span className="mt-1 block text-[13px] text-[#716B67]">{member.isActive ? `Ativa · ${territoryLabel} · ${taskLabel}` : "Acesso desativado · histórico preservado"}</span>
      <span className="block truncate text-[12px] text-[#918A84]">{member.email}</span>
    </span>
  </div>;
}

function AssignmentCard({item}:{item:TeamAssignment}){
  // The team detail endpoint returns protocol/address/status. Situation type is
  // provided by the existing occurrence detail endpoint, accessible to managers.
  const occurrence=useQuery({
    queryKey:["manager","team","assignment-occurrence",item.occurrenceId],
    queryFn:()=>getOccurrenceDetails(item.occurrenceId),
    staleTime:60_000,
    retry:1,
  });
  return <Link href={`/central-operacional/ocorrencias/${encodeURIComponent(item.occurrenceId)}`}
    className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E9E0D4] px-5 py-4 hover:border-[#C94F32]">
    <span className="min-w-0">
      <span className="block text-[14px] font-bold">#{item.protocol.replace(/^#/,"")}</span>
      <span className="mt-1 block text-[13px] text-[#716B67]">
        {occurrence.data?.situationType?.trim() || (occurrence.isPending?"Carregando tipo da ocorrência...":"Tipo não informado")}
      </span>
      <span className="mt-1 block text-[13px] text-[#716B67]">{item.address}</span>
    </span>
    <ChevronRight size={18} className="shrink-0 text-[#716B67]" aria-hidden/>
  </Link>;
}

export function TeamMemberDetails({id}:{id:string}){
  const query=useQuery({queryKey:["manager","team","detail",id],queryFn:()=>getTeamMember(id),staleTime:30_000});
  const member=query.data;
  return <TeamShell>
    <Link href={TEAM_ROOT} className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#584A57] hover:text-[#C94F32]"><ChevronLeft size={17}/>Voltar à equipe</Link>
    {query.isPending?<p role="status">Carregando profissional...</p>:null}
    {query.isError ? <div className="space-y-4">
      <TeamAlert warning>{query.error instanceof Error ? query.error.message : "Erro ao carregar profissional."}</TeamAlert>
      <button type="button" className="text-[13px] font-bold text-[#C94F32] underline" onClick={() => void query.refetch()}>Tentar novamente</button>
    </div> : null}
    {member?<div className="mx-auto max-w-[860px] space-y-6">
      <TeamMemberSummary member={member}/>
      <div className="flex gap-3 rounded-[12px] border border-[#E9E0D4] bg-[#FBF8F2] px-4 py-4 text-[13px] leading-6 text-[#584A57]">
        <ShieldCheck size={22} className="mt-0.5 shrink-0 text-[#C94F32]" aria-hidden/>
        <p>Acesso provisionado pela gestão. O histórico operacional permanece associado à conta.</p>
      </div>
      <section aria-label="Atribuições atuais">
        <h2 className="mb-4 text-[19px] font-bold">Atribuições atuais</h2>
        {member.assignments.length===0?<div className="rounded-[12px] border border-[#E9E0D4] p-5 text-[14px] text-[#716B67]">Nenhuma atribuição atual.</div>:null}
        <div className="space-y-3">
          {member.assignments.map(item=><AssignmentCard key={item.occurrenceId} item={item}/>)}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Link href={teamEditPath(member.id)} className={primaryButton}>Editar agente</Link>
        {member.isActive?<Link href={teamDeactivatePath(member.id)} className={secondaryButton}>Desativar acesso</Link>:null}
      </div>
    </div>:null}
  </TeamShell>;
}
