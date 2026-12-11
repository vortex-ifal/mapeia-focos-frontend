"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, TriangleAlert } from "lucide-react";
import { toast } from "react-toastify";
import { deactivateTeamMember, getTeamMember } from "@/services/api/team.service";
import { TeamAlert, TeamShell, teamDetailPath, primaryButton, secondaryButton } from "./TeamShell";
import { TeamMemberSummary } from "./TeamMemberDetails";

export function TeamMemberDeactivate({id}:{id:string}){
  const router=useRouter();
  const client=useQueryClient();
  const query=useQuery({queryKey:["manager","team","detail",id],queryFn:()=>getTeamMember(id)});
  const mutation=useMutation({
    mutationFn:()=>deactivateTeamMember(id),
    onSuccess:async()=>{
      await Promise.all([
        client.invalidateQueries({queryKey:["manager","team"]}),
        client.invalidateQueries({queryKey:["assignment","agents"]}),
      ]);
      toast.success("Acesso desativado. O histórico foi preservado.");
      router.replace(teamDetailPath(id));
    },
  });
  const member=query.data;
  return <TeamShell>
    <Link href={teamDetailPath(id)} className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#584A57] hover:text-[#C94F32]"><ChevronLeft size={17}/>Voltar aos detalhes</Link>
    {query.isPending?<p role="status">Carregando profissional...</p>:null}
    {query.isError ? <div className="space-y-4">
      <TeamAlert warning>{query.error instanceof Error ? query.error.message : "Não foi possível carregar o profissional."}</TeamAlert>
      <button type="button" className="text-[13px] font-bold text-[#C94F32] underline" onClick={() => void query.refetch()}>Tentar novamente</button>
    </div> : null}
    {member?<div className="mx-auto max-w-[770px] space-y-6">
      <h2 className="text-[20px] font-bold">Revisar desativação</h2>
      <TeamMemberSummary member={member}/>
      <div className="flex gap-3 rounded-[12px] border border-[#EAC6B5] bg-[#FFF7ED] px-4 py-4 text-[13px] leading-6 text-[#8B4C2B]">
        <TriangleAlert size={23} className="mt-0.5 shrink-0" aria-hidden/>
        <p>Desativar o acesso impede novos logins sem apagar o histórico da profissional.</p>
      </div>
      {!member.isActive?<TeamAlert>Este acesso já está desativado. O histórico permanece disponível.</TeamAlert>:null}
      {mutation.isError?<TeamAlert warning>{mutation.error instanceof Error?mutation.error.message:"Não foi possível desativar o acesso."}</TeamAlert>:null}
      <div className="flex flex-wrap gap-3">
        <Link href={teamDetailPath(id)} className={secondaryButton}>Cancelar</Link>
        {member.isActive?<button type="button" className={primaryButton} disabled={mutation.isPending} onClick={()=>mutation.mutate()}>
          {mutation.isPending?"Desativando...":"Confirmar desativação"}
        </button>:null}
      </div>
    </div>:null}
  </TeamShell>;
}
