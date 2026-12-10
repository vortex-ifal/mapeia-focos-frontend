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
  getOccurrenceRegions,
  mapOccurrenceToListItem,
} from "@/controllers/manager/occurrences-list.controller";
import {
  buildReportQuery,
  EMPTY_REPORT_FILTERS,
  getReportErrorDetail,
} from "@/controllers/manager/reports.controller";
import { getAllOccurrences } from "@/services/api/occurrences-list.service";
import { exportReport, previewReport } from "@/services/api/reports.service";
import type {
  ReportFile,
  ReportFileFormat,
  ReportFilters,
  ReportPreviewResponse,
  ReportQueryPayload,
} from "@/types/reports";
import { downloadBlob } from "@/utils/download-file";

type WorkflowStep = "config" | "preview" | "generating" | "export" | "error";

type FailedAction =
  | { type: "preview" }
  | { type: "generate" }
  | { type: "export"; format: ReportFileFormat };

export function ReportsWorkflow() {
  const [filters, setFilters] = useState<ReportFilters>(EMPTY_REPORT_FILTERS);
  const [step, setStep] = useState<WorkflowStep>("config");
  const [previewData, setPreviewData] = useState<ReportPreviewResponse | null>(
    null,
  );
  const [selectedFormat, setSelectedFormat] =
    useState<ReportFileFormat | null>(null);
  const [preparedFiles, setPreparedFiles] = useState<
    Partial<Record<ReportFileFormat, ReportFile>>
  >({});
  const [failedAction, setFailedAction] = useState<FailedAction | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  const occurrencesQuery = useQuery({
    queryKey: ["manager", "occurrences", "all"],
    queryFn: getAllOccurrences,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const regions = useMemo(() => {
    if (!occurrencesQuery.data) {
      return [];
    }

    return getOccurrenceRegions(
      occurrencesQuery.data.map(mapOccurrenceToListItem),
    );
  }, [occurrencesQuery.data]);

  const previewMutation = useMutation({
    mutationFn: (query: ReportQueryPayload) => previewReport(query),
    onSuccess: (data) => {
      setPreviewData(data);
      setPreparedFiles({});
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

  const generateMutation = useMutation({
    mutationFn: (query: ReportQueryPayload) => exportReport(query, "pdf"),
    onSuccess: (file) => {
      setPreparedFiles({ pdf: file });
      setFailedAction(null);
      setErrorDetail(null);
      setStep("export");
    },
    onError: (error) => {
      setFailedAction({ type: "generate" });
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
    onSuccess: (file, variables) => {
      setPreparedFiles((current) => ({
        ...current,
        [variables.format]: file,
      }));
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

  function handleGenerateReport() {
    setErrorDetail(null);
    setStep("generating");
    generateMutation.mutate(buildReportQuery(filters));
  }

  function handleExportFile(format: ReportFileFormat) {
    const cachedFile = preparedFiles[format];

    if (cachedFile) {
      downloadBlob(cachedFile.blob, cachedFile.filename);
      toast.success("Relatório exportado com sucesso.");
      return;
    }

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
      setStep("generating");
      handleRequestPreview();
      return;
    }

    if (failedAction.type === "generate") {
      handleGenerateReport();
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
          onGenerate={handleGenerateReport}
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
          retrying={
            previewMutation.isPending ||
            generateMutation.isPending ||
            exportMutation.isPending
          }
          onRetry={handleRetry}
        />
      ) : null}
    </ReportsPageShell>
  );
}
