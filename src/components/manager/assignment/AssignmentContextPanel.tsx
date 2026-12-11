import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatAssignedElapsed,
  getOccurrenceAssignmentContext,
} from "@/controllers/manager/assignment.controller";
import type {
  AssignmentOccurrence,
  AssignmentSuccess,
} from "@/types/assignment";

type AssignmentContextPanelProps = {
  occurrence: AssignmentOccurrence;
  assignment: AssignmentSuccess | null;
};

export function AssignmentContextPanel({
  occurrence,
  assignment,
}: AssignmentContextPanelProps) {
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
        lg:min-h-0
        lg:overflow-y-auto
      "
    >
      <h2
        className="
          text-mf-h2
          font-extrabold
          leading-[33px]
          tracking-[-0.4px]
        "
      >
        {occurrence.displayCode}
      </h2>

      {occurrence.status.key === "pending_rescheduling" ? (
        <div className="mt-[10px]">
          <StatusBadge
            label="Pendente / Reprogramação"
            className="bg-mf-warning-soft text-mf-warning"
          />
        </div>
      ) : null}

      <div
        className="
          mt-[10px]
          min-h-[88px]
          rounded-[12px]
          border
          border-mf-border
          px-3
          py-[11px]
        "
      >
        <p
          className="
            text-mf-label
            font-bold
          "
        >
          {occurrence.address}
        </p>

        <p
          className="
            mt-1
            text-mf-caption
            text-mf-muted
          "
        >
          {getOccurrenceAssignmentContext(occurrence)}
        </p>
      </div>

      {assignment ? (
        <div
          className="
            mt-[10px]
            min-h-[96px]
            rounded-[12px]
            border
            border-mf-border
            px-3
            py-[11px]
          "
        >
          <p
            className="
              text-mf-caption
              text-mf-muted
            "
          >
            Responsável
          </p>

          <p
            className="
              mt-1
              text-mf-label
              font-bold
            "
          >
            {assignment.agent.name}
          </p>

          <p
            className="
              mt-2
              text-mf-caption
              text-mf-muted
            "
          >
            {formatAssignedElapsed(assignment.assignedAt)}
          </p>
        </div>
      ) : null}
    </section>
  );
}