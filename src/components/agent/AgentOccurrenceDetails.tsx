"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Image as LucideImage, X } from "lucide-react";
import Link from "next/link";
import { toast } from "react-toastify";

import { AUTH_EVENT, LOGIN_ROUTE, clearAuthSession, hasActiveAgentSession } from "@/controllers/auth.controller";
import { AgentOccurrenceMap } from "@/components/agent/AgentOccurrenceMap";
import {
  canStartInspection,
  formatProtocolDisplay,
  getAgentInspectionPath,
  getAgentOccurrencePriorityPresentation,
  getAgentOccurrenceStatusPresentation,
  getAgentPrioritiesPath,
  getLocationDetails,
} from "@/controllers/agent/agent-occurrence-details.controller";
import { getOccurrenceDetails } from "@/services/api/occurrence-details.service";
import type { OccurrenceDetailMedia } from "@/types/occurrence-details";

type EvidenceImageProps = {
  src: string;
  alt: string;
  className: string;
  onRetry: () => void;
};

function EvidenceImage({ src, alt, className, onRetry }: EvidenceImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div role="status" className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-2 bg-mf-subtle p-2 text-center text-mf-caption text-mf-muted">
        <LucideImage size={20} aria-hidden="true" />
        <span>Foto indisponível</span>
        <button type="button" onClick={() => { setFailed(false); onRetry(); }}
          className="font-bold text-mf-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mf-primary">
          Tentar novamente
        </button>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer"
    draggable={false} onDragStart={(event) => event.preventDefault()}
    onError={() => setFailed(true)} className={className} />;
}

type AgentOccurrenceDetailsProps = {
  occurrenceId: string;
};

