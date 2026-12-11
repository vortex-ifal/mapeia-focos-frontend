import clsx from "clsx";

import type { OperationalPriority } from "@/types/operations";

type PriorityBadgeProps = {
  value: OperationalPriority;
};

const priorityLabels: Record<OperationalPriority, string> = {
  low: "Prioridade baixa",
  medium: "Prioridade média",
  high: "Prioridade alta",
};

export function PriorityBadge({ value }: PriorityBadgeProps) {
  return (
    <span
      className={clsx(
        "mf-badge bg-mf-warning-soft",
        value === "high" ? "text-mf-ink" : "text-mf-warning-text",
      )}
    >
      {priorityLabels[value]}
    </span>
  );
}