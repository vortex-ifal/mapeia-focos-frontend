import clsx from "clsx";

import {
  formatCount,
  getBarRatio,
} from "@/controllers/manager/reports.controller";
import type { ReportRegionalDistributionItem } from "@/types/reports";

type TerritorialDistributionChartProps = {
  regions: ReportRegionalDistributionItem[];
};

const MAX_BLOCK_HEIGHT = 40;
const MIN_BLOCK_HEIGHT = 16;

export function TerritorialDistributionChart({
  regions,
}: TerritorialDistributionChartProps) {
  // The T69 API returns an empty list while the database has no structured
  // neighborhood/region data, so the block explains that instead of guessing.
  if (regions.length === 0) {
    return (
      <p className="text-[12px] text-[#716B67]">
        Distribuição territorial indisponível para os dados selecionados.
      </p>
    );
  }

  const maxCount = Math.max(0, ...regions.map((region) => region.count));

  return (
    <ul
      className="
        flex
        flex-wrap
        items-end
        gap-4
      "
    >
      {regions.map((region) => {
        const ratio = getBarRatio(region.count, maxCount);
        const height = Math.max(
          MIN_BLOCK_HEIGHT,
          Math.round(ratio * MAX_BLOCK_HEIGHT),
        );
        const description = `${region.name}: ${formatCount(region.count)} ocorrências`;

        return (
          <li
            key={region.key}
            className="
              flex
              w-[56px]
              flex-col
              items-center
              gap-1
            "
          >
            <div
              role="img"
              aria-label={description}
              title={description}
              className={clsx(
                "w-full rounded-[8px]",
                region.count === maxCount ? "bg-[#C94F32]" : "bg-[#584A57]",
              )}
              style={{ height }}
            />

            <span
              aria-hidden="true"
              className="
                max-w-[80px]
                truncate
                text-center
                text-[11px]
                text-[#716B67]
              "
            >
              {region.name}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
