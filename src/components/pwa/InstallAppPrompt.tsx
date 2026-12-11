"use client";

import { Download, Share2, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";

type InstallChoice = { outcome: "accepted" | "dismissed"; platform: string };
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<InstallChoice>;
};

const DISMISS_KEY = "mapeia-install-prompt-dismissed";
const IS_IOS = /iPad|iPhone|iPod/i;

export function InstallAppPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<InstallEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [visible, setVisible] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [manualInstall, setManualInstall] = useState(false);

  useEffect(() => {
    const installed = window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    if (installed || sessionStorage.getItem(DISMISS_KEY) === "yes") return;

    const ios = IS_IOS.test(navigator.userAgent);
    // Defer UI initialization until after subscription: avoid synchronous effect updates.
    const frame = window.requestAnimationFrame(() => {
      setIsIos(ios);
      if (ios) setVisible(true);
    });
    function handleBeforeInstall(event: Event) {
      event.preventDefault();
      // The browser may dispatch this event after the user dismissed the card.
      if (sessionStorage.getItem(DISMISS_KEY) === "yes") return;
      setManualInstall(false);
      setDeferredPrompt(event as InstallEvent);
      setVisible(true);
    }
    // Some browsers expose an installation option without dispatching the event.
    // In that case, explain the browser menu rather than promising a native prompt.
    const fallback = window.setTimeout(() => {
      if (!ios && sessionStorage.getItem(DISMISS_KEY) !== "yes") {
        setManualInstall(true);
        setVisible(true);
      }
    }, 2500);
    function handleInstalled() {
      window.clearTimeout(fallback);
      setVisible(false);
      setDeferredPrompt(null);
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(fallback);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  function dismiss() {
    sessionStorage.setItem(DISMISS_KEY, "yes");
    setVisible(false);
  }

  async function install() {
    if (!deferredPrompt || installing) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const result = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (result.outcome === "accepted") {
        setVisible(false);
      } else {
        dismiss();
      }
    } catch {
      // Native installation can fail if the event has expired or the browser
      // rejects the prompt. Never leave the install button in a broken state.
      setDeferredPrompt(null);
      setManualInstall(true);
    } finally {
      setInstalling(false);
    }
  }

  if (!visible || (!isIos && !deferredPrompt && !manualInstall)) return null;

  return (
    <aside
      aria-label="Instalação do Mapeia Focos"
      className="fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-[90] mx-auto max-w-[410px] rounded-mf-lg border border-mf-border bg-mf-surface p-4 text-mf-ink shadow-mf-overlay"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-mf-md bg-mf-primary-soft text-mf-primary">
          <Smartphone size={23} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-mf-body font-bold">Instale o Mapeia Focos</p>
          <p className="mt-1 text-mf-body-sm text-mf-muted">
            Acesse com mais praticidade pela tela inicial do seu dispositivo.
          </p>
        </div>
        <button type="button" aria-label="Fechar sugestão de instalação" onClick={dismiss}
          className="rounded-mf-sm p-2 text-mf-muted hover:bg-mf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mf-primary">
          <X size={19} aria-hidden="true" />
        </button>
      </div>
      {isIos ? (
        <p className="mt-3 flex items-start gap-2 rounded-mf-md bg-mf-subtle p-3 text-mf-body-sm">
          <Share2 size={19} className="shrink-0 text-mf-primary" aria-hidden="true" />
          No iPhone ou iPad, abra esta página no Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.
        </p>
      ) : deferredPrompt ? (
        <button type="button" onClick={() => void install()} disabled={installing}
          className="mf-button mf-button-primary mt-4 w-full">
          <Download size={18} aria-hidden="true" />
          {installing ? "Abrindo instalação..." : "Instalar aplicativo"}
        </button>
      ) : (
        <p className="mt-3 rounded-mf-md bg-mf-subtle p-3 text-mf-body-sm text-mf-info">
          Abra o menu do navegador e escolha “Instalar aplicativo” ou “Adicionar à tela inicial”, se disponível.
        </p>
      )}
      <button type="button" onClick={dismiss}
        className="mt-2 w-full rounded-mf-sm py-2 text-mf-body-sm font-semibold text-mf-muted hover:text-mf-ink">
        Agora não
      </button>
    </aside>
  );
}
