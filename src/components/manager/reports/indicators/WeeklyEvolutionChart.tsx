import {
  formatCount,
  getBarRatio,
} from "@/controllers/manager/reports.controller";
import type { ReportWeeklyEvolutionItem } from "@/types/reports";

type WeeklyEvolutionChartProps = {
  weeks: ReportWeeklyEvolutionItem[];
};

const MAX_BAR_HEIGHT = 140;
const MIN_BAR_HEIGHT = 8;

export function WeeklyEvolutionChart({ weeks }: WeeklyEvolutionChartProps) {
  const maxCount = Math.max(0, ...weeks.map((week) => week.count));

  if (weeks.length === 0) {
    return (
      <p className="text-mf-caption text-mf-muted">
        Sem dados para este contexto.
      </p>
    );
  }

  return (
    <ul
      className="
        flex
        h-[170px]
        items-end
        gap-3
        overflow-x-auto
        pb-1
        sm:gap-[18px]
      "
    >
      {weeks.map((week) => {
        const ratio = getBarRatio(week.count, maxCount);
        const height =
          ratio > 0
            ? Math.max(MIN_BAR_HEIGHT, Math.round(ratio * MAX_BAR_HEIGHT))
            : 0;
        const description = `${week.key} (${week.label}): ${formatCount(week.count)} ocorrências`;

        return (
          <li
            key={week.key}
            className="
              flex
              w-[38px]
              shrink-0
              flex-col
              items-center
              gap-2
              sm:w-[48px]
            "
          >
            <div
              role="img"
              aria-label={description}
              title={description}
              className="
                w-full
                rounded-mf-sm
                bg-mf-info
              "
              style={{ height }}
            />

            <span
              aria-hidden="true"
              className="
                text-mf-caption
                text-mf-muted
              "
            >
              {week.key}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