export function AgentOccurrenceDetails({
  occurrenceId,
}: AgentOccurrenceDetailsProps) {
  const [selectedMedia, setSelectedMedia] =
    useState<OccurrenceDetailMedia | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    let redirecting = false;
    function validateSession() {
      if (redirecting) return;
      if (!hasActiveAgentSession()) {
        redirecting = true;
        setSessionChecked(false);
        clearAuthSession();
        window.location.replace(LOGIN_ROUTE);
        return;
      }
      setSessionChecked(true);
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") validateSession();
    };
    validateSession();
    window.addEventListener("pageshow", validateSession);
    window.addEventListener("popstate", validateSession);
    window.addEventListener("focus", validateSession);
    window.addEventListener(AUTH_EVENT, validateSession);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pageshow", validateSession);
      window.removeEventListener("popstate", validateSession);
      window.removeEventListener("focus", validateSession);
      window.removeEventListener(AUTH_EVENT, validateSession);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const occurrenceQuery = useQuery({
    queryKey: ["agent", "occurrence", occurrenceId],
    queryFn: () => getOccurrenceDetails(occurrenceId),
    enabled: sessionChecked,
    networkMode: "always",
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const occurrence = occurrenceQuery.data;

  const priorityPresentation = getAgentOccurrencePriorityPresentation(
    occurrence?.priority,
  );
  const statusPresentation = getAgentOccurrenceStatusPresentation(
    occurrence?.status,
  );
  const location = occurrence
    ? getLocationDetails(occurrence)
    : { street: "", context: "" };
  const protocolTitle = formatProtocolDisplay(occurrence?.protocol);
  const canStart = occurrence ? canStartInspection(occurrence.status) : false;

  const mediaList = occurrence?.media ?? [];
  const displayMediaSlots: (OccurrenceDetailMedia | null)[] = [
    mediaList[0] ?? null,
    mediaList[1] ?? null,
    mediaList[2] ?? null,
  ];

  async function openEvidence(mediaId?: string) {
    if (mediaList.length === 0) {
      toast.info("Nenhuma imagem anexada a esta ocorrência.");
      return;
    }
    // Refresh short-lived signed URLs when the user opens a photo.
    let files = mediaList;
    if (navigator.onLine) {
      try {
        const refreshed = await occurrenceQuery.refetch();
        if (refreshed.isError) {
          toast.info("Não foi possível atualizar as imagens. Exibindo a versão disponível.");
        } else if (refreshed.data?.media?.length) {
          files = refreshed.data.media;
        }
      } catch {
        toast.info("Não foi possível atualizar as imagens. Exibindo a versão disponível.");
      }
    }
    const chosen = files.find((item) => item.id === mediaId) ?? files[0];
    setSelectedMedia(chosen);
    setIsViewerOpen(true);
  }

  const handleOpenEvidenceViewer = () => { void openEvidence(); };

  function retryEvidenceImage() {
    if (!navigator.onLine) {
      toast.info("Conecte-se à internet para carregar esta foto.");
      return;
    }
    void occurrenceQuery.refetch().then((fresh) => {
      if (fresh.isError || !fresh.data?.media?.length) {
        toast.error("Não foi possível atualizar a foto. Tente novamente.");
        return;
      }
      if (selectedMedia) {
        const updated = fresh.data.media.find(item => item.id === selectedMedia.id);
        if (updated?.url) setSelectedMedia(updated);
        else toast.info("Esta foto não está mais disponível.");
      }
    }).catch(() => {
      toast.error("Não foi possível atualizar a foto. Tente novamente.");
    });
  }

  if (!sessionChecked) {
    return <main className="min-h-dvh bg-mf-canvas" aria-busy="true" />;
  }

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div
        className="
          mx-auto
          flex
          min-h-dvh
          w-full
          max-w-[390px]
          flex-col
          px-[18px]
          pb-8
          pt-4
          max-[360px]:px-4
        "
      >
        {/* Header */}
        <header className="flex h-12 items-center gap-3">
          <Link
            href={getAgentPrioritiesPath()}
            aria-label="Voltar para prioridades do dia"
            title="Voltar"
            className="
              flex
              h-11
              w-11
              shrink-0
              items-center
              justify-center
              rounded-mf-md
              border
              border-mf-border
              bg-white
              text-mf-ink
              shadow-sm
              transition-colors
              hover:bg-mf-subtle
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-mf-primary
              focus-visible:ring-offset-2
            "
          >
            <ArrowLeft size={20} strokeWidth={1.8} aria-hidden="true" />
          </Link>

          <h1
            className="
              text-[18px]
              font-extrabold
              leading-tight
              tracking-[-0.2px]
              text-mf-ink
            "
          >
            {occurrenceQuery.isPending ? "Carregando ocorrência..." : protocolTitle}
          </h1>
        </header>

        {/* Loading state */}
        {occurrenceQuery.isPending ? (
          <div
            className="
              mt-6
              rounded-[14px]
              border
              border-mf-border
              bg-white
              p-6
              text-center
              text-mf-label
              text-mf-muted
            "
          >
            Carregando informações da ocorrência...
          </div>
        ) : null}

        {/* Error state */}
        {occurrenceQuery.isError ? (
          <div
            role="alert"
            className="
              mt-6
              rounded-[14px]
              border
              border-mf-danger-soft
              bg-mf-danger-soft
              p-4
              text-left
            "
          >
            <p className="text-mf-label leading-5 text-mf-danger">
              {occurrenceQuery.error instanceof Error
                ? occurrenceQuery.error.message
                : "Não foi possível carregar os detalhes da ocorrência."}
            </p>

            <div className="mt-3 flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  void occurrenceQuery.refetch();
                }}
                className="
                  text-mf-caption
                  font-bold
                  text-mf-danger
                  underline
                  underline-offset-2
                "
              >
                Tentar novamente
              </button>

              <Link
                href={getAgentPrioritiesPath()}
                className="
                  text-mf-caption
                  font-semibold
                  text-mf-muted
                  underline
                  underline-offset-2
                "
              >
                Voltar às prioridades
              </Link>
            </div>
          </div>
        ) : null}

        {/* Occurrence content */}
        {occurrence ? (
          <div className="mt-3 flex flex-1 flex-col">
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`
                  flex
                  h-8
                  items-center
                  rounded-full
                  px-3
                  text-mf-caption
                  font-semibold
                  ${priorityPresentation.className}
                `}
              >
                {priorityPresentation.label}
              </span>

              <span
                className={`
                  flex
                  h-8
                  items-center
                  rounded-full
                  px-3
                  text-mf-caption
                  font-semibold
                  ${statusPresentation.className}
                `}
              >
                {statusPresentation.label}
              </span>
            </div>

            {/* Map */}
            <div className="mt-3.5">
              <AgentOccurrenceMap
                latitude={occurrence.latitude}
                longitude={occurrence.longitude}
                displayCode={occurrence.protocol}
              />
            </div>

            {/* Address Card */}
            <section
              aria-label="Localização da ocorrência"
              className="
                mt-3.5
                rounded-[14px]
                border
                border-mf-border
                bg-white
                px-4
                py-3.5
              "
            >
              <h2
                className="
                  text-[15px]
                  font-extrabold
                  leading-snug
                  text-mf-ink
                "
              >
                {location.street}
              </h2>

              <p
                className="
                  mt-1
                  text-mf-caption
                  leading-relaxed
                  text-mf-muted
                "
              >
                {location.context}
              </p>
            </section>

            {/* Evidências Section */}
            <section aria-label="Evidências" className="mt-5">
              <h3
                className="
                  text-mf-body
                  font-extrabold
                  leading-tight
                  text-mf-ink
                "
              >
                Evidências
              </h3>

              <div
                className="
                  mt-2.5
                  grid
                  grid-cols-3
                  gap-2.5
                "
              >
                {displayMediaSlots.map((item, index) => {
                  const hasImage = Boolean(item?.url);

                  return (
                    <div
                      key={item?.id ?? `placeholder-${index}`}
                      className="
                        relative
                        aspect-square
                        w-full
                        overflow-hidden
                        rounded-mf-md
                        border
                        border-mf-border
                        bg-mf-subtle
                        select-none
                      "
                      onContextMenu={(e) => e.preventDefault()}
                      style={{ WebkitTouchCallout: "none" }}
                    >
                      {hasImage && item?.url ? (
                        <>
                          <EvidenceImage
                            key={item.url}
                            src={item.url}
                            alt={`Evidência ${index + 1}`}
                            onRetry={retryEvidenceImage}
                            className="pointer-events-none h-full w-full select-none object-cover"
                          />

                          {/* Transparent protective layer to block native touch-callout and camera roll saves */}
                          <button
                            type="button"
                            onClick={() => { void openEvidence(item.id); }}
                            aria-label={`Visualizar miniatura da evidência ${index + 1}`}
                            className="
                              absolute
                              inset-0
                              cursor-pointer
                              focus-visible:outline-none
                              focus-visible:ring-2
                              focus-visible:ring-mf-primary
                            "
                          />
                        </>
                      ) : (
                        <div
                          className="
                            flex
                            h-full
                            w-full
                            items-center
                            justify-center
                            text-mf-muted
                          "
                        >
                          <LucideImage
                            size={24}
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleOpenEvidenceViewer}
                className="
                  mt-2.5
                  inline-block
                  text-mf-label
                  font-semibold
                  text-mf-primary
                  underline
                  underline-offset-2
                  transition
                  hover:opacity-80
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-mf-primary
                "
              >
                Visualizar evidências
              </button>
            </section>

            {/* Footer action button */}
            <div className="mt-auto pt-6">
              {canStart ? (
                <Link
                  href={getAgentInspectionPath(occurrenceId)}
                  className="
                    flex
                    h-[50px]
                    w-full
                    items-center
                    justify-center
                    rounded-[14px]
                    bg-mf-primary
                    px-4
                    text-center
                    text-[15px]
                    font-bold
                    text-white
                    no-underline
                    transition-all
                    hover:bg-mf-primary-hover
                    active:scale-[0.99]
                    focus-visible:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-mf-primary
                    focus-visible:ring-offset-2
                  "
                >
                  Iniciar vistoria
                </Link>
              ) : (
                <div>
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="A vistoria só pode ser iniciada para ocorrências encaminhadas para vistoria."
                    className="
                      flex
                      h-[50px]
                      w-full
                      cursor-not-allowed
                      items-center
                      justify-center
                      rounded-mf-md
                      border
                      border-mf-border
                      bg-mf-subtle
                      px-4
                      text-center
                      text-mf-body-sm
                      font-bold
                      text-mf-muted
                      opacity-60
                    "
                  >
                    Iniciar vistoria
                  </button>

                  <p
                    className="
                      mt-1.5
                      text-center
                      text-mf-caption
                      leading-normal
                      text-mf-muted
                    "
                  >
                    A vistoria só pode ser iniciada quando a ocorrência estiver
                    encaminhada para vistoria.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* Evidence Viewer Modal (with anti-save privacy protection) */}
        {isViewerOpen && selectedMedia ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Visualizador de evidências"
            className="
              fixed
              inset-0
              z-[9999]
              flex
              items-center
              justify-center
              bg-black/75
              p-4
            "
            onClick={() => setIsViewerOpen(false)}
          >
            <div
              className="
                relative
                flex
                w-full
                max-w-[400px]
                flex-col
                overflow-hidden
                rounded-[16px]
                bg-white
                p-4
                shadow-2xl
              "
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
              style={{ WebkitTouchCallout: "none", userSelect: "none" }}
            >
              <div className="flex items-center justify-between pb-3">
                <p className="text-mf-body-sm font-bold text-mf-ink">
                  Evidência registrada
                </p>

                <button
                  type="button"
                  onClick={() => setIsViewerOpen(false)}
                  aria-label="Fechar visualizador"
                  className="
                    flex
                    h-8
                    w-8
                    items-center
                    justify-center
                    rounded-full
                    text-mf-muted
                    hover:bg-mf-subtle
                    hover:text-mf-ink
                  "
                >
                  <X size={18} strokeWidth={2} />
                </button>
              </div>

              <div
                className="
                  relative
                  flex
                  min-h-[220px]
                  w-full
                  items-center
                  justify-center
                  overflow-hidden
                  rounded-mf-md
                  bg-mf-subtle
                  select-none
                "
                onContextMenu={(e) => e.preventDefault()}
              >
                {selectedMedia.url ? (
                  <>
                    <EvidenceImage
                      key={selectedMedia.url}
                      src={selectedMedia.url}
                      alt="Evidência ampliada"
                      onRetry={retryEvidenceImage}
                      className="pointer-events-none max-h-[360px] w-full select-none object-contain"
                    />

                    {/* Transparent anti-save overlay */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-auto"
                      onContextMenu={(e) => e.preventDefault()}
                    />
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-8 text-mf-muted">
                    <LucideImage size={32} strokeWidth={1.5} />
                    <p className="text-mf-caption">Foto não disponível</p>
                  </div>
                )}
              </div>

              {mediaList.length > 1 ? (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {mediaList.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMedia(m)}
                      aria-label={`Ver imagem ${idx + 1}`}
                      className={`
                        h-12
                        w-12
                        shrink-0
                        overflow-hidden
                        rounded-mf-sm
                        border
                        transition-colors
                        ${
                          selectedMedia.id === m.id
                            ? "border-mf-primary ring-2 ring-mf-primary"
                            : "border-mf-border opacity-70"
                        }
                      `}
                    >
                      {m.url ? (
                        <EvidenceImage
                          key={m.url}
                          src={m.url}
                          alt={`Miniatura ${idx + 1}`}
                          onRetry={retryEvidenceImage}
                          className="pointer-events-none h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-mf-subtle text-mf-muted">
                          <LucideImage
                            size={18}
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setIsViewerOpen(false)}
                className="
                  mt-4
                  h-10
                  w-full
                  rounded-[10px]
                  border
                  border-mf-border
                  bg-white
                  text-mf-label
                  font-bold
                  text-mf-ink
                  hover:bg-mf-subtle
                "
              >
                Fechar
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
