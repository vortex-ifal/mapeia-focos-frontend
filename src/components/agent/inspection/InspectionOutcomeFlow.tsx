"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CircleCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";

import {
  INSPECTION_OUTCOMES,
  getInspectionOutcomeLabel,
  inspectionDraftKey,
  isInspectionOutcome,
  isPendingReschedulingOutcome,
  type InspectionDraft,
  type InspectionOutcome,
} from "@/controllers/agent/inspection-outcome.controller";
import { getAuthSession, getAuthToken, mapRoleToUserRole } from "@/controllers/auth.controller";
import { decodeJwtPayload, type JwtAuthPayload } from "@/utils/jwt.utils";
import { useRouter } from "next/navigation";
import {
  canStartInspection,
  getAgentOccurrenceDetailsPath,
  getLocationDetails,
} from "@/controllers/agent/agent-occurrence-details.controller";
import {
  clearLocalInspectionDraft,
  getLocalInspectionDraft,
} from "@/controllers/agent/inspection.controller";
import { getOccurrenceDetails } from "@/services/api/occurrence-details.service";
import {
  deleteDraftOffline,
  enqueueInspection,
  listQueuedInspections,
  markDraftSynced,
  readDraftOffline,
  removeQueuedInspection,
  saveDraftOffline,
  type OfflineInspection,
} from "@/services/offline/agent-offline.db";
import {
  registerSyncRequest,
  syncPendingInspections,
} from "@/services/offline/inspection-sync";
import {
  getInspectionDraft,
  InspectionApiError,
  saveInspectionDraft,
  submitInspectionOutcome,
} from "@/services/api/inspection-outcome.service";

function hasActiveAgentSession(): boolean {
  const user = getAuthSession();
  const token = getAuthToken();
  if (!user || !token || user.role !== "agent" || user.token !== token) return false;
  const payload = decodeJwtPayload<JwtAuthPayload>(token);
  return Boolean(payload && mapRoleToUserRole(payload.role) === "agent" &&
    typeof payload.exp === "number" && payload.exp * 1000 > Date.now());
}

function readInspectionDraft(occurrenceId: string): InspectionDraft {
  const registration = getLocalInspectionDraft(occurrenceId);
  const blank: InspectionDraft = {
    outcome: null,
    notes: registration?.notes ?? "",
    condition: registration?.condition ?? "",
    actionsTaken: registration?.actionsTaken ?? "",
  };
  if (typeof window === "undefined") return blank;
  try {
    const saved = sessionStorage.getItem(inspectionDraftKey(occurrenceId, getAuthSession()?.id ?? "anonymous"));
    if (!saved) return blank;
    const value: unknown = JSON.parse(saved);
    if (!value || typeof value !== "object" || !("outcome" in value)) return blank;
    const record = value as Partial<InspectionDraft>;
    return {
      outcome: isInspectionOutcome(record.outcome) ? record.outcome : null,
      notes: registration?.notes ?? (typeof record.notes === "string" ? record.notes : ""),
      condition: registration?.condition ?? (typeof record.condition === "string" ? record.condition : ""),
      actionsTaken: registration?.actionsTaken ?? (typeof record.actionsTaken === "string" ? record.actionsTaken : ""),
      media: Array.isArray(record.media)
        ? record.media.filter((item): item is { id: string; url: string } =>
            item !== null && typeof item === "object" &&
            typeof item.id === "string" && typeof item.url === "string")
        : undefined,
    };
  } catch {
    return blank;
  }
}
const primary = "flex h-[52px] w-full items-center justify-center rounded-mf-md bg-mf-primary px-4 text-mf-body-sm font-bold text-white transition hover:bg-mf-primary-hover disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "flex h-[48px] w-full items-center justify-center rounded-mf-md border border-mf-border bg-white px-4 text-mf-body-sm font-bold text-mf-ink hover:bg-mf-subtle";

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="flex h-[52px] items-center gap-[10px]">
      <button type="button" onClick={onBack} aria-label="Voltar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-mf-md border border-mf-border bg-white"><ArrowLeft size={20} /></button>
      <h1 className="text-[18px] font-bold text-mf-ink">{title}</h1>
    </header>
  );
}

