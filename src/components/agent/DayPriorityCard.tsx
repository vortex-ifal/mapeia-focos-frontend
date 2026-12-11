import clsx from "clsx";
import Link from "next/link";

import { getAgentOccurrenceDetailsPath } from "@/controllers/agent/agent-occurrence-details.controller";
import type { AgentPriorityItem } from "@/types/agent-priorities";

type DayPriorityCardProps = {
  occurrence: AgentPriorityItem;
};

export function DayPriorityCard({ occurrence }: DayPriorityCardProps) {
  const highPriority = occurrence.priority === "high";

  return (
    <Link
      href={getAgentOccurrenceDetailsPath(occurrence.id)}
      aria-label={`Ver detalhes da ocorrência ${occurrence.displayCode}`}
      className={clsx(
        `
          block
          w-full
          rounded-[12px]
          border
          px-[15px]
          py-[14px]
          transition-colors
          hover:opacity-95
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-mf-primary
          focus-visible:ring-offset-2
        `,
        highPriority
          ? `
              border-mf-primary
              bg-mf-warning-soft
            `
          : `
              border-mf-border
              bg-white
            `,
      )}
    >
      <div
        className="
          flex
          items-start
          justify-between
          gap-3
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

        <PriorityLabel
          priority={occurrence.priority}
          label={occurrence.priorityLabel}
        />
      </div>

      <p
        className="
          mt-2
          text-mf-label
          font-semibold
          leading-[17px]
          text-mf-ink
        "
      >
        {occurrence.region}
      </p>

      <p
        className="
          mt-[5px]
          text-mf-caption
          leading-4
          text-mf-info
        "
      >
        {occurrence.statusLabel}
      </p>

      <div
        className="
          mt-3
          border-t
          border-mf-border
          pt-3
        "
      >
        <p
          className="
            text-mf-caption
            leading-[15px]
            text-mf-muted
          "
        >
          Próxima ação
        </p>

        <p
          className="
            mt-[2px]
            text-mf-caption
            font-bold
            leading-4
            text-mf-ink
          "
        >
          {occurrence.actionLabel}
        </p>
      </div>
    </Link>
  );
}

type PriorityLabelProps = {
  priority: AgentPriorityItem["priority"];
  label: string;
};

function PriorityLabel({ priority, label }: PriorityLabelProps) {
  return (
    <span
      className={clsx(
        `
          flex
          min-h-7
          shrink-0
          items-center
          rounded-full
          px-3
          text-mf-caption
          font-bold
          leading-none
        `,
        priority === "high" &&
          `
            bg-mf-primary
            text-white
          `,
        priority === "medium" &&
          `
            bg-mf-subtle
            text-mf-info
          `,
        priority === "low" &&
          `
            bg-mf-info-soft
            text-mf-info
          `,
        !priority &&
          `
            bg-mf-subtle
            text-mf-muted
          `,
      )}
    >
      {label}
    </span>
  );
}
