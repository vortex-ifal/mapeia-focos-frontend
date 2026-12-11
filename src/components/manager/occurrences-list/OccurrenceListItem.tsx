import Link from "next/link";

import { formatElapsedDuration } from "@/utils/occurrence.utils";
import {
  getOccurrenceDetailsPath,
} from "@/controllers/manager/occurrences-list.controller";
import type { OccurrenceListItem as OccurrenceListItemType } from "@/types/occurrences-list";

type OccurrenceListItemProps = {
  occurrence: OccurrenceListItemType;
};

export function OccurrenceListItem({ occurrence }: OccurrenceListItemProps) {
  const isPendingRescheduling =
    occurrence.status.key === "pending_rescheduling";

  return (
    <Link
      href={getOccurrenceDetailsPath(occurrence.id)}
      aria-label={`${occurrence.displayCode}${isPendingRescheduling ? ", pendente de reprogramação" : ""}${occurrence.isArchived ? ", arquivada" : ""}: abrir detalhes`}
      className="
        block
        h-auto
        min-h-[94px]
        shrink-0
        rounded-[12px]
        border
        border-mf-border
        bg-white
        px-[15px]
        py-[13px]
        transition-colors
        hover:bg-mf-canvas
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-mf-primary
        focus-visible:ring-offset-2
      "
    >
      <p
        className="
          text-mf-label
          font-extrabold
          leading-[17px]
          text-mf-ink
        "
      >
        {occurrence.displayCode}
      </p>

      {occurrence.isArchived || isPendingRescheduling ? (
        <div className="mt-[7px] flex flex-wrap gap-1.5">
          {isPendingRescheduling ? (
            <span className="inline-flex items-center rounded-full bg-mf-warning-soft px-3 py-1 text-mf-caption font-bold text-mf-warning">
              Pendente / Reprogramação
            </span>
          ) : null}
          {occurrence.isArchived ? (
            <span className="inline-flex items-center rounded-full border border-[#D2CBC5] bg-mf-subtle px-3 py-1 text-mf-caption font-bold text-mf-info">
              Arquivada
            </span>
          ) : null}
        </div>
      ) : null}

      <p
        className="
          mt-[5px]
          text-mf-caption
          leading-4
          text-mf-ink
        "
      >
        {isPendingRescheduling
          ? occurrence.region
          : `${occurrence.statusLabel} · ${occurrence.region}`}
      </p>

      <p
        className="
          mt-[5px]
          text-mf-caption
          leading-[14px]
          text-mf-muted
        "
      >
        {formatElapsedDuration(occurrence.elapsedMinutes)}
        {" · "}
        <span className="underline underline-offset-2">abrir detalhes</span>
      </p>
    </Link>
  );
}