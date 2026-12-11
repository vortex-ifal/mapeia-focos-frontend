"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";

import { DesktopNavigationRail } from "@/components/manager/navigation/DesktopNavigationRail";
import { ManagerHomeShortcut } from "@/components/manager/navigation/ManagerHomeShortcut";
import { PriorityActionPanel } from "@/components/manager/priority/PriorityActionPanel";
import { PriorityContextPanel } from "@/components/manager/priority/PriorityContextPanel";
import {
  canDefineOccurrencePriority,
  mapOccurrenceToPriority,
} from "@/controllers/manager/priority.controller";
import {
  getOccurrenceForPriority,
  updateOccurrencePriority,
} from "@/services/api/priority.service";
import type { OperationalPriority } from "@/types/operations";
import type { PriorityOccurrenceResponse } from "@/types/priority";

type PrioritySelectionOverride = {
  occurrenceId: string;
  priority: OperationalPriority;
};

export function ManualPriority() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const occurrenceId = searchParams.get("occurrenceId")?.trim() || null;

  const [selectionOverride, setSelectionOverride] =
    useState<PrioritySelectionOverride | null>(null);

  const occurrenceQuery = useQuery({
    queryKey: ["priority", "occurrence", occurrenceId],
    queryFn: () => getOccurrenceForPriority(occurrenceId as string),
    enabled: Boolean(occurrenceId),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const occurrence = occurrenceQuery.data
    ? mapOccurrenceToPriority(occurrenceQuery.data)
    : null;

  const selectedPriority =
    occurrence &&
    occurrenceId &&
    selectionOverride?.occurrenceId === occurrenceId
      ? selectionOverride.priority
      : (occurrence?.priority ?? null);

  const priorityAllowed = occurrence
    ? canDefineOccurrencePriority(occurrence)
    : false;

  const priorityMutation = useMutation({
    mutationFn: (priority: OperationalPriority) =>
      updateOccurrencePriority(occurrenceId as string, priority),

    onSuccess: (_, priority) => {
      queryClient.setQueryData<PriorityOccurrenceResponse>(
        ["priority", "occurrence", occurrenceId],
        (currentOccurrence) => {
          if (!currentOccurrence) {
            return currentOccurrence;
          }

          return {
            ...currentOccurrence,
            priority,
          };
        },
      );

      /*
       * Invalidate the occurrence details cache so that the detail screen
       * receives the updated priority when the user returns.
       */
      void queryClient.invalidateQueries({
        queryKey: ["manager", "occurrence", occurrenceId],
      });

      toast.success("Prioridade definida com sucesso.");

      /*
       * T033 -> T035
       *
       * After the occurrence receives a priority, the next operational step
       * is assigning an agent.
       */
      router.push(
        `/central-operacional/atribuicao?occurrenceId=${encodeURIComponent(
          occurrenceId as string,
        )}`,
      );
    },
  });

  const mutationError =
    priorityMutation.error instanceof Error
      ? priorityMutation.error.message
      : null;

  function handleSelectPriority(priority: OperationalPriority) {
    if (!occurrenceId) {
      return;
    }

    setSelectionOverride({
      occurrenceId,
      priority,
    });
  }

  function handleSubmit() {
    if (
      !occurrenceId ||
      !selectedPriority ||
      !priorityAllowed ||
      priorityMutation.isPending
    ) {
      return;
    }

    priorityMutation.mutate(selectedPriority);
  }

  if (!occurrenceId) {
    return (
      <PriorityPageState
        message="Nenhuma ocorrência foi selecionada para definição de prioridade."
        error
      />
    );
  }

  if (occurrenceQuery.isPending) {
    return <PriorityPageState message="Carregando ocorrência..." />;
  }

  if (occurrenceQuery.isError) {
    const message =
      occurrenceQuery.error instanceof Error
        ? occurrenceQuery.error.message
        : "Não foi possível carregar a ocorrência.";

    return <PriorityPageState message={message} error />;
  }

  if (!occurrence) {
    return (
      <PriorityPageState
        message="A ocorrência selecionada não foi encontrada."
        error
      />
    );
  }

  return (
    <main
      className="
        min-h-dvh
        overflow-x-hidden
        bg-mf-canvas
        text-mf-ink
      "
    >
      <div
        className="
          mx-auto
          min-h-dvh
          w-full
          max-w-[1440px]
          px-5
          pb-5
          pt-[30px]
        "
      >
        <header
          className="
            grid
            h-14
            grid-cols-[64px_minmax(0,1fr)]
            gap-3
          "
        >
          <ManagerHomeShortcut className="ml-1" />

          <div
            className="
              flex
              items-center
              gap-3
              pt-1
            "
          >
            <Link
              href={`/central-operacional/ocorrencias/${encodeURIComponent(
                occurrenceId,
              )}`}
              aria-label="Voltar para detalhes da ocorrência"
              title="Voltar"
              className="
                flex
                h-9
                w-9
                shrink-0
                items-center
                justify-center
                rounded-[10px]
                text-mf-info
                transition-colors
                hover:bg-mf-subtle
                hover:text-mf-primary
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-mf-primary
                focus-visible:ring-offset-2
              "
            >
              <ChevronLeft size={24} strokeWidth={1.8} aria-hidden="true" />
            </Link>

            <h1
              className="
                text-[30px]
                font-extrabold
                leading-[1.2]
                tracking-[-0.6px]
              "
            >
              Definir prioridade
            </h1>
          </div>
        </header>

        <div
          className="
            mt-6
            grid
            min-w-0
            grid-cols-1
            gap-4
            lg:grid-cols-[64px_minmax(0,1fr)]
            lg:gap-3
          "
        >
          <DesktopNavigationRail />

          <div
            className="
              grid
              min-w-0
              grid-cols-1
              gap-4

              md:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.95fr)]

              lg:h-[calc(100dvh-132px)]
              lg:min-h-[620px]
              lg:max-h-[768px]
              lg:grid-cols-[minmax(420px,720px)_minmax(360px,560px)]
            "
          >
            <PriorityContextPanel occurrence={occurrence} />

            <PriorityActionPanel
              selectedPriority={selectedPriority}
              saving={priorityMutation.isPending}
              disabled={!priorityAllowed}
              errorMessage={
                !priorityAllowed
                  ? "A prioridade só pode ser definida para ocorrências validadas ou pendentes de reprogramação."
                  : mutationError
              }
              onSelect={handleSelectPriority}
              onSubmit={handleSubmit}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

type PriorityPageStateProps = {
  message: string;
  error?: boolean;
};

function PriorityPageState({ message, error = false }: PriorityPageStateProps) {
  return (
    <main
      className="
        min-h-dvh
        bg-mf-canvas
        px-5
        py-[30px]
        text-mf-ink
      "
    >
      <div
        className="
          mx-auto
          w-full
          max-w-[1440px]
        "
      >
        <header className="flex items-center gap-4">
          <ManagerHomeShortcut />

          <h1
            className="
              text-[30px]
              font-extrabold
              tracking-[-0.6px]
            "
          >
            Definir prioridade
          </h1>
        </header>

        <div
          className="
            mt-6
            max-w-[520px]
            rounded-[16px]
            border
            border-mf-border
            bg-white
            p-5
          "
        >
          <p
            className={
              error
                ? "text-mf-body-sm text-mf-danger"
                : "text-mf-body-sm text-mf-muted"
            }
          >
            {message}
          </p>
        </div>
      </div>
    </main>
  );
}