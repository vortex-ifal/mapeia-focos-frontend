"use client";

import { ArrowLeft, ChevronDown, Layers3, Loader2, MapPin, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "react-toastify";

import {
  LocationRequestError,
  requestCurrentCoordinates,
  saveSelectedLocation,
} from "@/controllers/citizen/location.controller";
import { getOccurrenceDraft } from "@/controllers/citizen/occurrence.controller";
import { reverseGeocode } from "@/services/api/location.service";

type ScreenMode = "request" | "manual" | "denied";

function TerritoryMap() {
  return (
    <div className="relative h-[300px] w-full overflow-hidden rounded-mf-lg border border-mf-border bg-mf-subtle">
      {/* Ruas horizontais */}
      <div className="absolute left-[-5%] top-[12%] h-[12px] w-[110%] rotate-[3deg] bg-white" />
      <div className="absolute left-[-5%] top-[27%] h-[10px] w-[110%] -rotate-[2deg] bg-white" />
      <div className="absolute left-[-5%] top-[42%] h-[12px] w-[110%] rotate-[3deg] bg-white" />
      <div className="absolute left-[-5%] top-[57%] h-[10px] w-[110%] -rotate-[2deg] bg-white" />
      <div className="absolute left-[-5%] top-[72%] h-[12px] w-[110%] rotate-[2deg] bg-white" />

      {/* Ruas verticais */}
      <div className="absolute left-[14%] top-[-12%] h-[130%] w-[10px] -rotate-[4deg] bg-white" />
      <div className="absolute left-[34%] top-[-12%] h-[130%] w-[10px] rotate-[4deg] bg-white" />
      <div className="absolute left-[64%] top-[-12%] h-[130%] w-[10px] -rotate-[4deg] bg-white" />
      <div className="absolute left-[84%] top-[-12%] h-[130%] w-[10px] rotate-[4deg] bg-white" />

      {/* Localização selecionada */}
      <div className="absolute left-[66%] top-[30%] flex h-[52px] w-[52px] -translate-x-1/2 items-center justify-center rounded-full border border-mf-primary/40 bg-mf-canvas/70">
        <span className="h-[14px] w-[14px] rounded-full border-[3px] border-white bg-mf-primary shadow-sm" />
      </div>

      {/* Legenda */}
      <div className="absolute bottom-3 left-3 right-3 flex h-[44px] items-center justify-between rounded-mf-md border border-mf-border bg-white px-[10px] text-mf-caption">
        <div className="flex items-center gap-2 text-mf-muted">
          <span className="flex items-center gap-1">
            <span className="h-[7px] w-[7px] rounded-full bg-mf-info" />
            ocorrência
          </span>

          <span className="flex items-center gap-1">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-mf-primary/40">
              <span className="h-[6px] w-[6px] rounded-full bg-mf-primary" />
            </span>
            selecionada
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-semibold text-mf-ink">
          <Layers3 size={18} />
          Camadas
          <ChevronDown size={16} />
        </div>
      </div>
    </div>
  );
}

export function RequestLocation() {
  const router = useRouter();

  const requestVersionRef = useRef(0);
  const permissionDialogRef = useRef<HTMLElement>(null);
  const gpsTriggerRef = useRef<HTMLButtonElement>(null);

  const [mode, setMode] = useState<ScreenMode>("request");

  const [manualAddress, setManualAddress] = useState(
    () => getOccurrenceDraft()?.address ?? "",
  );

  const [isLocating, setIsLocating] = useState(false);
  const [showPermissionExplainer, setShowPermissionExplainer] = useState(false);

  useEffect(() => {
    return () => {
      requestVersionRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (showPermissionExplainer) {
      permissionDialogRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
      return;
    }
    // Return keyboard focus to the action that opened the dialog.
    if (document.activeElement === document.body) gpsTriggerRef.current?.focus();
  }, [showPermissionExplainer]);

  function handlePermissionDialogKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setShowPermissionExplainer(false);
      gpsTriggerRef.current?.focus();
      return;
    }
    if (event.key !== "Tab") return;
    const buttons = Array.from(
      permissionDialogRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [],
    );
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function invalidateGpsRequest() {
    requestVersionRef.current += 1;

    setIsLocating(false);
  }

  function handleBack() {
    invalidateGpsRequest();

    router.back();
  }

  function handleOpenManual() {
    setShowPermissionExplainer(false);
    invalidateGpsRequest();

    setMode("manual");
  }

  async function handleCurrentLocation() {
    if (isLocating) {
      return;
    }

    setShowPermissionExplainer(false);
    const requestVersion = ++requestVersionRef.current;

    setIsLocating(true);

    try {
      const coordinates = await requestCurrentCoordinates();

      if (requestVersionRef.current !== requestVersion) {
        return;
      }

      let address = `${coordinates.latitude.toFixed(
        6,
      )}, ${coordinates.longitude.toFixed(6)}`;

      let context = "Localização obtida pelo GPS";

      try {
        const resolved = await reverseGeocode(
          coordinates.latitude,
          coordinates.longitude,
        );

        if (requestVersionRef.current !== requestVersion) {
          return;
        }

        address = resolved.address;

        context = resolved.context;
      } catch {
        if (requestVersionRef.current !== requestVersion) {
          return;
        }

        toast.info(
          "Localização obtida, mas não foi possível identificar o endereço automaticamente.",
        );
      }

      if (requestVersionRef.current !== requestVersion) {
        return;
      }

      saveSelectedLocation({
        address,
        context,
        source: "gps",
        ...coordinates,
      });

      router.push("/nova-ocorrencia");
    } catch (error) {
      if (requestVersionRef.current !== requestVersion) {
        return;
      }

      if (error instanceof LocationRequestError) {
        if (error.reason === "denied") {
          setMode("denied");

          return;
        }

        if (error.reason === "unsupported") {
          setMode("manual");

          toast.warning(error.message);

          return;
        }

        setMode("request");

        toast.warning(error.message);

        return;
      }

      setMode("request");

      toast.warning("Não foi possível obter sua localização. Tente novamente.");
    } finally {
      if (requestVersionRef.current === requestVersion) {
        setIsLocating(false);
      }
    }
  }

  function handleManualLocation() {
    const address = manualAddress.trim();

    if (address.length < 3) {
      toast.warning("Informe um endereço ou referência.");

      return;
    }

    invalidateGpsRequest();

    saveSelectedLocation({
      address,
      context: "Endereço informado manualmente",
      source: "manual",
    });

    router.push("/nova-ocorrencia");
  }

  const showManualField = mode === "manual" || mode === "denied";

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div className="mx-auto min-h-dvh w-full px-[18px] pb-[22px] pt-[18px] md:max-w-[760px] md:px-8">
        <header className="flex h-[52px] items-center">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Voltar"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-mf-md border border-mf-border bg-white"
          >
            <ArrowLeft size={20} />
          </button>

          <h1 className="ml-[10px] text-[18px] font-bold">Localização</h1>
        </header>

        <h2 className="mt-[14px] w-full text-[24px] font-extrabold leading-normal">
          Onde está a situação observada?
        </h2>

        <div className="mt-[14px]">
          <TerritoryMap />
        </div>

        <div
          className={`mt-[14px] flex items-center rounded-mf-md border border-mf-border px-[12px] ${
            mode === "denied"
              ? "min-h-[94px] bg-mf-warning-soft"
              : showManualField
                ? "min-h-[94px] bg-mf-info-soft"
                : "min-h-[80px] bg-mf-info-soft"
          }`}
        >
          <p className="text-mf-caption font-medium leading-[16px] text-mf-info">
            {mode === "denied"
              ? "A localização não foi permitida. Você ainda pode informar o endereço manualmente."
              : mode === "manual"
                ? "Informe o local manualmente. Não é necessário permitir acesso ao GPS."
                : "Permita o uso da sua localização para posicionar o mapa."}
          </p>
        </div>

        {showManualField ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();

              handleManualLocation();
            }}
          >
            <label className="mt-[14px] block min-h-[72px] rounded-mf-md border border-mf-border bg-white px-[12px] py-[10px]">
              <span className="block text-mf-caption font-semibold text-mf-muted">
                Endereço ou referência
              </span>

              <input
                value={manualAddress}
                onChange={(event) => setManualAddress(event.target.value)}
                autoFocus
                placeholder={
                  mode === "denied"
                    ? "Digite uma rua, bairro ou ponto de referência"
                    : "Rua, bairro ou ponto de referência"
                }
                className="mt-[6px] w-full bg-transparent text-mf-body-sm text-mf-ink outline-none placeholder:text-mf-placeholder"
              />
            </label>

            <button
              type="submit"
              className="mt-[14px] flex h-[52px] w-full items-center justify-center rounded-mf-md bg-mf-primary px-4 text-mf-body-sm font-bold text-white transition hover:bg-mf-primary-hover active:scale-[0.99]"
            >
              Confirmar localização
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              ref={gpsTriggerRef}
              onClick={() => setShowPermissionExplainer(true)}
              disabled={isLocating}
              className="mt-[14px] flex h-[52px] w-full items-center justify-center rounded-mf-md bg-mf-primary px-4 text-mf-body-sm font-bold text-white transition hover:bg-mf-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLocating ? (
                <>
                  <Loader2 size={18} className="mr-2 animate-spin" />
                  Obtendo localização...
                </>
              ) : (
                "Usar minha localização"
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenManual}
              className="mt-[14px] flex h-[48px] w-full items-center justify-center rounded-mf-md border border-mf-border bg-white px-4 text-mf-body-sm font-bold text-mf-ink transition hover:bg-mf-subtle active:scale-[0.99]"
            >
              Informar manualmente
            </button>
          </>
        )}
      </div>

      {showPermissionExplainer ? (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-mf-ink/50 px-4 py-5 sm:items-center"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPermissionExplainer(false); }}>
          <section ref={permissionDialogRef} role="dialog" aria-modal="true" aria-labelledby="location-permission-heading"
            onKeyDown={handlePermissionDialogKeyDown}
            aria-describedby="location-permission-explainer"
            className="w-full max-w-[440px] rounded-mf-lg bg-mf-surface p-5 text-mf-ink shadow-mf-overlay">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-mf-md bg-mf-primary-soft text-mf-primary">
                <MapPin size={24} aria-hidden="true" />
              </span>
              <button type="button" onClick={() => setShowPermissionExplainer(false)}
                aria-label="Fechar explicação de localização"
                className="rounded-mf-sm p-2 text-mf-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mf-primary">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <h2 id="location-permission-heading" className="mt-4 text-mf-h3 font-bold">
              Permitir acesso à localização?
            </h2>
            <p id="location-permission-explainer" className="mt-2 text-mf-body-sm text-mf-muted">
              Usaremos sua localização apenas para ajudar a identificar o endereço da ocorrência.
              Você poderá conferir o local antes de enviar o registro.
            </p>
            <p className="mt-2 text-mf-label text-mf-muted">
              Ao continuar, seu navegador poderá solicitar a permissão de localização.
            </p>
            <button type="button" autoFocus onClick={() => void handleCurrentLocation()}
              disabled={isLocating} className="mf-button mf-button-primary mt-5 w-full">
              Continuar e permitir
            </button>
            <button type="button" onClick={handleOpenManual}
              className="mf-button mf-button-secondary mt-2 w-full">
              Informar endereço manualmente
            </button>
          </section>
        </div>
      ) : null}
    </main>
  );
}
