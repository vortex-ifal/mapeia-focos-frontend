import type { ReactNode } from "react";
import { AgentOfflineStatus } from "@/components/agent/AgentOfflineStatus";

export default function AgentLayout({children}:{children:ReactNode}) {
  return <><AgentOfflineStatus />{children}</>;
}
