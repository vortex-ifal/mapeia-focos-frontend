"use client";

import { useEffect, useState } from "react";

import { OFFLINE_CHANGE_EVENT } from "@/services/offline/agent-offline.db";
import {
  currentSyncState,
  startOfflineSyncListener,
  SYNC_STATE_EVENT,
  type SyncState,
} from "@/services/offline/inspection-sync";

export function AgentOfflineStatus() {
  const [state, setState] = useState<SyncState>({
    online: true,
    pending: 0,
    needsReview: 0,
    syncing: false,
  });

  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      void currentSyncState()
        .then((nextState) => {
          if (mounted) setState(nextState);
        })
        .catch(() => {});
    };

    const stop = startOfflineSyncListener();

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.ready
        .then((registration) => {
          registration.active?.postMessage({
            type: "CACHE_AGENT_ROUTES",
            paths: ["/dia-em-campo", "/dia-em-campo/prioridades"],
          });
        })
        .catch(() => {});
    }

    // Client-side router prefetches can fail without a connection.
    // Force document navigation so the Service Worker can serve the cached page.
    const onOfflineNavigation = (event: MouseEvent) => {
      if (navigator.onLine) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;
      const url = new URL(link.href);
      const isAgentPath =
        url.pathname === "/dia-em-campo" ||
        url.pathname.startsWith("/dia-em-campo/") ||
        url.pathname.startsWith("/agente/");
      if (url.origin !== window.location.origin || !isAgentPath) return;
      event.preventDefault();
      event.stopPropagation();
      window.location.assign(url.href);
    };

    document.addEventListener("click", onOfflineNavigation, true);
    window.addEventListener("offline", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener(SYNC_STATE_EVENT, refresh);
    window.addEventListener(OFFLINE_CHANGE_EVENT, refresh);
    refresh();

    return () => {
      mounted = false;
      stop();
      document.removeEventListener("click", onOfflineNavigation, true);
      window.removeEventListener("offline", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener(SYNC_STATE_EVENT, refresh);
      window.removeEventListener(OFFLINE_CHANGE_EVENT, refresh);
    };
  }, []);

  const label = !state.online
    ? state.pending > 0
      ? `Offline / Aguardando sincronização (${state.pending})`
      : "Offline · dados salvos neste dispositivo"
    : state.syncing
      ? "Sincronizando..."
      : state.needsReview > 0
        ? `${state.needsReview} vistoria(s) exigem verificação antes do envio`
        : state.pending > 0
          ? `${state.pending} vistoria(s) aguardando sincronização`
          : "Sincronizado";

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-[420px] px-4 pt-2 text-right text-mf-caption text-mf-muted"
    >
      {label}
    </div>
  );
}
