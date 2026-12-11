import type { Metadata } from "next";
import { Suspense } from "react";

import { HumanTriage } from "@/components/manager/triage/HumanTriage";

export const metadata: Metadata = {
  title: "Triagem | Mapeia Focos",
  description: "Análise e moderação de ocorrências do Mapeia Focos.",
};

export default function HumanTriagePage() {
  return (
    <Suspense
      fallback={
        <main
          className="
            min-h-dvh
            bg-mf-canvas
            px-5
            py-8
            text-mf-muted
          "
        >
          Carregando triagem...
        </main>
      }
    >
      <HumanTriage />
    </Suspense>
  );
}