"use client";

import { ChartCard } from "@/components/manager/reports/ChartCard";
import { StatusDistributionChart } from "@/components/manager/reports/StatusDistributionChart";
import { Button } from "@/components/ui/Button";
import { FeedbackAlert } from "@/components/ui/FeedbackAlert";
import { getReportContextLabel } from "@/controllers/manager/reports.controller";
import type { ReportFilters, ReportPreviewResponse } from "@/types/reports";

type ReportPreviewStepProps = {
  filters: ReportFilters;
  preview: ReportPreviewResponse;
  onGenerate: () => void;
  onBackToConfig: () => void;
};

export function ReportPreviewStep({
  filters,
  preview,
  onGenerate,
  onBackToConfig,
}: ReportPreviewStepProps) {
  const contextLabel = getReportContextLabel(filters);

  return (
    <div className="flex flex-col gap-3">
      <h2
        className="
          text-[15px]
          font-bold
          leading-[1.3]
          text-[#171717]
        "
      >
        Prévia
      </h2>

      <FeedbackAlert className="min-h-[52px]">
        O relatório reúne indicadores e sumário definidos na configuração (
        {contextLabel}).
      </FeedbackAlert>

      <ChartCard
        title="Ocorrências por status"
        subtitle="Prévia do período selecionado"
        className="w-full max-w-[460px]"
      >
        <StatusDistributionChart distribution={preview.statusDistribution} />
      </ChartCard>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button
          type="button"
          variant="primary"
          onClick={onGenerate}
          className="
            h-10
            w-full
            text-[12px]
            sm:w-[170px]
          "
        >
          Gerar relatório
        </Button>

        <Button
          type="button"
          variant="secondary"
          onClick={onBackToConfig}
          className="
            h-10
            w-full
            text-[12px]
            sm:w-[170px]
          "
        >
          Alterar filtros
        </Button>
      </div>
    </div>
  );
}
