import type { ReactNode } from "react";
import { DesktopNavigationRail } from "@/components/manager/navigation/DesktopNavigationRail";
import { ManagerHomeShortcut } from "@/components/manager/navigation/ManagerHomeShortcut";

export const TEAM_ROOT="/central-operacional/equipe";
export const teamDetailPath=(id:string)=>`${TEAM_ROOT}/${encodeURIComponent(id)}`;
export const teamEditPath=(id:string)=>`${teamDetailPath(id)}/editar`;
export const teamDeactivatePath=(id:string)=>`${teamDetailPath(id)}/desativar`;

export const primaryButton="inline-flex min-h-12 items-center justify-center gap-2 rounded-[12px] bg-[#C94F32] px-5 text-[14px] font-bold text-white transition hover:bg-[#B9472E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C94F32] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButton="inline-flex min-h-12 items-center justify-center gap-2 rounded-[12px] border border-[#E9E0D4] bg-white px-5 text-[14px] font-semibold text-[#171717] transition hover:bg-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C94F32] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
export const inputClass="min-h-[50px] w-full rounded-[12px] border border-[#E9E0D4] bg-white px-4 text-[14px] text-[#171717] outline-none placeholder:text-[#918A84] focus:border-[#C94F32] focus:ring-2 focus:ring-[#F8E3E0] disabled:bg-[#F5F1EB] disabled:text-[#716B67]";
export function TeamShell({children}:{children:ReactNode}){
  return <main className="min-h-dvh overflow-x-hidden bg-[#FBF8F2] text-[#171717]">
    <div className="mx-auto min-h-dvh w-full max-w-[1440px] px-5 pb-6 pt-[30px]">
      <header className="flex h-14 items-start gap-4 lg:grid lg:grid-cols-[64px_minmax(0,1fr)] lg:gap-6">
        <ManagerHomeShortcut className="ml-1"/>
        <h1 className="pt-2 text-[30px] font-extrabold leading-[1.2] tracking-[-0.6px]">Equipe</h1>
      </header>
      <div className="mt-6 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[64px_minmax(0,1fr)] lg:gap-3">
        <DesktopNavigationRail/>
        <section className="min-h-[610px] min-w-0 rounded-[16px] border border-[#E9E0D4] bg-white px-[18px] py-5 sm:px-7 lg:min-h-[768px]" aria-label="Gestão da equipe">
          {children}
        </section>
      </div>
    </div>
  </main>;
}
export function TeamAlert({children,warning=false}:{children:ReactNode;warning?:boolean}){
  return <div role={warning?"alert":"status"} className={`rounded-[12px] border px-4 py-3 text-[13px] leading-5 ${warning?"border-[#EAC6B5] bg-[#FFF7ED] text-[#8B4C2B]":"border-[#E9E0D4] bg-[#FBF8F2] text-[#584A57]"}`}>{children}</div>;
}
