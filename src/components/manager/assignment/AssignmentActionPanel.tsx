import { AgentOption } from "@/components/manager/assignment/AgentOption";
import { Button } from "@/components/ui/Button";
import { FeedbackAlert } from "@/components/ui/FeedbackAlert";
import type { AssignmentAgent, AssignmentSuccess } from "@/types/assignment";

type AssignmentActionPanelProps = {
  agents: AssignmentAgent[];
  selectedAgentId: string | null;
  assignment: AssignmentSuccess | null;
  loading: boolean;
  saving: boolean;
  errorMessage: string | null;
  disabled?: boolean;
  submitLabel?: string;
  onSelect: (agentId: string) => void;
  onSubmit: () => void;
  onRetry: () => void;
};

export function AssignmentActionPanel({
  agents,
  selectedAgentId,
  assignment,
  loading,
  saving,
  errorMessage,
  disabled = false,
  submitLabel = "Atribuir agente",
  onSelect,
  onSubmit,
  onRetry,
}: AssignmentActionPanelProps) {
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
          text-mf-h3
          font-bold
          leading-[26px]
        "
      >
        Responsável
      </h2>

      {loading ? (
        <p
          className="
            mt-[10px]
            text-mf-label
            text-mf-muted
          "
        >
          Carregando agentes...
        </p>
      ) : null}

      {!loading && errorMessage ? (
        <div
          className="
            mt-[10px]
            rounded-[10px]
            bg-mf-danger-soft
            p-3
          "
        >
          <p
            className="
              text-mf-caption
              text-mf-danger
            "
          >
            {errorMessage}
          </p>

          <button
            type="button"
            onClick={onRetry}
            className="
              mt-2
              text-mf-caption
              font-bold
              text-mf-danger
              underline
            "
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {!loading && !errorMessage ? (
        <div
          role="radiogroup"
          aria-label="Selecionar responsável"
          className="
            mt-[10px]
            flex
            flex-col
            gap-[10px]
          "
        >
          {agents.map((agent) => (
            <AgentOption
              key={agent.id}
              agent={agent}
              selected={selectedAgentId === agent.id}
              disabled={Boolean(assignment) || disabled}
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : null}

      {!assignment && !loading && !errorMessage ? (
        <Button
          disabled={!selectedAgentId || disabled}
          loading={saving}
          onClick={onSubmit}
          className="
            mt-[10px]
            w-[220px]
          "
        >
          {submitLabel}
        </Button>
      ) : null}

      {assignment ? (
        <FeedbackAlert className="mt-[10px]">
          {assignment.agent.name} foi atribuída a esta ocorrência.
        </FeedbackAlert>
      ) : null}
    </section>
  );
}