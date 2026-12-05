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
  getAuthSession,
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

  const sessionUser = getAuthSession();

  const {
    data: profile,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: CITIZEN_PROFILE_QUERY_KEY,
    queryFn: fetchCitizenProfile,
    placeholderData: sessionUser
      ? {
          id: sessionUser.id,
          name: sessionUser.name,
          email: sessionUser.email,
        }
      : undefined,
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
    <main className="min-h-dvh bg-[#FBF8F2] text-[#171717]">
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

        {isLoading && !profile ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-[#716B67]">
            <Loader2 size={28} className="animate-spin text-[#C94F32]" />
            <p className="text-[14px] font-medium">Carregando perfil...</p>
          </div>
        ) : error && !profile ? (
          <section className="mt-2 flex flex-col gap-[14px]">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-[14px] border border-[#F2C2B8] bg-[#FDF0ED] p-[16px] text-[#C94F32]"
            >
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="text-[14px] font-semibold">{errorMessage}</p>
                <p className="mt-1 text-[13px] text-[#A83820]">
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
                className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full bg-[#EFEAE2] text-[#171717]"
              >
                <User size={24} strokeWidth={1.8} />
              </div>

              <div>
                <h2 className="text-[18px] font-bold leading-[23px] text-[#171717]">
                  {profile.name}
                </h2>
                <p className="mt-[2px] text-[13px] leading-[18px] text-[#716B67]">
                  Conta do cidadão
                </p>
              </div>
            </section>

            <section className="flex flex-col gap-[12px]">
              <div className="rounded-[14px] border border-[#E9E0D4] bg-white px-[14px] py-[12px]">
                <span className="block text-[12px] font-medium leading-[16px] text-[#716B67]">
                  Nome de exibição
                </span>
                <p className="mt-[4px] text-[14px] leading-[20px] text-[#584A57]">
                  {profile.name}
                </p>
              </div>

              <div className="rounded-[14px] border border-[#E9E0D4] bg-white px-[14px] py-[12px]">
                <span className="block text-[12px] font-medium leading-[16px] text-[#716B67]">
                  E-mail
                </span>
                <p className="mt-[4px] break-all text-[14px] leading-[20px] text-[#584A57]">
                  {profile.email}
                </p>
              </div>
            </section>

            <aside className="flex items-start gap-[12px] rounded-[14px] border border-[#E5DDD2] bg-[#EFEAE2] px-[14px] py-[14px]">
              <Eye
                size={18}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0 text-[#171717]"
                aria-hidden="true"
              />
              <p className="text-[12px] leading-[1.45] text-[#4E4750]">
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