export function InspectionOutcomeFlow({ occurrenceId }: { occurrenceId: string }) {
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState<InspectionDraft>(() => readInspectionDraft(occurrenceId));
  const [authorized, setAuthorized] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedOutcome, setSubmittedOutcome] = useState<InspectionOutcome | null>(null);
  const [queuedJob, setQueuedJob] = useState<OfflineInspection | null>(null);
  const [syncingQueued, setSyncingQueued] = useState(false);
  const queuedOffline = queuedJob !== null;
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftMessage, setDraftMessage] = useState<string | null>(null);
  const [remoteLoading, setRemoteLoading] = useState(true);
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    function verify() {
      if (!hasActiveAgentSession()) {
        setAuthorized(false);
        window.location.replace("/entrar");
        return;
      }
      setAuthorized(true);
    }
    function visible() { if (document.visibilityState === "visible") verify(); }
    verify();
    window.addEventListener("pageshow", verify);
    window.addEventListener("popstate", verify);
    window.addEventListener("focus", verify);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("pageshow", verify);
      window.removeEventListener("popstate", verify);
      window.removeEventListener("focus", verify);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  useEffect(() => {
    if (!authorized) return;
    let cancelled=false;
    const agentId=getAuthSession()?.id;
    if(!agentId)return;
    void readDraftOffline(agentId,occurrenceId).then(saved=>{
      if(!cancelled && saved)setDraft(previous=>({
        ...previous,...saved,outcome:previous.outcome??saved.outcome,
      }));
    }).catch(()=>{}).finally(()=>{if(!cancelled)setDraftHydrated(true);});
    void listQueuedInspections(agentId)
      .then((jobs) => {
        if (cancelled) return;
        const matched =
          jobs.find((job) => job.occurrenceId === occurrenceId) ?? null;
        setQueuedJob(matched);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authorized, occurrenceId]);

  useEffect(() => {
    const onSynced = (event: Event) => {
      if (
        !(event instanceof CustomEvent) ||
        event.detail?.occurrenceId !== occurrenceId
      ) {
        return;
      }
      setQueuedJob(null);
      setSubmittedOutcome(draft.outcome);
      void queryClient.invalidateQueries({ queryKey: ["agent"] });
      void queryClient.invalidateQueries({ queryKey: ["manager"] });
    };
    window.addEventListener("mapeia-inspection-synced", onSynced);
    return () =>
      window.removeEventListener("mapeia-inspection-synced", onSynced);
  }, [occurrenceId, draft.outcome, queryClient]);

  useEffect(() => {
    if (!authorized) return;
    let cancelled = false;
    getInspectionDraft(occurrenceId)
      .then((remote) => {
        if (cancelled || !remote) return;
        // O servidor pode fornecer dados da T058; campos editados localmente não são apagados.
        setDraft((previous) => ({
          ...previous,
          condition: previous.condition || remote.condition || "",
          actionsTaken: previous.actionsTaken || remote.actionsTaken || "",
          notes: previous.notes || remote.notes || "",
          outcome: previous.outcome || (isInspectionOutcome(remote.result) ? remote.result : null),
        }));

      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          setDraftMessage(null);
          return;
        }
        setDraftMessage(
          reason instanceof Error
            ? `Rascunho remoto indisponível: ${reason.message}`
            : "Não foi possível consultar o rascunho.",
        );
      })
      .finally(() => { if (!cancelled) setRemoteLoading(false); });
    return () => { cancelled = true; };
  }, [authorized, occurrenceId]);

  useEffect(() => {
    if (submittedOutcome || queuedOffline || !authorized || !draftHydrated) return;
    try { sessionStorage.setItem(inspectionDraftKey(occurrenceId, getAuthSession()?.id ?? "anonymous"), JSON.stringify(draft)); } catch { /* Storage unavailable. */ }
    const agentId=getAuthSession()?.id;
    if(agentId && (draft.condition || draft.actionsTaken || draft.notes || draft.outcome)){
      void saveDraftOffline(agentId,occurrenceId,draft).catch(()=>{});
    }
  }, [draft, occurrenceId, submittedOutcome, queuedOffline, authorized, draftHydrated]);

  const occurrenceQuery = useQuery({
    queryKey: ["agent", "occurrence", occurrenceId],
    queryFn: () => getOccurrenceDetails(occurrenceId),
    enabled: authorized,
    networkMode: "always",
    staleTime: 30_000,
  });

  function back() {
    setError(null);
    if (stage === 3) setStage(2);
    else if (stage === 2) setStage(1);
    else {
      const destination=`/dia-em-campo/ocorrencias/${encodeURIComponent(occurrenceId)}/vistoria`;
      if(navigator.onLine)router.push(destination);
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Cached offline pages require full document navigation.
      else window.location.assign(destination);
    }
  }

  async function conclude() {
    if (!draft.outcome || !draft.condition.trim() || draft.condition.trim().length > 100 || !draft.actionsTaken.trim() || submitting || submittedOutcome || queuedOffline || remoteLoading) return;
    setError(null);
    setSubmitting(true);
    try {
      const completedOutcome = draft.outcome;
      const agentId=getAuthSession()?.id;
      if(!agentId)throw new Error("Faça login como agente antes de registrar.");
      // Persist the immutable completion and timestamp before attempting the API.
      const job = await enqueueInspection(agentId, occurrenceId, draft);
      if (!navigator.onLine) {
        void registerSyncRequest().catch(() => {});
        setQueuedJob(job);
        return;
      }
      try {
        await submitInspectionOutcome(occurrenceId, draft, {
          clientRequestId: job.id,
          performedAt: job.performedAt,
        });
      } catch (reason) {
        const isClientRejection =
          reason instanceof InspectionApiError &&
          [400, 401, 403, 404, 409, 422].includes(reason.status);

        if (isClientRejection) {
          await removeQueuedInspection(job);
          throw reason;
        }

        // Network or 5xx failure: keep durable job for safe idempotent retry.
        setQueuedJob(job);
        void registerSyncRequest().catch(() => {});
        return;
      }
      await removeQueuedInspection(job);
      sessionStorage.removeItem(inspectionDraftKey(occurrenceId, getAuthSession()?.id ?? "anonymous"));
      clearLocalInspectionDraft(occurrenceId);
      await deleteDraftOffline(agentId,occurrenceId);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["agent"] }),
        queryClient.invalidateQueries({ queryKey: ["manager"] }),
        queryClient.invalidateQueries({ queryKey: ["operations"] }),
        queryClient.invalidateQueries({ queryKey: ["assignment", "occurrence", occurrenceId] }),
        queryClient.invalidateQueries({ queryKey: ["priority", "occurrence", occurrenceId] }),
      ]);
      setSubmittedOutcome(completedOutcome);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Falha ao enviar a vistoria.");
    } finally {
      setSubmitting(false);
    }
  }

  async function saveDraft() {
    if (savingDraft || remoteLoading) return;
    setError(null);
    setDraftMessage(null);
    setSavingDraft(true);
    try {
      const agentId=getAuthSession()?.id;
      if(!agentId)throw new Error("Faça login como agente para salvar.");
      await saveDraftOffline(agentId,occurrenceId,draft);
      if(!navigator.onLine){
        setDraftMessage("Rascunho salvo neste dispositivo. Será sincronizado quando a conexão voltar.");
        return;
      }
      await saveInspectionDraft(occurrenceId, draft);
      await markDraftSynced(agentId,occurrenceId,draft);
      setDraftMessage("Rascunho salvo na API.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível salvar o rascunho.");
    } finally {
      setSavingDraft(false);
    }
  }

  if (!authorized) return <main className="min-h-dvh bg-mf-canvas" aria-busy="true" />;
  if (queuedJob) {
    const needsReview = queuedJob.status === "needs-review";

    async function handleManualSync() {
      setSyncingQueued(true);
      try {
        await syncPendingInspections({ includeNeedsReview: true });
        const agentId = getAuthSession()?.id;
        if (!agentId) return;
        const jobs = await listQueuedInspections(agentId);
        const remaining =
          jobs.find((job) => job.occurrenceId === occurrenceId) ?? null;
        setQueuedJob(remaining);
        if (!remaining) {
          setSubmittedOutcome(draft.outcome);
          await queryClient.invalidateQueries({ queryKey: ["agent"] });
          await queryClient.invalidateQueries({ queryKey: ["manager"] });
        }
      } finally {
        setSyncingQueued(false);
      }
    }

    async function handleEditQueuedInspection() {
      if (!queuedJob) return;
      await removeQueuedInspection(queuedJob);
      setQueuedJob(null);
      setError(null);
      setStage(1);
    }

    return (
      <main className="min-h-dvh bg-mf-canvas px-[18px] py-8 text-mf-ink">
        <div
          role="status"
          className="mx-auto max-w-[354px] rounded-[16px] border border-mf-border bg-white p-5"
        >
          <TriangleAlert
            className={needsReview ? "text-mf-danger" : "text-mf-warning"}
            size={28}
            aria-hidden="true"
          />
          <h1 className="mt-3 text-mf-h3 font-bold">
            {needsReview
              ? "Revisão necessária antes do envio"
              : "Aguardando sincronização"}
          </h1>
          <p className="mt-2 text-mf-label leading-relaxed text-mf-muted">
            {needsReview
              ? "A API recusou o envio desta vistoria. Revise os dados preenchidos ou tente sincronizar novamente."
              : "A vistoria está guardada no dispositivo, mas ainda não foi registrada na API. O envio acontece automaticamente quando a internet e a sessão do agente estiverem disponíveis."}
          </p>
          {queuedJob.lastError && (
            <p
              role="alert"
              className="mt-3 rounded-[10px] bg-mf-danger-soft p-2.5 text-mf-caption text-mf-danger"
            >
              {queuedJob.lastError}
            </p>
          )}
          <button
            type="button"
            className={`${primary} mt-4`}
            disabled={syncingQueued}
            onClick={() => void handleManualSync()}
          >
            {syncingQueued
              ? "Sincronizando..."
              : needsReview
                ? "Tentar sincronizar novamente"
                : "Sincronizar agora"}
          </button>
          {needsReview && (
            <button
              type="button"
              className={`${secondary} mt-3`}
              disabled={syncingQueued}
              onClick={() => void handleEditQueuedInspection()}
            >
              Revisar e editar vistoria
            </button>
          )}
          <Link href="/dia-em-campo" className={`${secondary} mt-3`}>
            Voltar ao dia em campo
          </Link>
        </div>
      </main>
    );
  }
  if (submittedOutcome) {
    const isPendingOutcome = isPendingReschedulingOutcome(submittedOutcome);
    const outcomeLabel = getInspectionOutcomeLabel(submittedOutcome);
    const title = isPendingOutcome
      ? "Pendência registrada"
      : submittedOutcome === "focus_eliminated"
        ? "Vistoria concluída"
        : "Vistoria registrada";
    const description = isPendingOutcome
      ? `Motivo "${outcomeLabel}" salvo. A ocorrência foi devolvida à gestão com status Pendente / Reprogramação para novo agendamento.`
      : submittedOutcome === "focus_eliminated"
        ? "Foco eliminado registrado. A ocorrência foi atualizada para Resolvida."
        : "Aplicação de larvicida registrada com sucesso na API.";

    return (
      <main className="min-h-dvh bg-mf-canvas px-[18px] py-8 text-mf-ink">
        <div className="mx-auto max-w-[354px] rounded-[16px] border border-mf-border bg-white p-5">
          {isPendingOutcome ? (
            <TriangleAlert className="text-mf-warning" size={28} aria-hidden="true" />
          ) : (
            <CircleCheck className="text-mf-success" size={28} aria-hidden="true" />
          )}
          <h1 className="mt-3 text-mf-h3 font-bold">{title}</h1>
          <p className="mt-2 text-mf-label leading-[18px] text-mf-muted">{description}</p>
          <Link href="/dia-em-campo/prioridades" className={`${primary} mt-5`}>Voltar às prioridades</Link>
        </div>
      </main>
    );
  }

  const canInspect = occurrenceQuery.data
    ? canStartInspection(occurrenceQuery.data.status)
    : true;
  const occurrenceDetailsPath = getAgentOccurrenceDetailsPath(occurrenceId);
  const selected = INSPECTION_OUTCOMES.find((item) => item.value === draft.outcome);
  const address = occurrenceQuery.data ? getLocationDetails(occurrenceQuery.data) : null;
  const photos = draft.media ?? [];

  if (occurrenceQuery.data && !canInspect) {
    return (
      <main className="min-h-dvh bg-mf-canvas text-mf-ink">
        <div className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col gap-[14px] px-[18px] pb-[22px] pt-[18px] max-[360px]:px-4">
          <Header
            title="Desfecho da vistoria"
            onBack={() => {
              if (navigator.onLine) {
                router.push(occurrenceDetailsPath);
              } else {
                window.location.assign(occurrenceDetailsPath);
              }
            }}
          />
          <div
            role="alert"
            className="rounded-[14px] border border-mf-border bg-white p-5"
          >
            <h2 className="text-[15px] font-bold text-mf-ink">
              Vistoria indisponível
            </h2>
            <p className="mt-1.5 text-mf-label leading-relaxed text-mf-muted">
              O desfecho só pode ser registrado quando a ocorrência estiver
              encaminhada para vistoria.
            </p>
            <Link
              href={occurrenceDetailsPath}
              className={`${secondary} mt-4 no-underline`}
            >
              Voltar aos detalhes
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col gap-[14px] px-[18px] pb-[22px] pt-[18px] max-[360px]:px-4">
        <Header title={stage === 3 ? "Revisar vistoria" : "Desfecho da vistoria"} onBack={back} />

        {stage === 1 && <>
          <p className="text-mf-body text-mf-muted">Como terminou a tentativa de vistoria? Escolha uma opção.</p>
          <h2 className="text-mf-body-sm font-bold text-mf-muted">Verificação realizada</h2>
          {INSPECTION_OUTCOMES.filter((item) => item.group === "completed").map((item) => <OutcomeOption key={item.value} item={item} checked={draft.outcome === item.value} onSelect={() => setDraft({ ...draft, outcome: item.value })} />)}
          <h2 className="text-mf-body-sm font-bold text-mf-muted">Visita não concluída ou requer nova ação</h2>
          {INSPECTION_OUTCOMES.filter((item) => item.group === "pending").map((item) => <OutcomeOption key={item.value} item={item} checked={draft.outcome === item.value} onSelect={() => setDraft({ ...draft, outcome: item.value })} />)}
          <button type="button" disabled={!draft.outcome} className={primary} onClick={() => setStage(2)}>Continuar</button>
          <p className="text-mf-caption text-mf-muted">Apenas &quot;Foco eliminado&quot; encerra a ocorrência como resolvida. Os desfechos de impedimento devolvem a ocorrência à gestão para reprogramação.</p>
        </>}

        {stage === 2 && <>
          {selected && <div className="flex h-[72px] items-center gap-2 rounded-mf-md border border-mf-border bg-white p-3 text-mf-label font-semibold"><CircleCheck size={20} />{selected.label}</div>}
          <label htmlFor="inspection-condition" className="rounded-mf-md border border-mf-border bg-white p-3">
            <span className="mb-2 block text-mf-caption font-semibold text-mf-muted">Condição encontrada *</span>
            <input id="inspection-condition" type="text" maxLength={100} value={draft.condition} onChange={(event) => setDraft({ ...draft, condition: event.target.value })} placeholder="O que foi encontrado no local?" className="w-full bg-transparent text-mf-body-sm outline-none" />
            <span className="mt-1 block text-right text-mf-caption text-mf-muted">{draft.condition.length}/100</span>
          </label>
          <label htmlFor="inspection-actions" className="rounded-mf-md border border-mf-border bg-white p-3">
            <span className="mb-2 block text-mf-caption font-semibold text-mf-muted">Ações realizadas *</span>
            <textarea id="inspection-actions" rows={3} value={draft.actionsTaken} onChange={(event) => setDraft({ ...draft, actionsTaken: event.target.value })} placeholder="Descreva as ações realizadas." className="w-full resize-y bg-transparent text-mf-body-sm outline-none" />
          </label>
          <label htmlFor="inspection-note" className="rounded-mf-md border border-mf-border bg-white p-3">
            <span className="mb-2 block text-mf-caption font-semibold text-mf-muted">Observação</span>
            <textarea id="inspection-note" rows={3} maxLength={1000} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} placeholder="Descreva a situação encontrada durante a vistoria." className="w-full resize-y bg-transparent text-mf-body-sm text-mf-ink outline-none placeholder:text-mf-muted" />
          </label>
          {error && <p role="alert" className="text-mf-caption text-mf-danger">{error}</p>}
          {draftMessage && <p role="status" className="text-mf-caption text-mf-muted">{draftMessage}</p>}
          <button type="button" className={secondary} disabled={remoteLoading || savingDraft} onClick={() => void saveDraft()}>{savingDraft ? "Salvando..." : "Salvar rascunho"}</button>
          <button type="button" disabled={remoteLoading || !draft.condition.trim() || !draft.actionsTaken.trim()} className={primary} onClick={() => setStage(3)}>Continuar</button>
        </>}

        {stage === 3 && <>
          <div className="flex min-h-[88px] flex-col justify-center gap-[3px] rounded-mf-md border border-mf-border bg-white px-3 py-[10px]">
            <p className="text-[15px] font-bold">{address?.street ?? (occurrenceQuery.isPending ? "Carregando localização..." : "Endereço não disponível")}</p>
            <p className="text-mf-caption text-mf-muted">{address?.context ?? "Localização da ocorrência"}</p>
          </div>
          <section className="flex min-h-[290px] flex-col gap-3 rounded-[16px] border border-mf-border bg-white p-4 text-mf-label">
            <p><strong>Condição encontrada</strong> · {draft.condition.trim() || "Não informada"}</p>
            <p><strong>Ações realizadas</strong> · {draft.actionsTaken.trim() || "Não informadas"}</p>
            <p><strong>Resultado</strong> · {draft.outcome ? getInspectionOutcomeLabel(draft.outcome) : "Não selecionado"}</p>
            <p><strong>Observação</strong> · {draft.notes.trim() || "Não preenchida"}</p>
          </section>
          {photos.length > 0 && <div className="flex flex-wrap gap-[10px]" aria-label="Fotos da vistoria">{photos.map((photo) => <div key={photo.id} className="relative flex h-[82px] w-[104px] items-center justify-center overflow-hidden rounded-[10px] border border-mf-border bg-mf-subtle">{/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt="Foto vinculada à vistoria" className="h-full w-full object-cover" /></div>)}</div>}
          {error && <p role="alert" className="rounded-mf-md bg-mf-danger-soft p-3 text-mf-label text-mf-danger">{error}</p>}
          <button type="button" disabled={!draft.outcome || submitting || remoteLoading || !draft.condition.trim() || !draft.actionsTaken.trim()} className={primary} onClick={() => void conclude()}>{submitting ? "Enviando..." : "Concluir vistoria"}</button>
          {remoteLoading && <p className="text-mf-caption text-mf-muted">Consultando rascunho da API...</p>}
          <button type="button" className={secondary} onClick={() => { setError(null); setStage(1); }}>Voltar e editar</button>
        </>}
      </div>
    </main>
  );
}

type OutcomeItem = (typeof INSPECTION_OUTCOMES)[number];
function OutcomeOption({ item, checked, onSelect }: { item: OutcomeItem; checked: boolean; onSelect: () => void }) {
  return <button type="button" aria-pressed={checked} onClick={onSelect} className={`flex h-[72px] w-full items-center gap-2 rounded-mf-md border bg-mf-surface p-3 text-left text-mf-label font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mf-primary ${checked ? "border-mf-primary bg-mf-primary-soft" : "border-mf-border"}`}>
    {item.icon === "check" ? <CircleCheck size={20} aria-hidden /> : <TriangleAlert size={20} aria-hidden />}
    {item.label}
    <span className="ml-auto flex h-4 w-4 items-center justify-center rounded-full border border-mf-primary" aria-hidden="true">{checked && <span className="h-2 w-2 rounded-full bg-mf-primary" />}</span>
  </button>;
}
