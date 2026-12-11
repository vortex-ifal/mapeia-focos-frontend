"use client";

import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { ChevronLeft, Map, Rows3 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { DayPrioritiesMap } from "@/components/agent/DayPrioritiesMap";
import { DayPriorityCard } from "@/components/agent/DayPriorityCard";
import { AUTH_EVENT, clearAuthSession, hasActiveAgentSession, LOGIN_ROUTE } from "@/controllers/auth.controller";
import {
  mapAgentOccurrence,
  sortAgentPriorities,
} from "@/controllers/agent/day-priorities.controller";
import { getAgentWorklist } from "@/services/api/agent-worklist.service";
import type {
  AgentPrioritiesSort,
  AgentPrioritiesView,
} from "@/types/agent-priorities";

export function DayPriorities() {
  const [sessionChecked, setSessionChecked] = useState(false);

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

  const [view, setView] = useState<AgentPrioritiesView>("list");

  const [sortBy, setSortBy] = useState<AgentPrioritiesSort>("default");

  const worklistQuery = useQuery({
    queryKey: ["agent", "priorities"],

    queryFn: getAgentWorklist,
    enabled: sessionChecked,
    networkMode: "always",

    staleTime: 30_000,

    refetchOnWindowFocus: false,

    retry: 1,
  });

  const occurrences = useMemo(
    () =>
      sortAgentPriorities(
        (worklistQuery.data ?? []).map(mapAgentOccurrence),
        sortBy,
      ),
    [worklistQuery.data, sortBy],
  );

  if (!sessionChecked) {
    return <main className="min-h-dvh bg-mf-canvas" aria-busy="true" />;
  }

  return (
    <main
      className="
        min-h-dvh
        bg-mf-canvas
        text-mf-ink
      "
    >
      <div
        className="
          mx-auto
          w-full
          max-w-[390px]
          px-[18px]
          pb-8
          pt-[18px]
          max-[360px]:px-4
        "
      >
        <header
          className="
            flex
            h-[52px]
            items-center
            gap-[10px]
          "
        >
          <Link
            href="/dia-em-campo"
            aria-label="Voltar para meu trabalho"
            title="Voltar"
            className="
              flex
              h-11
              w-11
              shrink-0
              items-center
              justify-center
              rounded-[12px]
              border
              border-mf-border
              bg-white
              text-mf-ink
              transition-colors
              hover:bg-mf-subtle
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-mf-primary
              focus-visible:ring-offset-2
            "
          >
            <ChevronLeft size={20} strokeWidth={1.8} aria-hidden="true" />
          </Link>

          <span
            className="
              text-[18px]
              font-bold
              leading-tight
            "
          >
            Meu trabalho
          </span>
        </header>

        <section
          className="
            mt-[14px]
          "
        >
          <h1
            className="
              text-mf-h2
              font-extrabold
              leading-[31px]
              tracking-[-0.4px]
            "
          >
            Prioridades do dia
          </h1>

          <p
            className="
              mt-1
              text-mf-caption
              leading-[17px]
              text-mf-muted
            "
          >
            Veja suas ocorrências atribuídas e identifique o que precisa de
            atenção primeiro.
          </p>
        </section>

        <div
          className="
            mt-4
            flex
            h-[42px]
            w-fit
            items-center
            rounded-[12px]
            border
            border-mf-border
            bg-white
            p-[5px]
          "
        >
          <button
            type="button"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
            className={clsx(
              `
                flex
                h-8
                items-center
                justify-center
                gap-[5px]
                rounded-[9px]
                px-3
                text-mf-caption
                font-semibold
                transition-colors
              `,
              view === "list"
                ? `
                    bg-mf-subtle
                    text-mf-ink
                  `
                : `
                    bg-transparent
                    text-mf-muted
                  `,
            )}
          >
            <Rows3 size={14} strokeWidth={1.8} aria-hidden="true" />
            Lista
          </button>

          <button
            type="button"
            aria-pressed={view === "map"}
            onClick={() => setView("map")}
            className={clsx(
              `
                flex
                h-8
                items-center
                justify-center
                gap-[5px]
                rounded-[9px]
                px-3
                text-mf-caption
                font-semibold
                transition-colors
              `,
              view === "map"
                ? `
                    bg-mf-subtle
                    text-mf-ink
                  `
                : `
                    bg-transparent
                    text-mf-muted
                  `,
            )}
          >
            <Map size={14} strokeWidth={1.8} aria-hidden="true" />
            Mapa
          </button>
        </div>

        <div className="mt-4">
          <p
            className="
              text-mf-caption
              font-semibold
              uppercase
              tracking-[0.06em]
              text-mf-muted
            "
          >
            Ordenar por
          </p>

          <div
            className="
              mt-2
              flex
              gap-2
            "
          >
            <button
              type="button"
              aria-pressed={sortBy === "area"}
              onClick={() => setSortBy(sortBy === "area" ? "default" : "area")}
              className={clsx(
                `
                  flex
                  h-10
                  items-center
                  rounded-[12px]
                  border
                  px-[13px]
                  text-mf-caption
                  font-semibold
                  transition-colors
                `,
                sortBy === "area"
                  ? `
                      border-mf-primary
                      bg-mf-warning-soft
                      text-mf-ink
                    `
                  : `
                      border-mf-border
                      bg-white
                      text-mf-ink
                    `,
              )}
            >
              Área
            </button>

            <button
              type="button"
              aria-pressed={sortBy === "status"}
              onClick={() =>
                setSortBy(sortBy === "status" ? "default" : "status")
              }
              className={clsx(
                `
                  flex
                  h-10
                  items-center
                  rounded-[12px]
                  border
                  px-[13px]
                  text-mf-caption
                  font-semibold
                  transition-colors
                `,
                sortBy === "status"
                  ? `
                      border-mf-primary
                      bg-mf-warning-soft
                      text-mf-ink
                    `
                  : `
                      border-mf-border
                      bg-white
                      text-mf-ink
                    `,
              )}
            >
              Status
            </button>
          </div>
        </div>

        <section aria-label="Ocorrências atribuídas" className="mt-4">
          {worklistQuery.isPending ? (
            <div
              className="
                rounded-[12px]
                border
                border-mf-border
                bg-white
                px-4
                py-10
                text-center
                text-mf-caption
                text-mf-muted
              "
            >
              Carregando prioridades...
            </div>
          ) : null}

          {worklistQuery.isError ? (
            <div
              role="alert"
              className="
                rounded-[12px]
                border
                border-mf-danger-soft
                bg-mf-danger-soft
                p-4
              "
            >
              <p
                className="
                  text-mf-caption
                  leading-5
                  text-mf-danger
                "
              >
                {worklistQuery.error instanceof Error
                  ? worklistQuery.error.message
                  : "Não foi possível carregar as prioridades."}
              </p>

              <button
                type="button"
                onClick={() => {
                  void worklistQuery.refetch();
                }}
                className="
                  mt-2
                  text-mf-caption
                  font-bold
                  text-mf-danger
                  underline
                  underline-offset-2
                "
              >
                Tentar novamente
              </button>
            </div>
          ) : null}

          {!worklistQuery.isPending &&
          !worklistQuery.isError &&
          occurrences.length === 0 ? (
            <div
              className="
                rounded-[12px]
                border
                border-mf-border
                bg-white
                px-4
                py-10
                text-center
              "
            >
              <p
                className="
                  text-mf-label
                  font-semibold
                  text-mf-ink
                "
              >
                Nenhuma ocorrência atribuída
              </p>

              <p
                className="
                  mt-1
                  text-mf-caption
                  leading-5
                  text-mf-muted
                "
              >
                Quando uma ocorrência for encaminhada para você, ela aparecerá
                aqui.
              </p>
            </div>
          ) : null}

          {!worklistQuery.isPending &&
          !worklistQuery.isError &&
          occurrences.length > 0 ? (
            view === "list" ? (
              <div
                className="
                  flex
                  flex-col
                  gap-[12px]
                "
              >
                {occurrences.map((occurrence) => (
                  <DayPriorityCard
                    key={occurrence.id}
                    occurrence={occurrence}
                  />
                ))}
              </div>
            ) : (
              <DayPrioritiesMap occurrences={occurrences} />
            )
          ) : null}
        </section>
      </div>
    </main>
  );
}