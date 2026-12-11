"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "react-toastify";

import { ReportErrorState } from "@/components/manager/reports/ReportErrorState";
import { ReportSkeleton } from "@/components/manager/reports/ReportSkeleton";
import { ReportsPageShell } from "@/components/manager/reports/ReportsPageShell";
import { ReportConfigStep } from "@/components/manager/reports/generator/ReportConfigStep";
import { ReportExportStep } from "@/components/manager/reports/generator/ReportExportStep";
import { ReportPreviewStep } from "@/components/manager/reports/generator/ReportPreviewStep";
import {
  buildReportQuery,
  EMPTY_REPORT_FILTERS,
  getReportErrorDetail,
} from "@/controllers/manager/reports.controller";
import {
  exportReport,
  getReportTerritories,
  previewReport,
} from "@/services/api/reports.service";
import type {
  ReportFileFormat,
  ReportFilters,
  ReportPreviewResponse,
  ReportQueryPayload,
} from "@/types/reports";
import { downloadBlob } from "@/utils/download-file";

type WorkflowStep = "config" | "preview" | "generating" | "export" | "error";

type FailedAction =
  | { type: "preview" }
  | { type: "export"; format: ReportFileFormat };

export function ReportsWorkflow() {
  const [filters, setFilters] = useState<ReportFilters>(EMPTY_REPORT_FILTERS);
  const [step, setStep] = useState<WorkflowStep>("config");
  const [previewData, setPreviewData] = useState<ReportPreviewResponse | null>(
    null,
  );
  const [selectedFormat, setSelectedFormat] =
    useState<ReportFileFormat | null>(null);
  const [failedAction, setFailedAction] = useState<FailedAction | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  const territoriesQuery = useQuery({
    queryKey: ["manager", "territories"],
    queryFn: getReportTerritories,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const regions = useMemo(() => {
    if (!territoriesQuery.data) {
      return [];
    }

    return territoriesQuery.data.map((territory) => territory.name);
  }, [territoriesQuery.data]);

  const previewMutation = useMutation({
    mutationFn: (query: ReportQueryPayload) => previewReport(query),
    onSuccess: (data) => {
      setPreviewData(data);
      setFailedAction(null);
      setErrorDetail(null);
      setStep("preview");
    },
    onError: (error) => {
      setFailedAction({ type: "preview" });
      setErrorDetail(getReportErrorDetail(error));
      setStep("error");
    },
  });

  const exportMutation = useMutation({
    mutationFn: ({
      query,
      format,
    }: {
      query: ReportQueryPayload;
      format: ReportFileFormat;
    }) => exportReport(query, format),
    onSuccess: (file) => {
      setFailedAction(null);
      setErrorDetail(null);
      setStep("export");
      downloadBlob(file.blob, file.filename);
      toast.success("Relatório exportado com sucesso.");
    },
    onError: (error, variables) => {
      setFailedAction({ type: "export", format: variables.format });
      setErrorDetail(getReportErrorDetail(error));
      setStep("error");
    },
  });

  function handleRequestPreview() {
    setErrorDetail(null);
    previewMutation.mutate(buildReportQuery(filters));
  }

  function handleProceedToExport() {
    setErrorDetail(null);
    setStep("export");
  }

  function handleExportFile(format: ReportFileFormat) {
    setErrorDetail(null);
    setStep("generating");
    exportMutation.mutate({
      query: buildReportQuery(filters),
      format,
    });
  }

  function handleRetry() {
    if (!failedAction) {
      setStep("config");
      return;
    }

    if (failedAction.type === "preview") {
      handleRequestPreview();
      return;
    }

    handleExportFile(failedAction.format);
  }

  function handleBackToConfig() {
    setFailedAction(null);
    setErrorDetail(null);
    setStep("config");
  }

  return (
    <ReportsPageShell
      title="Relatórios"
      sectionLabel="Configuração, prévia e exportação de relatórios"
    >
      {step === "config" ? (
        <ReportConfigStep
          filters={filters}
          regions={regions}
          loading={previewMutation.isPending}
          onPeriodChange={(period) =>
            setFilters((current) => ({ ...current, period }))
          }
          onStatusChange={(status) =>
            setFilters((current) => ({ ...current, status }))
          }
          onRegionChange={(region) =>
            setFilters((current) => ({ ...current, region }))
          }
          onSubmit={handleRequestPreview}
        />
      ) : null}

      {step === "preview" && previewData ? (
        <ReportPreviewStep
          filters={filters}
          preview={previewData}
          onGenerate={handleProceedToExport}
          onBackToConfig={handleBackToConfig}
        />
      ) : null}

      {step === "generating" ? (
        <ReportSkeleton
          label="Gerando relatório..."
          caption="Gerando relatório..."
        />
      ) : null}

      {step === "export" ? (
        <ReportExportStep
          selectedFormat={selectedFormat}
          exporting={exportMutation.isPending}
          onFormatChange={setSelectedFormat}
          onExport={handleExportFile}
          onBackToConfig={handleBackToConfig}
        />
      ) : null}

      {step === "error" ? (
        <ReportErrorState
          message="Não foi possível gerar ou exportar o relatório."
          detail={errorDetail}
          retrying={previewMutation.isPending || exportMutation.isPending}
          onRetry={handleRetry}
          secondaryActionLabel="Alterar filtros"
          onSecondaryAction={handleBackToConfig}
        />
      ) : null}
    </ReportsPageShell>
  );
}
