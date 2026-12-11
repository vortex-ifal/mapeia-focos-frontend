"use client";

import { useState } from "react";

import { ReportSelectField } from "@/components/manager/reports/generator/ReportSelectField";
import { Button } from "@/components/ui/Button";
import { FeedbackAlert } from "@/components/ui/FeedbackAlert";
import type { ReportFileFormat } from "@/types/reports";

const EXPORT_FORMAT_OPTIONS: ReadonlyArray<{
  value: ReportFileFormat;
  label: string;
}> = [
  { value: "pdf", label: "PDF" },
  { value: "csv", label: "CSV" },
];

type ReportExportStepProps = {
  selectedFormat: ReportFileFormat | null;
  exporting: boolean;
  onFormatChange: (format: ReportFileFormat | null) => void;
  onExport: (format: ReportFileFormat) => void;
  onBackToConfig: () => void;
};

export function ReportExportStep({
  selectedFormat,
  exporting,
  onFormatChange,
  onExport,
  onBackToConfig,
}: ReportExportStepProps) {
  const [validationError, setValidationError] = useState<string | null>(null);

  function handleSubmit() {
    if (!selectedFormat) {
      setValidationError("Selecione o formato PDF ou CSV para exportar.");
      return;
    }

    setValidationError(null);
    onExport(selectedFormat);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
      className="flex flex-col gap-3"
    >
      <h2
        className="
          text-[15px]
          font-bold
          leading-[1.3]
          text-[#171717]
        "
      >
        Exportar
      </h2>

      <div className="w-full max-w-[320px]">
        <ReportSelectField
          label="Formato"
          value={selectedFormat ?? ""}
          placeholder="PDF ou CSV"
          options={EXPORT_FORMAT_OPTIONS}
          disabled={exporting}
          onChange={(value) => {
            setValidationError(null);
            onFormatChange(
              value === "pdf" || value === "csv" ? value : null,
            );
          }}
        />

        {validationError ? (
          <p
            role="alert"
            className="mt-1.5 text-[12px] font-medium text-[#9D352D]"
          >
            {validationError}
          </p>
        ) : null}
      </div>

      <FeedbackAlert className="min-h-[52px]">
        Relatório pronto para exportação. Escolha o formato disponível para
        exportação.
      </FeedbackAlert>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button
          type="submit"
          variant="primary"
          loading={exporting}
          className="
            h-10
            w-full
            text-[12px]
            sm:w-[170px]
          "
        >
          Exportar arquivo
        </Button>

        <Button
          type="button"
          variant="secondary"
          disabled={exporting}
          onClick={onBackToConfig}
          className="
            h-10
            w-full
            text-[12px]
            sm:w-[170px]
          "
        >
          Novo relatório
        </Button>
      </div>
    </form>
  );
}
