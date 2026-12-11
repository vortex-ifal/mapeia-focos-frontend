"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronDown,
  CircleCheck,
  ImageIcon,
  Layers3,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import {
  getAuthSession,
  CITIZEN_OCCURRENCES_ROUTE,
  getAuthSessionSnapshot,
  hasActiveCitizenSession,
  subscribeToAuthSession,
} from "@/controllers/auth.controller";
import { CITIZEN_OCCURRENCES_QUERY_KEY } from "@/controllers/citizen/my-occurrences.controller";
import {
  discardPendingMediaAndFinish,
  getOccurrenceDraftSnapshot,
  getPendingFiles,
  hasPendingMediaUpload,
  subscribeToOccurrenceDraft,
  submitOccurrence,
} from "@/controllers/citizen/occurrence.controller";

import type { OccurrenceFormData } from "@/types/occurrence";

export const situationLabelsExamples: Record<string, string> = {
  standingWaterContainers: "Recipientes com água parada",
  accumulatedWaterTerrain: "Água acumulada em terreno",
  uncoveredReservoir: "Reservatório destampado",
};

type SubmitView = "review" | "submitting" | "success";

function FlowHeader({
  title,
  onBack,
  disabled = false,
}: {
  title: string;
  onBack: () => void;
  disabled?: boolean;
}) {
  return (
    <header className="flex h-[52px] items-center">
      <button
        type="button"
        onClick={onBack}
        disabled={disabled}
        aria-label="Voltar"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-mf-md border border-mf-border bg-white disabled:cursor-default"
      >
        <ArrowLeft size={20} />
      </button>

      <h1 className="ml-[10px] text-[18px] font-bold">{title}</h1>
    </header>
  );
}

function ReviewMap() {
  return (
    <div className="relative aspect-[354/190] w-full overflow-hidden rounded-mf-lg border border-mf-border bg-mf-subtle md:aspect-auto md:h-[280px]">
      <div className="absolute left-[-5%] top-[15%] h-[11px] w-[110%] rotate-[3deg] bg-white" />

      <div className="absolute left-[-5%] top-[35%] h-[9px] w-[110%] -rotate-[1deg] bg-white" />

      <div className="absolute left-[-5%] top-[57%] h-[11px] w-[110%] rotate-[2deg] bg-white" />

      <div className="absolute left-[-5%] top-[78%] h-[9px] w-[110%] -rotate-[2deg] bg-white" />

      <div className="absolute left-[18%] top-[-16%] h-[142%] w-[10px] -rotate-[3deg] bg-white" />

      <div className="absolute left-[42%] top-[-16%] h-[142%] w-[10px] rotate-[2deg] bg-white" />

      <div className="absolute left-[67%] top-[-16%] h-[142%] w-[10px] -rotate-[4deg] bg-white" />

      <div className="absolute left-[90%] top-[-16%] h-[142%] w-[10px] rotate-[2deg] bg-white" />

      <div className="absolute left-[66%] top-[42%] flex h-[52px] w-[52px] -translate-x-1/2 items-center justify-center rounded-full border border-mf-primary/40 bg-mf-canvas/70">
        <span className="h-[14px] w-[14px] rounded-full border-[3px] border-white bg-mf-primary shadow-sm" />
      </div>

      <div className="absolute bottom-3 left-3 right-3 flex h-[44px] items-center justify-between rounded-mf-md border border-mf-border bg-white px-3 text-mf-caption">
        <div className="flex items-center gap-3 text-mf-muted">
          <span className="flex items-center gap-1">
            <span className="h-[7px] w-[7px] rounded-full bg-mf-info" />
            ocorrência
          </span>

          <span className="flex items-center gap-1">
            <span className="flex h-[20px] w-[20px] items-center justify-center rounded-full border border-mf-primary/40">
              <span className="h-[6px] w-[6px] rounded-full bg-mf-primary" />
            </span>
            selecionada
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-semibold text-mf-ink">
          <Layers3 size={16} />
          Camadas
          <ChevronDown size={14} />
        </div>
      </div>
    </div>
  );
}

