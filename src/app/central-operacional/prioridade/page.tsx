import type { Metadata } from "next";
import { Suspense } from "react";

import { ManualPriority } from "@/components/manager/priority/ManualPriority";

export const metadata: Metadata = {
  title: "Definir prioridade | Mapeia Focos",
  description: "Definição manual da prioridade de uma ocorrência validada.",
};

export default function ManualPriorityPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-dvh bg-mf-canvas px-5 py-8 text-mf-muted">
          Carregando prioridade...
        </main>
      }
    >
      <ManualPriority />
    </Suspense>
  );
}