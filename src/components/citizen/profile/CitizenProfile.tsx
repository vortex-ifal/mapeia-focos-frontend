"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Eye, Loader2, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { CitizenBottomNav } from "@/components/citizen/navigation/CitizenBottomNav";
import { CitizenPageHeader } from "@/components/citizen/navigation/CitizenPageHeader";
import { CitizenSessionGuard } from "@/components/citizen/navigation/CitizenSessionGuard";
import { Button } from "@/components/ui/Button";
import {
  CITIZEN_HOME_ROUTE,
  CITIZEN_PROFILE_ROUTE,
  clearAuthSession,
  LOGIN_ROUTE,
  performLogout,
} from "@/controllers/auth.controller";
import {
  CITIZEN_PROFILE_QUERY_KEY,
  fetchCitizenProfile,
} from "@/controllers/citizen/profile.controller";
import { CitizenApiError } from "@/services/api/citizen.service";

function CitizenProfileContent() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: CITIZEN_PROFILE_QUERY_KEY,
    queryFn: fetchCitizenProfile,
  });

  useEffect(() => {
    if (error instanceof CitizenApiError && error.status === 401) {
      clearAuthSession();
      router.replace(LOGIN_ROUTE);
    }
  }, [error, router]);

  const errorMessage =
    error instanceof Error
      ? error.message
      : "Não foi possível carregar os dados do seu perfil.";

  function handleLogout() {
    performLogout(queryClient);
  }

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div
        className="
          mx-auto
          flex
          min-h-dvh
          w-full
          flex-col
          gap-[14px]
          px-[18px]
          pb-[104px]
          pt-[18px]
          md:max-w-[760px]
          md:px-8
          max-[360px]:px-4
        "
      >
        <CitizenPageHeader
          title="Perfil"
          backHref={CITIZEN_HOME_ROUTE}
          backAriaLabel="Voltar para o início"
        />

        {isLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-mf-muted">
            <Loader2 size={28} className="animate-spin text-mf-primary" />
            <p className="text-mf-body-sm font-medium">Carregando perfil...</p>
          </div>
        ) : isError || !profile ? (
          <section className="mt-2 flex flex-col gap-[14px]">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-[14px] border border-[#F2C2B8] bg-[#FDF0ED] p-[16px] text-mf-primary"
            >
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="text-mf-body-sm font-semibold">{errorMessage}</p>
                <p className="mt-1 text-mf-label text-[#A83820]">
                  Tente carregar novamente ou sair da conta.
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => void refetch()}
              className="min-h-[52px] w-full rounded-[14px]"
            >
              Tentar novamente
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={handleLogout}
              className="min-h-[50px] w-full rounded-[14px]"
            >
              Sair
            </Button>
          </section>
        ) : profile ? (
          <>
            <section className="mt-[4px] flex items-center gap-[14px]">
              <div
                aria-hidden="true"
                className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full bg-[#EFEAE2] text-mf-ink"
              >
                <User size={24} strokeWidth={1.8} />
              </div>

              <div>
                <h2 className="text-[18px] font-bold leading-[23px] text-mf-ink">
                  {profile.name}
                </h2>
                <p className="mt-[2px] text-mf-label leading-[18px] text-mf-muted">
                  Conta do cidadão
                </p>
              </div>
            </section>

            <section className="flex flex-col gap-[12px]">
              <div className="rounded-[14px] border border-mf-border bg-white px-[14px] py-[12px]">
                <span className="block text-mf-caption font-medium leading-[16px] text-mf-muted">
                  Nome de exibição
                </span>
                <p className="mt-[4px] text-mf-body-sm leading-[20px] text-mf-info">
                  {profile.name}
                </p>
              </div>

              <div className="rounded-[14px] border border-mf-border bg-white px-[14px] py-[12px]">
                <span className="block text-mf-caption font-medium leading-[16px] text-mf-muted">
                  E-mail
                </span>
                <p className="mt-[4px] break-all text-mf-body-sm leading-[20px] text-mf-info">
                  {profile.email}
                </p>
              </div>
            </section>

            <aside className="flex items-start gap-[12px] rounded-[14px] border border-[#E5DDD2] bg-[#EFEAE2] px-[14px] py-[14px]">
              <Eye
                size={18}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0 text-mf-ink"
                aria-hidden="true"
              />
              <p className="text-mf-caption leading-[1.45] text-[#4E4750]">
                Seu nome e seu e-mail não são exibidos para agentes nem para o
                público. Eles servem apenas para acesso à conta e acompanhamento
                dos seus registros.
              </p>
            </aside>

            <section className="flex flex-col gap-[10px]">
              <Button
                href={`${CITIZEN_PROFILE_ROUTE}/editar`}
                variant="secondary"
                className="min-h-[50px] w-full rounded-[14px]"
              >
                Editar nome de exibição
              </Button>

              <Button
                href={`${CITIZEN_PROFILE_ROUTE}/alterar-senha`}
                variant="secondary"
                className="min-h-[50px] w-full rounded-[14px]"
              >
                Alterar senha
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={handleLogout}
                className="min-h-[50px] w-full rounded-[14px]"
              >
                Sair
              </Button>
            </section>
          </>
        ) : null}
      </div>

      <CitizenBottomNav activeTab="profile" />
    </main>
  );
}

export function CitizenProfile() {
  return (
    <CitizenSessionGuard>
      <CitizenProfileContent />
    </CitizenSessionGuard>
  );
}
