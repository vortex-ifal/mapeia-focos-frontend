import {
  formatCount,
  formatHours,
  formatPercentage,
} from "@/controllers/manager/reports.controller";
import type { ReportKpis } from "@/types/reports";

type KpiCardsProps = {
  kpis: ReportKpis;
};

export function KpiCards({ kpis }: KpiCardsProps) {
  const items = [
    {
      label: "Total de ocorrências",
      value: formatCount(kpis.totalOccurrences),
    },
    {
      label: "Tempo médio atendimento",
      value: formatHours(kpis.averageAttendanceHours),
    },
    {
      label: "Taxa de resolução",
      value: formatPercentage(kpis.resolutionRate),
    },
    {
      label: "Tempo médio resolução",
      value: formatHours(kpis.averageResolutionHours),
    },
  ];

  return (
    <dl
      className="
        grid
        grid-cols-1
        gap-2
        sm:grid-cols-2
        xl:grid-cols-4
      "
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="
            flex
            min-h-[100px]
            flex-col-reverse
            justify-end
            rounded-[14px]
            border
            border-[#E9E0D4]
            bg-white
            p-4
          "
        >
          <dt
            className="
              mt-2
              text-[12px]
              text-[#716B67]
            "
          >
            {item.label}
          </dt>
          <dd
            className="
              text-[26px]
              font-extrabold
              leading-[1.2]
              text-[#171717]
            "
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
