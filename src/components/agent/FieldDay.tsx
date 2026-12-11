"use client";

import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { LogoutButton } from "@/components/auth/LogoutButton";
import {
  AUTH_EVENT,
  clearAuthSession,
  getAuthSession,
  hasActiveAgentSession,
  LOGIN_ROUTE,
} from "@/controllers/auth.controller";
import {
  listDraftEntries,
  listQueuedInspections,
  OFFLINE_CHANGE_EVENT,
} from "@/services/offline/agent-offline.db";
import {
  formatCardNumber,
  formatWaitingTime,
  getPriorityPresentation,
  getSavedOfflineSurveySnapshot,
  handleResumeSavedSurvey,
  mapDashboardResponseToFieldDayData,
  subscribeToSavedOfflineSurvey,
} from "@/controllers/agent/field-day.controller";
import { getAgentDashboard } from "@/services/api/field-day.service";

export function FieldDay() {
  const router = useRouter();
  const [sessionChecked, setSessionChecked] = useState(false);
  const [resumeOccurrenceId, setResumeOccurrenceId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      const agentId = getAuthSession()?.id;
      if (!agentId) return;
      void Promise.all([
        listDraftEntries(agentId),
        listQueuedInspections(agentId),
      ])
        .then(([entries, queuedJobs]) => {
          if (!alive) return;
          const queuedIds = new Set(queuedJobs.map((job) => job.occurrenceId));
          const saved = entries.find(
            (entry) =>
              !queuedIds.has(entry.occurrenceId) &&
              Boolean(
                entry.draft.condition ||
                  entry.draft.actionsTaken ||
                  entry.draft.notes ||
                  entry.draft.outcome,
              ),
          );
          setResumeOccurrenceId(saved?.occurrenceId ?? null);
        })
        .catch(() => {});
    };
    window.addEventListener(OFFLINE_CHANGE_EVENT, refresh);
    refresh();
    return () => {
      alive = false;
      window.removeEventListener(OFFLINE_CHANGE_EVENT, refresh);
    };
  }, []);

  useEffect(() => {
    let redirecting = false;
    function validateSession() {
      if (redirecting) return;
      if (!hasActiveAgentSession()) {
        redirecting = true;
        setSessionChecked(false);
        clearAuthSession();
        window.location.replace(LOGIN_ROUTE);
        return;
      }

      setSessionChecked(true);
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        validateSession();
      }
    }

    validateSession();
    window.addEventListener("pageshow", validateSession);
    window.addEventListener("popstate", validateSession);
    window.addEventListener("focus", validateSession);
    window.addEventListener(AUTH_EVENT, validateSession);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pageshow", validateSession);
      window.removeEventListener("popstate", validateSession);
      window.removeEventListener("focus", validateSession);
      window.removeEventListener(AUTH_EVENT, validateSession);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const surveySnapshot = useSyncExternalStore(
    subscribeToSavedOfflineSurvey,
    getSavedOfflineSurveySnapshot,
    () => "empty",
  );

  const hasSavedSurvey = surveySnapshot === "saved" || resumeOccurrenceId !== null;

  const dashboardQuery = useQuery({
    queryKey: ["agent", "dashboard"],
    queryFn: getAgentDashboard,
    enabled: sessionChecked,
    networkMode: "always",
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const data = useMemo(() => {
    return mapDashboardResponseToFieldDayData(dashboardQuery.data);
  }, [dashboardQuery.data]);

  const { stats, nextPriority } = data;

  const priorityPresentation = useMemo(() => {
    return getPriorityPresentation(nextPriority?.priority ?? null);
  }, [nextPriority?.priority]);

  if (!sessionChecked) {
    return <main className="min-h-dvh bg-[#FBF8F2]" aria-busy="true" />;
  }

  return (
    <main className="min-h-dvh bg-[#FBF8F2] text-[#171717]">
      <div
        className="
          mx-auto
          flex
          min-h-dvh
          w-full
          max-w-[420px]
          flex-col
          px-[18px]
          pb-8
          pt-6
          max-[360px]:px-4
        "
      >
        <header
          className="
            flex
            items-center
            justify-between
            gap-3
          "
        >
          <div
            className="
              flex
              min-w-0
              items-center
              gap-2
            "
          >
            <Image
              src="/brand/logo-horizontal.svg"
              alt="Mapeia Focos"
              width={128}
              height={30}
              className="h-auto w-[128px]"
              priority
            />

            <span
              className="
                whitespace-nowrap
                text-[13px]
                font-bold
                tracking-wider
                text-[#C94F32]
              "
            >
              / AGENTE
            </span>
          </div>

          <LogoutButton hasUnsavedDraft={hasSavedSurvey} />
        </header>

        <section className="mt-6">
          <h1
            className="
              text-[30px]
              font-bold
              leading-[1.25]
              tracking-[-0.6px]
              text-[#171717]
              max-[360px]:text-[26px]
            "
          >
            Seu dia em campo
          </h1>

          <p
            className="
              mt-1.5
              text-[14px]
              leading-[1.4]
              text-[#716B67]
            "
          >
            Acompanhe o que precisa de atenção e retome suas atividades.
          </p>
        </section>

        {dashboardQuery.isError ? (
          <div
            role="alert"
            className="
              mt-4
              rounded-[14px]
              border
              border-[#F8E3E0]
              bg-[#F8E3E0]
              p-4
              text-left
            "
          >
            <p className="text-[12px] leading-5 text-[#9D352D]">
              {dashboardQuery.error instanceof Error
                ? dashboardQuery.error.message
                : "Não foi possível carregar as atividades do dia da API."}
            </p>

            <button
              type="button"
              onClick={() => {
                void dashboardQuery.refetch();
              }}
              className="
                mt-2
                text-[12px]
                font-bold
                text-[#9D352D]
                underline
                underline-offset-2
              "
            >
              Tentar novamente
            </button>
          </div>
        ) : null}

        {dashboardQuery.isPending ? (
          <div
            className="
              mt-4
              rounded-[14px]
              border
              border-[#E9E0D4]
              bg-white
              p-4
              text-center
              text-[13px]
              text-[#716B67]
            "
          >
            Carregando informações do dia...
          </div>
        ) : null}

        <section
          aria-label="Resumo numérico de atividades"
          className="mt-6 grid grid-cols-3 gap-2.5 max-[360px]:gap-2"
        >
          <div
            className="
              flex
              min-h-[88px]
              flex-col
              justify-between
              rounded-[10px]
              border
              border-[#E9E0D4]
              bg-white
              p-3
              max-[360px]:p-2.5
            "
          >
            <span
              className="
                text-[23px]
                font-bold
                leading-none
                tracking-tight
                text-[#171717]
              "
            >
              {dashboardQuery.isPending || dashboardQuery.isError
                ? "—"
                : formatCardNumber(stats.assignedActivitiesCount)}
            </span>

            <span
              className="
                mt-2
                text-[11px]
                leading-[1.3]
                text-[#716B67]
              "
            >
              atividades atribuídas
            </span>
          </div>

          <div
            className="
              flex
              min-h-[88px]
              flex-col
              justify-between
              rounded-[10px]
              border
              border-[#E9E0D4]
              bg-white
              p-3
              max-[360px]:p-2.5
            "
          >
            <span
              className="
                text-[23px]
                font-bold
                leading-none
                tracking-tight
                text-[#171717]
              "
            >
              {dashboardQuery.isPending || dashboardQuery.isError
                ? "—"
                : formatCardNumber(stats.highPriorityCount)}
            </span>

            <span
              className="
                mt-2
                text-[11px]
                leading-[1.3]
                text-[#716B67]
              "
            >
              prioridade alta
            </span>
          </div>

          <div
            className="
              flex
              min-h-[88px]
              flex-col
              justify-between
              rounded-[10px]
              border
              border-[#E9E0D4]
              bg-white
              p-3
              max-[360px]:p-2.5
            "
          >
            <span
              className="
                text-[23px]
                font-bold
                leading-none
                tracking-tight
                text-[#171717]
              "
            >
              {dashboardQuery.isPending || dashboardQuery.isError
                ? "—"
                : formatCardNumber(stats.indicatedInspectionsCount)}
            </span>

            <span
              className="
                mt-2
                text-[11px]
                leading-[1.3]
                text-[#716B67]
              "
            >
              vistoria indicada
            </span>
          </div>
        </section>

        <section aria-labelledby="next-priority-title" className="mt-6">
          <div className="flex items-center justify-between">
            <h2
              id="next-priority-title"
              className="
                text-[18px]
                font-bold
                leading-tight
                text-[#171717]
              "
            >
              Próxima prioridade
            </h2>

            {nextPriority && priorityPresentation.label ? (
              <span
                className={clsx(
                  "flex h-7 items-center rounded-full px-3 text-[12px] font-semibold",
                  priorityPresentation.badgeClassName,
                )}
              >
                {priorityPresentation.label}
              </span>
            ) : null}
          </div>

          {nextPriority ? (
            <div
              className={clsx(
                "mt-3 rounded-[16px] p-4 text-left",
                priorityPresentation.cardClassName,
              )}
            >
              <p
                className="
                  text-[14px]
                  font-bold
                  leading-tight
                  text-[#171717]
                "
              >
                {nextPriority.displayCode}
              </p>

              <p
                className="
                  mt-1
                  text-[13px]
                  font-semibold
                  leading-tight
                  text-[#171717]
                "
              >
                {nextPriority.statusName} · {nextPriority.neighborhood}
              </p>

              <p
                className="
                  mt-1
                  text-[12px]
                  leading-tight
                  text-[#716B67]
                "
              >
                {formatWaitingTime(nextPriority.waitingMinutes)}
                {" · próxima ação: "}
                {nextPriority.nextAction}
              </p>
            </div>
          ) : !dashboardQuery.isPending && !dashboardQuery.isError ? (
            <div
              className="
                mt-3
                rounded-[16px]
                border
                border-[#E9E0D4]
                bg-white
                p-4
                text-center
                text-[13px]
                text-[#716B67]
              "
            >
              Nenhuma ocorrência prioritária atribuída no momento.
            </div>
          ) : null}
        </section>

        <section
          aria-label="Ações do agente"
          className="mt-6 flex flex-col gap-3"
        >
          <Link
            href="/dia-em-campo/prioridades"
            className="
              flex
              h-[52px]
              w-full
              items-center
              justify-center
              rounded-[14px]
              bg-[#C94F32]
              px-4
              text-center
              text-[14px]
              font-bold
              text-white
              no-underline
              transition
              duration-150
              hover:bg-[#B9472E]
              active:scale-[0.99]
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-[#C94F32]
              focus-visible:ring-offset-2
            "
          >
            Ver prioridades do dia
          </Link>

          <Link
            href="/nova-ocorrencia"
            className="
              flex
              h-[52px]
              w-full
              items-center
              justify-center
              rounded-[14px]
              border
              border-[#E9E0D4]
              bg-white
              px-4
              text-center
              text-[14px]
              font-bold
              text-[#171717]
              no-underline
              transition
              duration-150
              hover:bg-[#F4EFE6]
              active:scale-[0.99]
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-[#C94F32]
              focus-visible:ring-offset-2
            "
          >
            Registrar ocorrência
          </Link>

          <button
            type="button"
            disabled={!hasSavedSurvey}
            aria-disabled={!hasSavedSurvey}
            onClick={()=>{
              if(resumeOccurrenceId) {
                const href=`/dia-em-campo/ocorrencias/${encodeURIComponent(resumeOccurrenceId)}/vistoria`;
                if(navigator.onLine)router.push(href);
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Cached offline pages require full document navigation.
                else window.location.assign(href);
              } else handleResumeSavedSurvey();
            }}
            className={clsx(
              `
                mt-1
                flex
                min-h-[44px]
                items-center
                self-center
                border-0
                bg-transparent
                p-0
                text-[14px]
                font-semibold
                underline
                underline-offset-2
                transition
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-[#C94F32]
                focus-visible:ring-offset-2
              `,
              hasSavedSurvey
                ? `
                    cursor-pointer
                    text-[#C94F32]
                    decoration-[#C94F32]
                    hover:opacity-80
                    active:scale-[0.99]
                  `
                : `
                    cursor-not-allowed
                    text-[#A8A29E]
                    decoration-[#A8A29E]
                    opacity-60
                  `,
            )}
          >
            Retomar vistoria salva
          </button>
        </section>
      </div>
    </main>
  );
}
