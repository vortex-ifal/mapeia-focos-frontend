import clsx from "clsx";

import {
  formatCount,
  getBarRatio,
  getStatusChartItems,
  HIGHLIGHTED_STATUS_KEY,
} from "@/controllers/manager/reports.controller";
import type { ReportStatusDistributionItem } from "@/types/reports";

type StatusDistributionChartProps = {
  distribution: ReportStatusDistributionItem[];
};

export function StatusDistributionChart({
  distribution,
}: StatusDistributionChartProps) {
  const items = getStatusChartItems(distribution);
  const maxCount = Math.max(0, ...items.map((item) => item.count));

  if (items.length === 0) {
    return (
      <p className="text-[12px] text-[#716B67]">
        Sem dados para este contexto.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-[9px]">
      {items.map((item) => {
        const ratio = getBarRatio(item.count, maxCount);

        return (
          <li
            key={item.key}
            className="
              grid
              grid-cols-[minmax(96px,150px)_minmax(0,1fr)]
              items-center
              gap-3
            "
          >
            <span
              className="
                truncate
                text-[12px]
                text-[#171717]
              "
              title={item.label}
            >
              {item.label}
            </span>

            <div
              className="min-w-0"
              aria-label={`${item.label}: ${formatCount(item.count)} ocorrências`}
              title={`${formatCount(item.count)} ocorrências`}
              role="img"
            >
              <div className="h-3 w-full max-w-[320px]">
                <div
                  className={clsx(
                    "h-3 rounded-full",
                    item.key === HIGHLIGHTED_STATUS_KEY
                      ? "bg-[#C94F32]"
                      : "bg-[#584A57]",
                  )}
                  style={{
                    width: ratio > 0 ? `max(12px, ${ratio * 100}%)` : "0",
                  }}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
