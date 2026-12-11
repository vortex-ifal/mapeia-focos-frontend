import { OperationsQueueCard } from "@/components/manager/operations/OperationsQueueCard";
import { FilterButton } from "@/components/ui/FilterButton";
import type { OperationalOccurrence } from "@/types/operations";

type OperationsQueueProps = {
  occurrences: OperationalOccurrence[];
  selectedOccurrenceId: string | null;
  onSelectOccurrence: (occurrenceId: string) => void;
  loading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
};

export function OperationsQueue({
  occurrences,
  selectedOccurrenceId,
  onSelectOccurrence,
  loading = false,
  errorMessage = null,
  onRetry,
}: OperationsQueueProps) {
  return (
    <section
      aria-labelledby="operations-queue-title"
      aria-busy={loading}
      className="
        flex
        h-[640px]
        w-full
        min-w-0
        flex-col
        overflow-hidden
        rounded-[16px]
        border
        border-mf-border
        bg-white
        p-4
        lg:h-full
        lg:min-h-0
      "
    >
      <div
        className="
          flex
          shrink-0
          items-start
          justify-between
          gap-3
        "
      >
        <div className="min-w-0">
          <h2
            id="operations-queue-title"
            className="
              text-mf-h3
              font-bold
              leading-[1.2]
              text-mf-ink
            "
          >
            Atenção agora
          </h2>

          <p
            className="
              mt-1
              text-mf-caption
              leading-[1.35]
              text-mf-muted
            "
          >
            Fila operacional priorizada
          </p>
        </div>

        <FilterButton label="Filtros" disabled />
      </div>

      <div
        className="
          mt-[18px]
          flex
          min-h-0
          flex-1
          flex-col
          gap-[10px]
          overflow-y-auto
          pr-1
        "
      >
        {loading ? (
          <div
            className="
              rounded-[12px]
              border
              border-mf-border
              bg-mf-canvas
              px-4
              py-8
              text-center
              text-mf-caption
              text-mf-muted
            "
          >
            Carregando fila operacional...
          </div>
        ) : null}

        {!loading && errorMessage ? (
          <div
            role="alert"
            className="
              rounded-[12px]
              border
              border-mf-danger-soft
              bg-mf-danger-soft
              px-4
              py-5
            "
          >
            <p
              className="
                text-mf-caption
                leading-[1.45]
                text-mf-danger
              "
            >
              {errorMessage}
            </p>

            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="
                  mt-3
                  text-mf-caption
                  font-bold
                  text-mf-danger
                  underline
                  underline-offset-2
                "
              >
                Tentar novamente
              </button>
            ) : null}
          </div>
        ) : null}

        {!loading && !errorMessage && occurrences.length === 0 ? (
          <div
            className="
              rounded-[12px]
              border
              border-dashed
              border-mf-border
              px-4
              py-8
              text-center
              text-mf-caption
              text-mf-muted
            "
          >
            Nenhuma ocorrência aguardando triagem.
          </div>
        ) : null}

        {!loading && !errorMessage
          ? occurrences.map((occurrence) => (
              <OperationsQueueCard
                key={occurrence.id}
                occurrence={occurrence}
                selected={occurrence.id === selectedOccurrenceId}
                onSelect={() => onSelectOccurrence(occurrence.id)}
                className="h-[106px]"
              />
            ))
          : null}
      </div>
    </section>
  );
}