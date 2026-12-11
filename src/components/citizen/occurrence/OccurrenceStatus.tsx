"use client";

import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import {
  DEFAULT_TIMELINE_STEPS,
  OccurrenceTimeline,
  REJECTED_TIMELINE_STEPS,
} from "./OccurrenceTimeline";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  getQueriedOccurrenceStatusSnapshot,
  searchOccurrenceByProtocol,
  subscribeToQueriedOccurrenceStatus,
} from "@/controllers/citizen/occurrence.controller";
import type {
  OccurrenceStatusKey,
  OccurrenceStatusResponse,
} from "@/types/occurrence";

export interface OccurrenceStatusProps {
  protocol: string;
  initialData?: OccurrenceStatusResponse;
  statusOverride?: OccurrenceStatusKey | string;
}

export interface StatusVisualConfig {
  steps: readonly string[];
  stepIndex: number;
  badgeLabel: string;
  badgeClass: string;
  dotClass: string;
  title: string;
  description: string;
}

export function resolveStatusConfig(
  statusKey?: OccurrenceStatusKey | string,
): StatusVisualConfig {
  const normalized = (statusKey || "").toLowerCase().trim();

  switch (normalized) {
    case "under_review":
      return {
        steps: DEFAULT_TIMELINE_STEPS,
        stepIndex: 1,
        badgeLabel: "Em análise",
        badgeClass: "bg-mf-warning-soft text-mf-warning",
        dotClass: "bg-mf-warning",
        title: "Em análise",
        description:
          "A equipe está verificando localização, evidências e contexto.",
      };

    case "forwarded_for_inspection":
    case "pending_rescheduling":
    case "accepted":
      return {
        steps: DEFAULT_TIMELINE_STEPS,
        stepIndex: 2,
        badgeLabel: "Vistoria prevista",
        badgeClass: "bg-mf-info-soft text-mf-info",
        dotClass: "bg-mf-info",
        title: "Vistoria prevista",
        description:
          "A ocorrência avançou para atendimento em campo. A forma exata de agendamento depende da operação local.",
      };

    case "resolved":
      return {
        steps: DEFAULT_TIMELINE_STEPS,
        stepIndex: 3,
        badgeLabel: "Resolvida",
        badgeClass: "bg-[#EBF3EF] text-mf-success",
        dotClass: "bg-mf-success",
        title: "Resolvida",
        description: "A equipe registrou a conclusão do atendimento.",
      };

    case "rejected":
      return {
        steps: REJECTED_TIMELINE_STEPS,
        stepIndex: 2,
        badgeLabel: "Reprovada",
        badgeClass: "bg-[#FDF0ED] text-mf-primary",
        dotClass: "bg-mf-primary",
        title: "Reprovada",
        description:
          "A ocorrência foi avaliada pela equipe e concluída sem necessidade de intervenção.",
      };

    case "registered":
    default:
      return {
        steps: DEFAULT_TIMELINE_STEPS,
        stepIndex: 0,
        badgeLabel: "Registrada",
        badgeClass: "bg-mf-info-soft text-mf-info",
        dotClass: "bg-mf-info",
        title: "Registrada",
        description: "Seu registro foi recebido e aguarda análise.",
      };
  }
}

export function OccurrenceStatus({
  protocol,
  initialData,
  statusOverride,
}: OccurrenceStatusProps) {
  const router = useRouter();

  const statusSnapshot = useSyncExternalStore(
    subscribeToQueriedOccurrenceStatus,
    getQueriedOccurrenceStatusSnapshot,
    () => null,
  );

  const cachedData = useMemo<OccurrenceStatusResponse | null>(() => {
    if (!statusSnapshot) {
      return null;
    }
    try {
      const parsed = JSON.parse(statusSnapshot) as OccurrenceStatusResponse;
      if (parsed.protocol.toLowerCase() === protocol.toLowerCase()) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }, [statusSnapshot, protocol]);

  const [fetchedData, setFetchedData] =
    useState<OccurrenceStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState(!initialData && !statusOverride);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const data = initialData ?? cachedData ?? fetchedData;
  const showLoading = !data && !statusOverride && !errorMessage && isLoading;

  useEffect(() => {
    if (statusOverride || initialData || cachedData) {
      return;
    }

    let isMounted = true;

    searchOccurrenceByProtocol(protocol)
      .then((result) => {
        if (isMounted) {
          setFetchedData(result);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          if (err instanceof Error) {
            setErrorMessage(err.message);
          } else {
            setErrorMessage("Não foi possível carregar o status da ocorrência.");
          }
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [protocol, initialData, statusOverride, cachedData]);

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/acompanhar-referencia");
    }
  }

  const activeKey = statusOverride || data?.statusKey || "registered";
  const statusConfig = resolveStatusConfig(activeKey);
  const formattedProtocol = (data?.protocol || protocol).toUpperCase();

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
          pb-[22px]
          pt-[18px]
          md:max-w-[760px]
          md:px-8
          max-[360px]:px-4
        "
      >
        <header className="flex h-[52px] items-center gap-[10px]">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Voltar para busca de ocorrência"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-mf-border bg-white transition hover:bg-[#FDFCFA] active:scale-[0.98]"
          >
            <ArrowLeft size={20} className="text-mf-ink" />
          </button>

          <h1 className="text-[18px] font-bold leading-[23px] text-mf-ink">
            Acompanhar ocorrência
          </h1>
        </header>

        {showLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-mf-muted">
            <Loader2 size={32} className="animate-spin text-mf-primary" />
            <p className="text-mf-body-sm font-medium">Carregando andamento...</p>
          </div>
        ) : errorMessage ? (
          <section className="mt-2 flex flex-col gap-[14px]">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-[12px] border border-[#F2C2B8] bg-[#FDF0ED] p-[16px] text-mf-primary"
            >
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="text-mf-body-sm font-semibold">{errorMessage}</p>
                <p className="mt-1 text-mf-label text-[#A83820]">
                  Verifique o código ou tente novamente mais tarde.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBack}
              className="flex h-[52px] w-full items-center justify-center rounded-[14px] bg-mf-primary px-4 text-mf-body-sm font-bold text-white transition hover:bg-mf-primary-hover active:scale-[0.99]"
            >
              Fazer nova busca
            </button>
          </section>
        ) : (
          <>
            <div className="flex w-full flex-col gap-[6px] rounded-[12px] border border-mf-border bg-white p-[12px]">
              <span className="text-mf-caption font-semibold leading-[16px] text-mf-muted">
                Código de referência
              </span>
              <p className="text-mf-body-sm font-normal leading-[18px] text-mf-ink">
                {formattedProtocol}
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

            <div className="flex w-full flex-col gap-[8px] rounded-[16px] border border-mf-border bg-white p-[16px]">
              <h2 className="text-[17px] font-bold leading-[22px] text-mf-ink">
                {statusConfig.title}
              </h2>
              <p className="text-mf-label font-normal leading-[17px] text-mf-muted">
                {statusConfig.description}
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
