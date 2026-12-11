import type { ReactNode } from "react";

import { AgentOfflineStatus } from "@/components/agent/AgentOfflineStatus";

export default function AgentLegacyLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <AgentOfflineStatus />
      {children}
    </>
  );
}
