import type { Metadata } from "next";

import { IndicatorsDashboard } from "@/components/manager/reports/indicators/IndicatorsDashboard";

export const metadata: Metadata = {
  title: "Indicadores & Relatórios | Mapeia Focos",
  description:
    "Visualização de KPIs e gráficos operacionais das ocorrências.",
};

export default function IndicatorsPage() {
  return <IndicatorsDashboard />;
}