function SubmittingOccurrence() {
  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div className="mx-auto w-full px-[18px] pb-[22px] pt-[18px] md:max-w-[760px] md:px-8">
        <FlowHeader title="Enviando ocorrência" onBack={() => {}} disabled />

        <div className="mt-[14px] flex h-[220px] w-full flex-col gap-[10px] rounded-mf-md border border-mf-border bg-white p-[12px]">
          <div className="h-[20px] w-[51%] mf-skeleton rounded-mf-sm" />

          <div className="h-[28px] w-[82%] mf-skeleton rounded-mf-sm" />

          <div className="h-[28px] w-[82%] mf-skeleton rounded-mf-sm" />

          <div className="h-[28px] w-[82%] mf-skeleton rounded-mf-sm" />
        </div>

        <p className="mt-[14px] text-mf-body-sm font-medium text-mf-muted">
          Enviando localização, informações e evidências...
        </p>
      </div>
    </main>
  );
}

function SuccessOccurrence({
  reference,
  onRegisterAnother,
}: {
  reference: string;
  onRegisterAnother: () => void;
}) {
  const isLongReference = reference.length > 16;

  const sessionSnapshot = useSyncExternalStore(
    subscribeToAuthSession,
    getAuthSessionSnapshot,
    () => null,
  );

  const isAuthenticatedCitizen =
    sessionSnapshot !== null && hasActiveCitizenSession();

  const trackOccurrenceHref = isAuthenticatedCitizen
    ? CITIZEN_OCCURRENCES_ROUTE
    : getAuthSession()?.role === "agent"
      ? "/dia-em-campo/prioridades"
      : `/acompanhar-referencia${
        reference && reference !== "Referência indisponível"
          ? `?referencia=${encodeURIComponent(reference)}`
          : ""
      }`;

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div className="mx-auto w-full px-[18px] pb-[22px] pt-[18px] md:max-w-[760px] md:px-8">
        <FlowHeader title="Ocorrência registrada" onBack={onRegisterAnother} />

        <h2 className="mt-[14px] text-[28px] font-extrabold leading-normal">
          Registro enviado com sucesso
        </h2>

        <div className="mt-[14px] flex min-h-[120px] w-[219px] max-w-full flex-col gap-[5px] rounded-[16px] border border-mf-border bg-white p-[16px]">
          <p className="text-mf-caption font-medium text-mf-muted">
            Referência para acompanhamento
          </p>

          <p
            className={`break-all font-extrabold leading-normal text-mf-ink ${
              isLongReference ? "text-mf-body" : "text-[24px]"
            }`}
          >
            {reference}
          </p>
        </div>

        <div className="mt-[14px] flex min-h-[86px] w-full items-center rounded-mf-md border border-mf-border bg-mf-info-soft px-[12px]">
          <p className="text-mf-caption font-medium leading-normal text-mf-info">
            A ocorrência entra em análise. Atualizações registradas pela equipe
            aparecerão no acompanhamento.
          </p>
        </div>

        <Link
          href={trackOccurrenceHref}
          className="mt-[14px] flex h-[52px] w-full items-center justify-center rounded-mf-md bg-mf-primary px-[16px] text-center text-mf-body-sm font-bold text-white no-underline transition hover:bg-mf-primary-hover active:scale-[0.99]"
        >
          Acompanhar ocorrência
        </Link>

        <button
          type="button"
          onClick={onRegisterAnother}
          className="mt-[14px] flex h-[48px] w-full items-center justify-center rounded-mf-md border border-mf-border bg-white px-[16px] text-mf-body-sm font-bold text-mf-ink transition hover:bg-mf-subtle active:scale-[0.99]"
        >
          Registrar outra
        </button>
      </div>
    </main>
  );
}

