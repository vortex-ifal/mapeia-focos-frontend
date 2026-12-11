import { getAgentMetadata } from "@/controllers/manager/assignment.controller";
import type { AssignmentAgent } from "@/types/assignment";

type AgentOptionProps = {
  agent: AssignmentAgent;
  selected: boolean;
  disabled?: boolean;
  onSelect: (agentId: string) => void;
};

export function AgentOption({
  agent,
  selected,
  disabled = false,
  onSelect,
}: AgentOptionProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={() => onSelect(agent.id)}
      className={`
        flex
        min-h-[78px]
        w-full
        items-center
        gap-3
        rounded-[12px]
        border
        px-3
        text-left
        transition
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-mf-primary
        focus-visible:ring-offset-2
        ${
          selected
            ? "border-mf-primary bg-mf-canvas"
            : "border-mf-border bg-white hover:bg-mf-canvas"
        }
        ${disabled ? "cursor-default" : "cursor-pointer"}
      `}
    >
      <span
        aria-hidden="true"
        className="
          flex
          h-10
          w-10
          shrink-0
          items-center
          justify-center
          rounded-full
          bg-mf-info-soft
        "
      />

      <span className="min-w-0 flex-1">
        <span
          className="
            block
            truncate
            text-mf-label
            font-bold
            text-mf-ink
          "
        >
          {agent.name}
        </span>

        <span
          className="
            mt-1
            block
            truncate
            text-mf-caption
            text-mf-muted
          "
        >
          {getAgentMetadata(agent)}
        </span>
      </span>

      <span
        aria-hidden="true"
        className={`
          flex
          h-[18px]
          w-[18px]
          shrink-0
          items-center
          justify-center
          rounded-full
          border
          ${selected ? "border-mf-primary" : "border-mf-border"}
        `}
      >
        {selected ? (
          <span
            className="
              h-2
              w-2
              rounded-full
              bg-mf-primary
            "
          />
        ) : null}
      </span>
    </button>
  );
}