"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Loader2 } from "lucide-react";

import { CitizenBottomNav } from "@/components/citizen/navigation/CitizenBottomNav";
import { CitizenPageHeader } from "@/components/citizen/navigation/CitizenPageHeader";
import { CitizenSessionGuard } from "@/components/citizen/navigation/CitizenSessionGuard";
import { resolveStatusConfig } from "@/components/citizen/occurrence/OccurrenceStatus";
import { OccurrenceTimeline } from "@/components/citizen/occurrence/OccurrenceTimeline";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CITIZEN_OCCURRENCES_ROUTE } from "@/controllers/auth.controller";
import {
  fetchCitizenOccurrenceDetail,
  formatCitizenNumericDate,
  formatCitizenOccurrenceLocation,
  getCitizenOccurrenceDetailQueryKey,
} from "@/controllers/citizen/my-occurrences.controller";

type CitizenOccurrenceDetailProps = {
  occurrenceId: string;
};

function CitizenOccurrenceDetailContent({
  occurrenceId,
}: CitizenOccurrenceDetailProps) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: getCitizenOccurrenceDetailQueryKey(occurrenceId),
    queryFn: () => fetchCitizenOccurrenceDetail(occurrenceId),
  });

  const errorMessage =
    error instanceof Error
      ? error.message
      : "Não foi possível carregar os detalhes da ocorrência.";

  const statusConfig = resolveStatusConfig(data?.status.key);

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
          title="Detalhe da ocorrência"
          backHref={CITIZEN_OCCURRENCES_ROUTE}
          backAriaLabel="Voltar para minhas ocorrências"
        />

        {isLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-mf-muted">
            <Loader2 size={28} className="animate-spin text-mf-primary" />
            <p className="text-mf-body-sm font-medium">
              Carregando detalhes da ocorrência...
            </p>
          </div>
        ) : error || !data ? (
          <section className="mt-2 flex flex-col gap-[14px]">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-[14px] border border-[#F2C2B8] bg-[#FDF0ED] p-[16px] text-mf-primary"
            >
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="text-mf-body-sm font-semibold">{errorMessage}</p>
                <p className="mt-1 text-mf-label text-[#A83820]">
                  Verifique sua conexão ou volte para a lista de ocorrências.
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
              href={CITIZEN_OCCURRENCES_ROUTE}
              variant="secondary"
              className="min-h-[52px] w-full rounded-[14px]"
            >
              Voltar para minhas ocorrências
            </Button>
          </section>
        ) : (
          <>
            <div className="flex w-full flex-col gap-[4px] rounded-[14px] border border-mf-border bg-white p-[14px]">
              <span className="text-mf-caption font-medium leading-[16px] text-mf-muted">
                Referência
              </span>
              <p className="text-[15px] font-medium leading-[20px] text-mf-ink">
                {data.protocol.toUpperCase()}
              </p>
            </div>

            <div className="flex">
              <StatusBadge
                label={statusConfig.badgeLabel}
                className={statusConfig.badgeClass}
              />
            </div>

            <OccurrenceTimeline
              steps={statusConfig.steps}
              currentStepIndex={statusConfig.stepIndex}
              activeDotClassName={statusConfig.dotClass}
            />

            <section className="flex w-full flex-col gap-[6px] rounded-[16px] border border-mf-border bg-white p-[16px]">
              <h2 className="text-[17px] font-bold leading-[22px] text-mf-ink">
                {statusConfig.title}
              </h2>
              <p className="text-mf-label font-normal leading-[18px] text-mf-muted">
                {statusConfig.description}
              </p>
            </section>

            <section className="flex w-full flex-col gap-[4px] rounded-[16px] border border-mf-border bg-white p-[16px]">
              <p className="text-mf-body-sm font-bold leading-[20px] text-mf-ink">
                Registrada em {formatCitizenNumericDate(data.createdAt)}
              </p>
              <p className="text-mf-label font-normal leading-[18px] text-mf-muted">
                {formatCitizenOccurrenceLocation(data.address)}
              </p>
            </section>
          </>
        )}
      </div>

      <CitizenBottomNav activeTab="occurrences" />
    </main>
  );
}

export function CitizenOccurrenceDetail({
  occurrenceId,
}: CitizenOccurrenceDetailProps) {
  return (
    <CitizenSessionGuard>
      <CitizenOccurrenceDetailContent occurrenceId={occurrenceId} />
    </CitizenSessionGuard>
  );
}
