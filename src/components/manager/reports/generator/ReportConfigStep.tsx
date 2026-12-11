"use client";

import { Button } from "@/components/ui/Button";
import { ReportSelectField } from "@/components/manager/reports/generator/ReportSelectField";
import {
  isReportPeriodKey,
  isReportStatusKey,
  REPORT_PERIOD_OPTIONS,
  REPORT_STATUS_OPTIONS,
} from "@/controllers/manager/reports.controller";
import type {
  ReportFilters,
  ReportPeriodKey,
  ReportStatusKey,
} from "@/types/reports";

type ReportConfigStepProps = {
  filters: ReportFilters;
  regions: string[];
  loading: boolean;
  onPeriodChange: (period: ReportPeriodKey | null) => void;
  onStatusChange: (status: ReportStatusKey | null) => void;
  onRegionChange: (region: string | null) => void;
  onSubmit: () => void;
};

export function ReportConfigStep({
  filters,
  regions,
  loading,
  onPeriodChange,
  onStatusChange,
  onRegionChange,
  onSubmit,
}: ReportConfigStepProps) {
  const regionOptions = regions.map((region) => ({
    value: region,
    label: region,
  }));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="flex w-full max-w-[440px] flex-col gap-3"
    >
      <ReportSelectField
        label="Período"
        value={filters.period ?? ""}
        placeholder="Selecionar período"
        options={REPORT_PERIOD_OPTIONS}
        disabled={loading}
        onChange={(value) => {
          onPeriodChange(isReportPeriodKey(value) ? value : null);
        }}
      />

      <ReportSelectField
        label="Status"
        value={filters.status ?? ""}
        placeholder="Todos"
        options={REPORT_STATUS_OPTIONS}
        disabled={loading}
        onChange={(value) => {
          onStatusChange(isReportStatusKey(value) ? value : null);
        }}
      />

      <ReportSelectField
        label="Território"
        value={filters.region ?? ""}
        placeholder="Todas as regiões"
        options={regionOptions}
        disabled={loading}
        onChange={(value) => {
          onRegionChange(value || null);
        }}
      />

      <div className="pt-1">
        <Button
          type="submit"
          variant="primary"
          loading={loading}
          className="
            h-10
            w-full
            text-[12px]
            sm:w-[160px]
          "
        >
          Gerar prévia
        </Button>
      </div>
    </form>
  );
}
