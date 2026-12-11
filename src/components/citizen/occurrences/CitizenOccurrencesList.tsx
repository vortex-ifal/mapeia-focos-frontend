"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Loader2, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { CitizenBottomNav } from "@/components/citizen/navigation/CitizenBottomNav";
import { CitizenPageHeader } from "@/components/citizen/navigation/CitizenPageHeader";
import { CitizenSessionGuard } from "@/components/citizen/navigation/CitizenSessionGuard";
import { resolveStatusConfig } from "@/components/citizen/occurrence/OccurrenceStatus";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  CITIZEN_HOME_ROUTE,
  CITIZEN_OCCURRENCES_ROUTE,
  clearAuthSession,
  LOGIN_ROUTE,
} from "@/controllers/auth.controller";
import {
  CITIZEN_OCCURRENCES_QUERY_KEY,
  fetchCitizenOccurrences,
  formatCitizenOccurrenceLocation,
  formatCitizenShortDate,
} from "@/controllers/citizen/my-occurrences.controller";
import { CitizenApiError } from "@/services/api/citizen.service";

function CitizenOccurrencesListContent() {
  const router = useRouter();

  const {
    data: occurrences = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: CITIZEN_OCCURRENCES_QUERY_KEY,
    queryFn: fetchCitizenOccurrences,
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
      : "Não foi possível carregar suas ocorrências.";

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div
        className="
          mx-auto
          flex
          min-h-dvh
          w-full
          flex-col
          px-[18px]
          pb-[104px]
          pt-[18px]
          md:max-w-[760px]
          md:px-8
          max-[360px]:px-4
        "
      >
        <CitizenPageHeader
          title="Minhas ocorrências"
          backHref={CITIZEN_HOME_ROUTE}
          backAriaLabel="Voltar para o início"
        />

        {isLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-mf-muted">
            <Loader2 size={28} className="animate-spin text-mf-primary" />
            <p className="text-mf-body-sm font-medium">
              Carregando ocorrências...
            </p>
          </div>
        ) : error ? (
          <section className="mt-[18px] flex flex-col gap-[14px]">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-[14px] border border-[#F2C2B8] bg-[#FDF0ED] p-[16px] text-mf-primary"
            >
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="text-mf-body-sm font-semibold">{errorMessage}</p>
                <p className="mt-1 text-mf-label text-[#A83820]">
                  Verifique sua conexão e tente novamente.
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
          </section>
        ) : occurrences.length === 0 ? (
          <section className="mt-[14px] flex flex-col gap-[14px]">
            <div className="flex flex-col items-center rounded-[16px] border border-mf-border bg-white px-6 py-[48px] text-center">
              <Search
                size={24}
                strokeWidth={1.8}
                className="text-mf-ink"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-[18px] font-bold leading-[24px] text-mf-ink">
                Você ainda não tem ocorrências
              </h2>
              <p className="mt-2 max-w-[260px] text-mf-label leading-[1.45] text-mf-muted">
                Quando você registrar uma ocorrência com sua conta, ela
                aparecerá aqui.
              </p>
            </div>

            <Button
              href="/nova-ocorrencia"
              className="min-h-[52px] w-full rounded-[14px]"
            >
              Registrar primeira ocorrência
            </Button>
          </section>
        ) : (
          <section className="mt-[14px] flex flex-col gap-[14px]">
            <div>
              <span className="inline-flex w-fit items-center rounded-full bg-[#EFE9DF] px-3 py-1 text-mf-caption font-medium text-mf-info">
                {occurrences.length}{" "}
                {occurrences.length === 1 ? "ocorrência" : "ocorrências"}
              </span>
            </div>

            <ul className="flex flex-col gap-[12px]">
              {occurrences.map((occurrence) => {
                const statusConfig = resolveStatusConfig(occurrence.status.key);

                return (
                  <li key={occurrence.id}>
                    <Link
                      href={`${CITIZEN_OCCURRENCES_ROUTE}/${encodeURIComponent(occurrence.id)}`}
                      className="
                        block
                        rounded-[14px]
                        border
                        border-mf-border
                        bg-white
                        p-[16px]
                        no-underline
                        transition
                        hover:border-[#D8CEC4]
                        active:scale-[0.995]
                        focus-visible:outline-none
                        focus-visible:ring-2
                        focus-visible:ring-mf-primary
                        focus-visible:ring-offset-2
                        focus-visible:ring-offset-mf-canvas
                      "
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[15px] font-bold leading-[20px] text-mf-ink">
                          #{occurrence.protocol.toUpperCase()}
                        </span>

                        <StatusBadge
                          label={statusConfig.badgeLabel}
                          className="h-7 bg-mf-info-soft px-3 py-1 text-mf-caption font-semibold text-mf-info"
                        />
                      </div>

                      <p className="mt-[8px] text-mf-caption leading-[16px] text-mf-muted">
                        {formatCitizenShortDate(occurrence.createdAt)}
                      </p>

                      <p className="mt-[8px] text-mf-label font-semibold leading-[18px] text-mf-ink">
                        {formatCitizenOccurrenceLocation(occurrence.address)}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <Button
              href="/nova-ocorrencia"
              className="mt-[2px] min-h-[52px] w-full rounded-[14px]"
            >
              Registrar nova ocorrência
            </Button>
          </section>
        )}
      </div>

      <CitizenBottomNav activeTab="occurrences" />
    </main>
  );
}

export function CitizenOccurrencesList() {
  return (
    <CitizenSessionGuard>
      <CitizenOccurrencesListContent />
    </CitizenSessionGuard>
  );
}
