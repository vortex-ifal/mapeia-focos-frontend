export type ReportStatusKey =
  | "registered"
  | "under_review"
  | "accepted"
  | "forwarded_for_inspection"
  | "resolved"
  | "pending_rescheduling";

export type ReportTerritory = {
  id: string;
  name: string;
};

export type ReportPeriodKey = "last_7_days" | "last_30_days" | "last_90_days";

export type ReportFileFormat = "pdf" | "csv";

export type ReportFilters = {
  period: ReportPeriodKey | null;
  region: string | null;
  status: ReportStatusKey | null;
};

export type ReportQueryPayload = {
  startDate?: string;
  endDate?: string;
  status?: ReportStatusKey;
  region?: string;
};

export type ReportKpis = {
  totalOccurrences: number;
  resolutionRate: number;
  averageAttendanceHours: number | null;
  averageResolutionHours: number | null;
};

export type ReportStatusDistributionItem = {
  key: string;
  name: string;
  count: number;
};

export type ReportWeeklyEvolutionItem = {
  key: string;
  label: string;
  count: number;
};

export type ReportRegionalDistributionItem = {
  key: string;
  name: string;
  count: number;
};

export type ReportIndicatorsResponse = {
  kpis: ReportKpis;
  statusDistribution: ReportStatusDistributionItem[];
  weeklyEvolution: ReportWeeklyEvolutionItem[];
  regionalDistribution: ReportRegionalDistributionItem[];
};

export type ReportPreviewResponse = {
  kpis: ReportKpis;
  statusDistribution: ReportStatusDistributionItem[];
};

export type ReportFile = {
  blob: Blob;
  filename: string;
};
