import { LocationSummary } from "@/components/manager/operations/LocationSummary";
import { MediaThumbnail } from "@/components/manager/operations/MediaThumbnail";
import { Button } from "@/components/ui/Button";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { OperationalOccurrence } from "@/types/operations";

type OccurrenceContextPanelProps = {
  occurrence: OperationalOccurrence | null;
  reviewHref: string | null;
  actionLabel?: string;
  sectionTitle?: string;
  sectionDescription?: string;
};

export function OccurrenceContextPanel({
  occurrence,
  reviewHref,
  actionLabel = "Revisar ocorrência",
  sectionTitle = "Triagem",
  sectionDescription = "Localização e status disponíveis para revisão.",
}: OccurrenceContextPanelProps) {
  if (!occurrence) {
    return (
      <aside
        className="
          h-[640px]
          w-full
          min-w-0
          rounded-[16px]
          border
          border-mf-border
          bg-white
          p-[17px]
          lg:h-full
          lg:min-h-0
        "
      >
        <p
          className="
            text-mf-caption
            font-semibold
            text-mf-muted
          "
        >
          Ocorrência selecionada
        </p>

        <div
          className="
            mt-8
            rounded-[12px]
            bg-mf-canvas
            p-4
          "
        >
          <p
            className="
              text-mf-caption
              leading-[1.45]
              text-mf-muted
            "
          >
            Selecione uma ocorrência na fila ou no mapa para visualizar os
            detalhes.
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-labelledby="selected-occurrence-title"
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
        p-[17px]
        lg:h-full
        lg:min-h-0
      "
    >
      <div
        className="
          min-h-0
          flex-1
          overflow-y-auto
          pr-1
        "
      >
        <p
          id="selected-occurrence-title"
          className="
            text-mf-caption
            font-semibold
            leading-[1.3]
            text-mf-muted
          "
        >
          Ocorrência selecionada
        </p>

        <h2
          className="
            mt-[7px]
            text-[25px]
            font-extrabold
            leading-[1.2]
            tracking-[-0.4px]
            text-mf-ink
          "
        >
          {occurrence.displayCode}
        </h2>

        <div
          className="
            mt-[13px]
            flex
            flex-wrap
            gap-[7px]
          "
        >
          {occurrence.priority ? (
            <PriorityBadge value={occurrence.priority} />
          ) : null}

          <StatusBadge
            label={
              occurrence.status.key === "pending_rescheduling"
                ? "Pendente / Reprogramação"
                : occurrence.status.name
            }
            className={
              occurrence.status.key === "pending_rescheduling"
                ? "bg-mf-warning-soft text-mf-warning"
                : undefined
            }
          />
        </div>

        <LocationSummary
          address={occurrence.address}
          context={
            occurrence.locationContext ??
            "Contexto complementar não disponível."
          }
          className="
            mt-4
            min-h-[88px]
          "
        />

        {occurrence.evidence.length > 0 ? (
          <div
            aria-label="Evidências da ocorrência"
            className="
              mt-[10px]
              flex
              gap-2
            "
          >
            {occurrence.evidence.slice(0, 2).map((evidence) => (
              <MediaThumbnail
                key={evidence.id}
                alt={evidence.alt}
                className="
                    h-16
                    w-[82px]
                  "
              />
            ))}
          </div>
        ) : (
          <div
            className="
              mt-[10px]
              rounded-[10px]
              bg-mf-subtle
              px-3
              py-[10px]
            "
          >
            <p
              className="
                text-mf-caption
                leading-[1.4]
                text-mf-muted
              "
            >
              Mídias não disponíveis nesta listagem.
            </p>
          </div>
        )}

        <h3
          className="
            mt-[10px]
            text-mf-body-sm
            font-bold
            leading-[1.3]
            text-mf-ink
          "
        >
          {sectionTitle}
        </h3>

        <p
          className="
            mt-[10px]
            text-mf-caption
            leading-[1.45]
            text-mf-muted
          "
        >
          {sectionDescription}
        </p>
      </div>

      {reviewHref ? (
        <Button
          href={reviewHref}
          className="
            mt-[14px]
            w-full
            shrink-0
          "
        >
          {actionLabel}
        </Button>
      ) : null}
    </aside>
  );
}