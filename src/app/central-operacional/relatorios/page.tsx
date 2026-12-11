import type { Metadata } from "next";

import { ReportsWorkflow } from "@/components/manager/reports/generator/ReportsWorkflow";

export const metadata: Metadata = {
  title: "Relatórios | Mapeia Focos",
  description:
    "Configuração, prévia e exportação de relatórios operacionais em PDF e CSV.",
};

export default function ReportsPage() {
  return <ReportsWorkflow />;
}
