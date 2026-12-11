"use client";

import dynamic from "next/dynamic";
import type { AgentPriorityItem } from "@/types/agent-priorities";

const InteractiveMap = dynamic(
  () => import("./DayPrioritiesMapLeaflet").then((mod) => mod.DayPrioritiesMapLeaflet),
  {
    ssr: false,
    loading: () => <div role="status" className="flex h-[430px] items-center justify-center rounded-mf-md border border-mf-border bg-mf-subtle text-mf-body-sm text-mf-muted">Carregando mapa...</div>,
  },
);

export function DayPrioritiesMap({ occurrences }: { occurrences: AgentPriorityItem[] }) {
  return <InteractiveMap occurrences={occurrences} />;
}
