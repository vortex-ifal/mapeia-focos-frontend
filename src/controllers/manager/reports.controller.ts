import { ReportRequestError } from "@/services/api/reports.service";
import type {
  ReportFilters,
  ReportKpis,
  ReportPeriodKey,
  ReportQueryPayload,
  ReportStatusDistributionItem,
  ReportStatusKey,
} from "@/types/reports";

export const EMPTY_REPORT_FILTERS: ReportFilters = {
  period: null,
  region: null,
  status: null,
};

export const REPORT_PERIOD_OPTIONS: ReadonlyArray<{
  value: ReportPeriodKey;
  label: string;
  days: number;
}> = [
  { value: "last_7_days", label: "Últimos 7 dias", days: 7 },
  { value: "last_30_days", label: "Últimos 30 dias", days: 30 },
  { value: "last_90_days", label: "Últimos 90 dias", days: 90 },
];

// Keys mirror OccurrenceStatusKey accepted by the T69 ReportQueryDto.
export const REPORT_STATUS_OPTIONS: ReadonlyArray<{
  value: ReportStatusKey;
  label: string;
}> = [
  { value: "registered", label: "Registrada" },
  { value: "under_review", label: "Em análise" },
  { value: "accepted", label: "Validada" },
  { value: "forwarded_for_inspection", label: "Encaminhada para vistoria" },
  { value: "pending_rescheduling", label: "Pendente / Reprogramação" },
  { value: "resolved", label: "Resolvida" },
  { value: "rejected", label: "Reprovada" },
];

const STATUS_CHART_LABELS: Record<string, string> = {
  registered: "Registradas",
  under_review: "Em análise",
  accepted: "Validadas",
  forwarded_for_inspection: "Encaminhadas para vistoria",
  resolved: "Resolvidas",
};

const STATUS_CHART_ORDER = [
  "registered",
  "under_review",
  "accepted",
  "forwarded_for_inspection",
  "resolved",
];

export const HIGHLIGHTED_STATUS_KEY = "resolved";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function isReportPeriodKey(value: string): value is ReportPeriodKey {
  return REPORT_PERIOD_OPTIONS.some((option) => option.value === value);
}

export function isReportStatusKey(value: string): value is ReportStatusKey {
  return REPORT_STATUS_OPTIONS.some((option) => option.value === value);
}

export function getReportPeriodLabel(period: ReportPeriodKey): string {
  return (
    REPORT_PERIOD_OPTIONS.find((option) => option.value === period)?.label ??
    ""
  );
}

export function getReportStatusLabel(status: ReportStatusKey): string {
  return (
    REPORT_STATUS_OPTIONS.find((option) => option.value === status)?.label ??
    ""
  );
}

export function hasActiveReportFilters(filters: ReportFilters): boolean {
  return Boolean(filters.period || filters.region || filters.status);
}

/**
 * Returns the current calendar date in the backend reference timezone
 * (America/Sao_Paulo) as a UTC midnight Date.
 */
function getTodayInSaoPaulo(now: Date): Date {
  const dateParts = new Map(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );

  return new Date(
    Date.UTC(
      Number(dateParts.get("year")),
      Number(dateParts.get("month")) - 1,
      Number(dateParts.get("day")),
    ),
  );
}

function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Converts the UI filters into the T69 ReportQueryDto. Without a period the
 * backend applies its default window (current week plus the five previous).
 */
export function buildReportQuery(
  filters: ReportFilters,
  now: Date = new Date(),
): ReportQueryPayload {
  const query: ReportQueryPayload = {};

  const periodOption = REPORT_PERIOD_OPTIONS.find(
    (option) => option.value === filters.period,
  );

  if (periodOption) {
    const endDate = getTodayInSaoPaulo(now);
    const startDate = new Date(
      endDate.getTime() - (periodOption.days - 1) * DAY_IN_MS,
    );

    query.startDate = toDateOnly(startDate);
    query.endDate = toDateOnly(endDate);
  }

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.region?.trim()) {
    query.region = filters.region.trim();
  }

  return query;
}

export function getReportContextLabel(filters: ReportFilters): string {
  const parts = [
    filters.period ? getReportPeriodLabel(filters.period) : "Período atual",
    filters.region ?? "todas as regiões",
  ];

  if (filters.status) {
    parts.push(getReportStatusLabel(filters.status));
  }

  return parts.join(" · ");
}

export function isIndicatorsEmpty(kpis: ReportKpis): boolean {
  return kpis.totalOccurrences === 0;
}

export function getStatusChartItems(
  distribution: ReportStatusDistributionItem[],
): Array<ReportStatusDistributionItem & { label: string }> {
  return [...distribution]
    .sort((first, second) => {
      const firstIndex = STATUS_CHART_ORDER.indexOf(first.key);
      const secondIndex = STATUS_CHART_ORDER.indexOf(second.key);

      return (
        (firstIndex === -1 ? Number.MAX_SAFE_INTEGER : firstIndex) -
        (secondIndex === -1 ? Number.MAX_SAFE_INTEGER : secondIndex)
      );
    })
    .map((item) => ({
      ...item,
      label: STATUS_CHART_LABELS[item.key] ?? item.name,
    }));
}

export function getBarRatio(count: number, maxCount: number): number {
  if (maxCount <= 0 || count <= 0) {
    return 0;
  }

  return count / maxCount;
}

const decimalFormatter = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 1,
});

export function formatCount(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value);
}

export function formatHours(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return `${decimalFormatter.format(value)} h`;
}

export function formatPercentage(value: number): string {
  return `${decimalFormatter.format(value)}%`;
}

export function getReportErrorDetail(error: unknown): string | null {
  return error instanceof ReportRequestError ? error.detail : null;
}