export function ReviewOccurrence() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const submitLockRef = useRef(false);

  const [view, setView] = useState<SubmitView>("review");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [reference, setReference] = useState("");

  const [submitError, setSubmitError] = useState<string | null>(null);

  const [activeOccurrence, setActiveOccurrence] =
    useState<OccurrenceFormData | null>(null);

  const draftSnapshot = useSyncExternalStore(
    subscribeToOccurrenceDraft,
    getOccurrenceDraftSnapshot,
    () => null,
  );

  const occurrence = useMemo<OccurrenceFormData | null>(() => {
    if (!draftSnapshot) {
      return null;
    }

    try {
      return JSON.parse(draftSnapshot) as OccurrenceFormData;
    } catch {
      return null;
    }
  }, [draftSnapshot]);

  const reviewOccurrence = occurrence ?? activeOccurrence;

  const pendingFiles = getPendingFiles();

  const mediaNames = pendingFiles.map((file) => file.name);

  const hasMedia = mediaNames.length > 0;

  const lostMedia =
    !hasMedia && Boolean(reviewOccurrence?.evidenceNames?.length);

  const [previewUrls] = useState<string[]>(() => {
    return typeof window !== "undefined"
      ? getPendingFiles().map((file) => URL.createObjectURL(file))
      : [];
  });

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  useEffect(() => {
    if (!draftSnapshot && view === "review" && !activeOccurrence) {
      router.replace("/nova-ocorrencia");
    }
  }, [draftSnapshot, view, activeOccurrence, router]);

  const [hasPendingMedia, setHasPendingMedia] = useState(() =>
    hasPendingMediaUpload(),
  );

  async function handleSend() {
    const data = occurrence ?? activeOccurrence;

    if (!data || submitLockRef.current) {
      return;
    }

    submitLockRef.current = true;

    setSubmitError(null);
    setActiveOccurrence(data);
    setIsSubmitting(true);
    setView("submitting");

    try {
      const result = await submitOccurrence(data);

      // A failed cache refresh must not turn a confirmed registration into a
      // retryable submit: the server may already have persisted the record.
      void queryClient.invalidateQueries({
        queryKey: CITIZEN_OCCURRENCES_QUERY_KEY,
      }).catch(() => {});

      const generatedReference =
        result.protocol?.trim().toUpperCase() ||
        result.protocolo?.trim().toUpperCase() ||
        result.id?.trim() ||
        "Referência indisponível";

      setReference(generatedReference);

      setView("success");
    } catch {
      if (hasPendingMediaUpload()) {
        setHasPendingMedia(true);
      } else {
        setSubmitError(
          "Não foi possível concluir o envio. Revise sua conexão e tente novamente.",
        );
      }

      setView("review");
    } finally {
      setIsSubmitting(false);
      submitLockRef.current = false;
    }
  }

  function handleDiscardAndFinish() {
    discardPendingMediaAndFinish();

    setActiveOccurrence(null);

    router.push(getAuthSession()?.role === "agent" ? "/dia-em-campo" : "/inicio");
  }

  function handleEdit() {
    router.push("/nova-ocorrencia");
  }

  function handleRegisterAnother() {
    discardPendingMediaAndFinish();

    setReference("");
    setActiveOccurrence(null);
    setSubmitError(null);

    router.push(getAuthSession()?.role === "agent" ? "/dia-em-campo" : "/inicio");
  }

  if (view === "submitting") {
    return <SubmittingOccurrence />;
  }

  if (view === "success") {
    return (
      <SuccessOccurrence
        reference={reference}
        onRegisterAnother={handleRegisterAnother}
      />
    );
  }

  if (!reviewOccurrence) {
    return null;
  }

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div className="mx-auto w-full px-[18px] pb-[22px] pt-[18px] md:max-w-[760px] md:px-8">
        <FlowHeader title="Revisar ocorrência" onBack={() => router.back()} />

        <section className="mt-[14px]">
          <ReviewMap />

          <div className="mt-[14px] min-h-[88px] rounded-mf-md border border-mf-border bg-white px-[13px] py-[11px]">
            <p className="text-mf-body-sm font-bold">{reviewOccurrence.address}</p>

            <p className="mt-1 text-mf-caption text-mf-muted">
              {reviewOccurrence.locationContext ?? "Localização definida"}
            </p>
          </div>
        </section>

        <section className="mt-[14px]">
          <h2 className="text-[18px] font-bold">Evidências</h2>

          {lostMedia ? (
            <div className="mt-[14px] rounded-mf-md border border-mf-border bg-mf-subtle p-[14px] text-mf-label text-mf-muted">
              <p className="font-semibold text-mf-ink">
                Mídias precisam ser selecionadas novamente
              </p>

              <p className="mt-1 leading-[18px]">
                A página foi recarregada e os arquivos em memória não estão mais
                disponíveis.
              </p>

              <button
                type="button"
                onClick={handleEdit}
                className="mt-2 text-mf-caption font-bold text-mf-primary underline"
              >
                Voltar e selecionar fotos
              </button>
            </div>
          ) : hasMedia ? (
            <>
              <div className="mt-[14px] flex h-[56px] items-center justify-center gap-2 rounded-mf-md border border-mf-border bg-white">
                <CircleCheck size={20} className="text-mf-success" />

                <span className="text-mf-body-sm font-semibold text-mf-success">
                  Mídia adicionada
                </span>
              </div>

              <div className="mt-[14px] space-y-[10px]">
                {mediaNames.map((name, index) => (
                  <div
                    key={`${name}-${index}`}
                    className="flex items-start gap-3"
                  >
                    <div className="relative flex h-[82px] w-[104px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-mf-border bg-mf-subtle">
                      {previewUrls[index] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={previewUrls[index]}
                          alt={name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon size={20} />
                      )}
                    </div>

                    <div className="min-w-0 pt-1">
                      <p className="break-words text-mf-body-sm text-mf-muted">
                        {name}
                      </p>

                      <p className="mt-1 text-mf-label leading-[18px] text-mf-muted">
                        Imagem selecionada · {index + 1} de {mediaNames.length}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-[14px] flex h-[82px] items-start gap-3">
              <div className="flex h-[82px] w-[104px] shrink-0 items-center justify-center rounded-[10px] border border-mf-border bg-mf-subtle">
                <ImageIcon size={20} />
              </div>

              <div className="pt-1">
                <p className="text-mf-body-sm text-mf-muted">
                  Nenhuma mídia selecionada
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="mt-[14px]">
          <h2 className="text-[18px] font-bold">Situação observada</h2>

          <div className="mt-[14px] min-h-[150px] w-full rounded-[14px] border border-mf-border bg-white p-[15px]">
            <p className="text-mf-body-sm font-bold leading-[18px]">
              {situationLabelsExamples[reviewOccurrence.situationType] ??
                reviewOccurrence.situationType}
            </p>

            <p className="mt-[6px] text-mf-label leading-[17px] text-mf-muted">
              {reviewOccurrence.description}
            </p>
          </div>
        </section>

        {submitError && (
          <div className="mt-[14px] flex min-h-[86px] w-full items-center rounded-mf-md border border-mf-border bg-mf-danger-soft px-[12px]">
            <p className="text-mf-caption font-medium leading-normal text-mf-danger">
              {submitError}
            </p>
          </div>
        )}

        {hasPendingMedia ? (
          <>
            <div className="mf-banner mt-[14px] border-mf-primary/30 bg-mf-primary-soft p-[14px] text-mf-label text-mf-ink-strong">
              <p className="font-semibold text-mf-primary">
                Ocorrência registrada, fotos pendentes
              </p>

              <p className="mt-1 leading-[18px]">
                Sua ocorrência já foi salva no sistema, mas houve um problema ao
                enviar as fotos. Você pode tentar reenviá-las agora ou concluir
                sem as fotos.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={isSubmitting}
              className="mt-[14px] h-[52px] w-full rounded-mf-md bg-mf-primary px-4 text-mf-body-sm font-bold text-white transition hover:bg-mf-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Reenviando fotos..." : "Tentar reenviar fotos"}
            </button>

            <button
              type="button"
              onClick={handleDiscardAndFinish}
              disabled={isSubmitting}
              className="mt-[14px] h-[48px] w-full rounded-mf-md border border-mf-border bg-white px-4 text-mf-body-sm font-bold text-mf-muted transition hover:bg-mf-subtle"
            >
              Concluir sem fotos
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={isSubmitting}
              className="mt-[14px] h-[52px] w-full rounded-mf-md bg-mf-primary px-4 text-mf-body-sm font-bold text-white transition hover:bg-mf-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitError ? "Tentar novamente" : "Enviar ocorrência"}
            </button>

            <button
              type="button"
              onClick={handleEdit}
              className="mt-[14px] h-[48px] w-full rounded-mf-md border border-mf-border bg-white px-4 text-mf-body-sm font-bold text-mf-ink"
            >
              Voltar e editar
            </button>
          </>
        )}
      </div>
    </main>
  );
}