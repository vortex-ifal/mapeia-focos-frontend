"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";

import {
  clearAuthSession,
  getAuthSession,
  getAuthSessionSnapshot,
  hasActiveCitizenSession,
  LOGIN_ROUTE,
  resolveHomeRouteByRole,
  subscribeToAuthSession,
} from "@/controllers/auth.controller";

type CitizenSessionGuardProps = {
  children: ReactNode;
};

export function CitizenSessionGuard({ children }: CitizenSessionGuardProps) {
  const router = useRouter();

  const sessionSnapshot = useSyncExternalStore(
    subscribeToAuthSession,
    getAuthSessionSnapshot,
    () => null,
  );

  const isAuthorized = sessionSnapshot !== null && hasActiveCitizenSession();

  useEffect(() => {
    if (isAuthorized) {
      return;
    }

    const session = getAuthSession();
    if (session && session.role !== "citizen") {
      router.replace(resolveHomeRouteByRole(session.role));
      return;
    }

    if (session) {
      clearAuthSession();
    }

    router.replace(LOGIN_ROUTE);
  }, [isAuthorized, router]);

  if (!isAuthorized) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-mf-canvas text-mf-muted">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-mf-primary" />
          <p className="text-mf-body-sm font-medium">Verificando sessão...</p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
