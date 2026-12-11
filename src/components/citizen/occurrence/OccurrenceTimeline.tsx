import clsx from "clsx";

export const DEFAULT_TIMELINE_STEPS = [
  "Registrada",
  "Em análise",
  "Vistoria prevista",
  "Resolvida",
] as const;

export const REJECTED_TIMELINE_STEPS = [
  "Registrada",
  "Em análise",
  "Reprovada",
] as const;

interface OccurrenceTimelineProps {
  steps?: readonly string[];
  currentStepIndex: number;
  activeDotClassName?: string;
  className?: string;
}

export function OccurrenceTimeline({
  steps = DEFAULT_TIMELINE_STEPS,
  currentStepIndex,
  activeDotClassName = "bg-mf-info",
  className,
}: OccurrenceTimelineProps) {
  return (
    <div
      role="region"
      aria-label="Linha do tempo do progresso"
      className={clsx(
        "flex w-full flex-col gap-[10px] rounded-[12px] border border-mf-border bg-white p-[12px]",
        className,
      )}
    >
      <div className="flex w-full flex-col gap-[10px]">
        {steps.map((stepLabel, index) => {
          const isCurrent = index === currentStepIndex;
          const isPast = index < currentStepIndex;
          const isReached = isCurrent || isPast;

          return (
            <div
              key={stepLabel}
              className="flex items-center gap-[8px]"
            >
              <span
                aria-hidden="true"
                className={clsx(
                  "h-[10px] w-[10px] shrink-0 rounded-full transition-colors",
                  isCurrent
                    ? activeDotClassName
                    : isPast
                      ? "bg-mf-info"
                      : "bg-mf-border",
                )}
              />
              <span
                className={clsx(
                  "text-mf-caption leading-[16px]",
                  isReached
                    ? "font-medium text-mf-ink"
                    : "font-normal text-mf-muted",
                )}
              >
                {stepLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
