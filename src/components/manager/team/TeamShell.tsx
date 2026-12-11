import type { ReactNode } from "react";
import { DesktopNavigationRail } from "@/components/manager/navigation/DesktopNavigationRail";
import { ManagerHomeShortcut } from "@/components/manager/navigation/ManagerHomeShortcut";

export const TEAM_ROOT="/central-operacional/equipe";
export const teamDetailPath=(id:string)=>`${TEAM_ROOT}/${encodeURIComponent(id)}`;
export const teamEditPath=(id:string)=>`${teamDetailPath(id)}/editar`;
export const teamDeactivatePath=(id:string)=>`${teamDetailPath(id)}/desativar`;

export const primaryButton="mf-button mf-button-primary px-5";
export const secondaryButton="mf-button mf-button-secondary px-5";
export const inputClass="mf-field min-h-[50px]";
export function TeamShell({children}:{children:ReactNode}){
  return <main className="min-h-dvh overflow-x-hidden bg-mf-canvas text-mf-ink">
    <div className="mx-auto min-h-dvh w-full max-w-[1440px] px-5 pb-6 pt-[30px]">
      <header className="flex h-14 items-start gap-4 lg:grid lg:grid-cols-[64px_minmax(0,1fr)] lg:gap-6">
        <ManagerHomeShortcut className="ml-1"/>
        <h1 className="pt-2 text-mf-h1 font-extrabold tracking-[-0.6px]">Equipe</h1>
      </header>
      <div className="mt-6 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[64px_minmax(0,1fr)] lg:gap-3">
        <DesktopNavigationRail/>
        <section className="mf-card min-h-[610px] min-w-0 px-[18px] py-5 sm:px-7 lg:min-h-[768px]" aria-label="Gestão da equipe">
          {children}
        </section>
      </div>
    </div>
  </main>;
}
export function TeamAlert({children,warning=false}:{children:ReactNode;warning?:boolean}){
  return <div role={warning?"alert":"status"} className={`mf-banner text-mf-label ${warning?"border-mf-warning/30 bg-mf-warning-soft text-mf-warning-text":"border-mf-border bg-mf-canvas text-mf-info"}`}>{children}</div>;
}
