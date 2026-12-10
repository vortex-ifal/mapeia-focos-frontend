"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { ChartCard } from "@/components/manager/reports/ChartCard";
import { ReportErrorState } from "@/components/manager/reports/ReportErrorState";
import { ReportSkeleton } from "@/components/manager/reports/ReportSkeleton";
import { ReportsPageShell } from "@/components/manager/reports/ReportsPageShell";
import { StatusDistributionChart } from "@/components/manager/reports/StatusDistributionChart";
import { IndicatorsEmptyState } from "@/components/manager/reports/indicators/IndicatorsEmptyState";
import { IndicatorsFilterBar } from "@/components/manager/reports/indicators/IndicatorsFilterBar";
import { KpiCards } from "@/components/manager/reports/indicators/KpiCards";
import { TerritorialDistributionChart } from "@/components/manager/reports/indicators/TerritorialDistributionChart";
import { WeeklyEvolutionChart } from "@/components/manager/reports/indicators/WeeklyEvolutionChart";
import {
  getOccurrenceRegions,
  mapOccurrenceToListItem,
} from "@/controllers/manager/occurrences-list.controller";
import {
  buildReportQuery,
  EMPTY_REPORT_FILTERS,
  getReportContextLabel,
  getReportErrorDetail,
  isIndicatorsEmpty,
} from "@/controllers/manager/reports.controller";
import { getAllOccurrences } from "@/services/api/occurrences-list.service";
import { getIndicators } from "@/services/api/reports.service";
import type { ReportFilters } from "@/types/reports";

export function IndicatorsDashboard() {
  const [filters, setFilters] = useState<ReportFilters>(EMPTY_REPORT_FILTERS);

  const queryPayload = useMemo(() => buildReportQuery(filters), [filters]);

  const indicatorsQuery = useQuery({
    queryKey: [
      "manager",
      "indicators",
      queryPayload.startDate ?? null,
      queryPayload.endDate ?? null,
      queryPayload.region ?? null,
      queryPayload.status ?? null,
    ],
    queryFn: () => getIndicators(queryPayload),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  // Reuses the shared occurrences list query to populate known region options.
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

  const contextSubtitle = getReportContextLabel(filters);
  const errorDetail = getReportErrorDetail(indicatorsQuery.error);

  return (
    <ReportsPageShell
      title="Indicadores & Relatórios"
      sectionLabel="Painel de indicadores operacionais"
    >
      <div className="flex flex-1 flex-col gap-3">
        <IndicatorsFilterBar
          filters={filters}
          regions={regions}
          onPeriodChange={(period) =>
            setFilters((current) => ({ ...current, period }))
          }
          onRegionChange={(region) =>
            setFilters((current) => ({ ...current, region }))
          }
          onStatusChange={(status) =>
            setFilters((current) => ({ ...current, status }))
          }
          onClearAll={() => setFilters(EMPTY_REPORT_FILTERS)}
        />

        {indicatorsQuery.isPending ? (
          <ReportSkeleton label="Carregando indicadores..." />
        ) : indicatorsQuery.isError ? (
          <ReportErrorState
            message="Não foi possível carregar os indicadores. Tente novamente."
            detail={errorDetail}
            retrying={indicatorsQuery.isFetching}
            onRetry={() => {
              void indicatorsQuery.refetch();
            }}
          />
        ) : isIndicatorsEmpty(indicatorsQuery.data.kpis) ? (
          <IndicatorsEmptyState />
        ) : (
          <div className="flex flex-col gap-3">
            <KpiCards kpis={indicatorsQuery.data.kpis} />

            <div
              className="
                grid
                grid-cols-1
                gap-3
                lg:grid-cols-2
              "
            >
              <ChartCard
                title="Distribuição por status"
                subtitle={contextSubtitle}
              >
                <StatusDistributionChart
                  distribution={indicatorsQuery.data.statusDistribution}
                />
              </ChartCard>

              <ChartCard
                title="Evolução temporal"
                subtitle="Semanas do período selecionado"
              >
                <WeeklyEvolutionChart
                  weeks={indicatorsQuery.data.weeklyEvolution}
                />
              </ChartCard>
            </div>

            <ChartCard
              title="Distribuição territorial"
              subtitle="Comparação por bairro/região disponível conforme os dados selecionados."
            >
              <TerritorialDistributionChart
                regions={indicatorsQuery.data.regionalDistribution}
              />
            </ChartCard>
          </div>
        )}
      </div>
    </ReportsPageShell>
  );
}
