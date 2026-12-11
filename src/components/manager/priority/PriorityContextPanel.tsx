import { FeedbackAlert } from "@/components/ui/FeedbackAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getPriorityStatusLabel } from "@/controllers/manager/priority.controller";
import type { PriorityOccurrence } from "@/types/priority";

type PriorityContextPanelProps = {
  occurrence: PriorityOccurrence;
};

export function PriorityContextPanel({
  occurrence,
}: PriorityContextPanelProps) {
  return (
    <section
      className="
        min-h-[360px]
        rounded-[16px]
        border
        border-mf-border
        bg-white
        p-[17px]
        lg:h-full
      "
    >
      <h2
        className="
          text-mf-h2
          font-extrabold
          leading-[33px]
          tracking-[-0.4px]
          text-mf-ink
        "
      >
        {occurrence.displayCode}
      </h2>

      <div className="mt-[10px]">
        <StatusBadge
          label={getPriorityStatusLabel(occurrence)}
          className={
            occurrence.status.key === "pending_rescheduling"
              ? "bg-mf-warning-soft text-mf-warning"
              : undefined
          }
        />
      </div>

      <p
        className="
          mt-[10px]
          max-w-[520px]
          text-mf-caption
          leading-[18px]
          text-mf-muted
        "
      >
        {occurrence.address}
      </p>

      <FeedbackAlert className="mt-[10px]">
        Defina a prioridade conforme sua avaliação operacional e o contexto
        disponível.
      </FeedbackAlert>
    </section>
  );
}