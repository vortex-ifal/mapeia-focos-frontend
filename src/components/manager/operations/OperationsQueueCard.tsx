import clsx from "clsx";

import { formatWaitingTime } from "@/controllers/manager/operations.controller";
import type { OperationalOccurrence } from "@/types/operations";

type OperationsQueueCardProps = {
  occurrence: OperationalOccurrence;
  selected: boolean;
  onSelect: () => void;
  className?: string;
};

export function OperationsQueueCard({
  occurrence,
  selected,
  onSelect,
  className,
}: OperationsQueueCardProps) {
  const secondaryLabel = occurrence.neighborhood
    ? `${occurrence.status.name} · ${occurrence.neighborhood}`
    : occurrence.status.name;

  const waitingLabel = occurrence.nextAction
    ? `${formatWaitingTime(
        occurrence.waitingMinutes,
      )} · próxima ação: ${occurrence.nextAction}`
    : formatWaitingTime(occurrence.waitingMinutes);

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      title={occurrence.id}
      className={clsx(
        `
          flex
          min-h-[83px]
          w-full
          shrink-0
          flex-col
          gap-[5px]
          rounded-[12px]
          px-[14px]
          py-3
          text-left
          transition-colors
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-mf-primary
          focus-visible:ring-offset-2
        `,
        selected
          ? `
              border-2
              border-mf-primary
              bg-mf-warning-soft
            `
          : `
              border
              border-mf-border
              bg-white
              hover:bg-mf-canvas
            `,
        className,
      )}
    >
      <span
        className="
          w-full
          overflow-hidden
          text-ellipsis
          whitespace-nowrap
          text-mf-label
          font-bold
          leading-[17px]
          text-mf-ink
        "
      >
        {occurrence.displayCode}
      </span>

      <span
        className="
          w-full
          overflow-hidden
          text-ellipsis
          whitespace-nowrap
          text-mf-caption
          font-semibold
          leading-4
          text-mf-ink
        "
      >
        {secondaryLabel}
      </span>

      <span
        className="
          w-full
          overflow-hidden
          text-ellipsis
          whitespace-nowrap
          text-mf-caption
          leading-[14px]
          text-mf-muted
        "
      >
        {waitingLabel}
      </span>
    </button>
  );
}