"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ChevronDown,
  CircleCheck,
  ImageIcon,
  Layers3,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "react-toastify";

import {
  getOccurrenceDraftSnapshot,
  getPendingFiles,
  saveOccurrenceDraft,
  setPendingFiles,
  subscribeToOccurrenceDraft,
} from "@/controllers/citizen/occurrence.controller";
import {
  occurrenceSchema,
  type OccurrenceSchema,
} from "@/schemas/occurrence.schema";
import type { OccurrenceFormData } from "@/types/occurrence";
import { compressImage } from "@/utils/image-compression";
import type { CompressionProgress } from "@/utils/image-compression";

const MAX_MEDIA_COUNT = 3;

function parseDraft(snapshot: string | null): OccurrenceFormData | null {
  if (!snapshot) {
    return null;
  }

  try {
    return JSON.parse(snapshot) as OccurrenceFormData;
  } catch {
    return null;
  }
}

function TerritoryMap({ selected }: { selected: boolean }) {
  return (
    <div className="relative h-[250px] w-full overflow-hidden rounded-[18px] border border-mf-border bg-mf-subtle">
      {/* Ruas horizontais */}
      <div className="absolute left-[-5%] top-[14%] h-[11px] w-[110%] rotate-[3deg] bg-white" />
      <div className="absolute left-[-5%] top-[31%] h-[9px] w-[110%] -rotate-[1deg] bg-white" />
      <div className="absolute left-[-5%] top-[49%] h-[11px] w-[110%] rotate-[2deg] bg-white" />
      <div className="absolute left-[-5%] top-[67%] h-[9px] w-[110%] -rotate-[2deg] bg-white" />
      <div className="absolute left-[-5%] top-[85%] h-[11px] w-[110%] rotate-[1deg] bg-white" />

      {/* Ruas verticais */}
      <div className="absolute left-[14%] top-[-15%] h-[135%] w-[10px] -rotate-[3deg] bg-white" />
      <div className="absolute left-[38%] top-[-15%] h-[135%] w-[10px] rotate-[2deg] bg-white" />
      <div className="absolute left-[64%] top-[-15%] h-[135%] w-[10px] -rotate-[4deg] bg-white" />
      <div className="absolute left-[86%] top-[-15%] h-[135%] w-[10px] rotate-[2deg] bg-white" />

      {selected ? (
        <div className="absolute left-[66%] top-[36%] flex h-[52px] w-[52px] items-center justify-center rounded-full border border-mf-primary/40 bg-mf-canvas/70">
          <span className="h-[14px] w-[14px] rounded-full border-[3px] border-white bg-mf-primary shadow-sm" />
        </div>
      ) : (
        <span className="absolute left-[68%] top-[38%] h-[14px] w-[14px] rounded-full border-[3px] border-white bg-mf-info shadow-sm" />
      )}

      <div className="absolute bottom-3 left-3 right-3 flex h-[44px] items-center justify-between rounded-[12px] border border-mf-border bg-white px-3 text-mf-caption">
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

function NewOccurrenceForm({ draft }: { draft: OccurrenceFormData | null }) {
  const router = useRouter();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mediaFiles, setMediaFiles] = useState<File[]>(() => getPendingFiles());

  const [mediaNames, setMediaNames] = useState<string[]>(() =>
    getPendingFiles().map((file) => file.name),
  );

  const [compressionProgress, setCompressionProgress] =
    useState<CompressionProgress | null>(null);

  const isCompressing =
    compressionProgress?.status === "loading" ||
    compressionProgress?.status === "compressing";

  const isLimitReached = mediaFiles.length >= MAX_MEDIA_COUNT;

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useForm<OccurrenceSchema>({
    resolver: zodResolver(occurrenceSchema),

    defaultValues: {
      address: draft?.address ?? "",
      situationType: draft?.situationType ?? "",
      description: draft?.description ?? "",
      evidenceNames: getPendingFiles().map((file) => file.name),
      latitude: draft?.latitude,
      longitude: draft?.longitude,
    },
  });

  useEffect(() => {
    if (
      draft?.evidenceNames &&
      draft.evidenceNames.length > 0 &&
      getPendingFiles().length === 0
    ) {
      toast.info(
        "A página foi recarregada. Selecione as mídias novamente se desejar anexá-las.",
      );
    }
  }, [draft]);

  const address =
    useWatch({
      control,
      name: "address",
    })?.trim() ?? "";

  const hasLocation = address.length > 0;

  const previewUrls = useMemo(() => {
    return mediaFiles.map((file) => URL.createObjectURL(file));
  }, [mediaFiles]);

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const [isDragging, setIsDragging] = useState(false);

  const processFiles = useCallback(
    async (incomingFiles: FileList | File[]) => {
      if (!incomingFiles || incomingFiles.length === 0) {
        return;
      }

      const filesToProcess = Array.from(incomingFiles);

      const availableSlots = MAX_MEDIA_COUNT - mediaFiles.length;

      if (availableSlots <= 0) {
        toast.warning(`Limite de ${MAX_MEDIA_COUNT} mídias atingido.`);

        return;
      }

      if (filesToProcess.length > availableSlots) {
        toast.warning(
          `Limite de ${MAX_MEDIA_COUNT} mídias. Apenas ${availableSlots} vaga(s) restante(s).`,
        );

        filesToProcess.splice(availableSlots);
      }

      if (filesToProcess.length === 0) {
        return;
      }

      const newFiles: File[] = [];
      const newNames: string[] = [];

      for (const file of filesToProcess) {
        try {
          const compressed = await compressImage(file, (progress) =>
            setCompressionProgress(progress),
          );

          newFiles.push(compressed);
          newNames.push(compressed.name);
        } catch {
          toast.error(`Erro ao comprimir: ${file.name}`);
        }
      }

      setCompressionProgress(null);

      if (newFiles.length > 0) {
        const updatedFiles = [...mediaFiles, ...newFiles];

        const updatedNames = [...mediaNames, ...newNames];

        setMediaFiles(updatedFiles);
        setMediaNames(updatedNames);

        setValue("evidenceNames", updatedNames);

        setPendingFiles(updatedFiles);

        toast.success(
          newFiles.length === 1
            ? "Mídia adicionada com sucesso!"
            : `${newFiles.length} mídias adicionadas com sucesso!`,
        );
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [mediaFiles, mediaNames, setValue],
  );

  const handleEvidence = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (event.target.files) {
        void processFiles(event.target.files);
      }
    },
    [processFiles],
  );

  const handleDragOver = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      if (!isLimitReached && !isCompressing) {
        setIsDragging(true);
      }
    },
    [isLimitReached, isCompressing],
  );

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();

    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      setIsDragging(false);

      if (isLimitReached || isCompressing) {
        return;
      }

      if (event.dataTransfer?.files) {
        void processFiles(event.dataTransfer.files);
      }
    },
    [isLimitReached, isCompressing, processFiles],
  );

  function handleRemoveMedia(index: number) {
    const updatedFiles = mediaFiles.filter(
      (_, itemIndex) => itemIndex !== index,
    );

    const updatedNames = mediaNames.filter(
      (_, itemIndex) => itemIndex !== index,
    );

    setMediaFiles(updatedFiles);
    setMediaNames(updatedNames);

    setValue("evidenceNames", updatedNames);

    setPendingFiles(updatedFiles);
  }

  function handleSelectLocation() {
    const currentValues = getValues();

    setPendingFiles(mediaFiles);

    saveOccurrenceDraft({
      ...draft,
      ...currentValues,

      evidenceNames: mediaNames.length > 0 ? mediaNames : undefined,

      latitude: draft?.latitude,

      longitude: draft?.longitude,

      locationSource: draft?.locationSource,

      locationContext: draft?.locationContext,
    });

    router.push("/nova-ocorrencia/localizacao");
  }

  function handlePrimaryAction() {
    if (!hasLocation) {
      handleSelectLocation();
    }
  }

  function onSubmit(data: OccurrenceSchema) {
    setPendingFiles(mediaFiles);

    saveOccurrenceDraft({
      ...draft,
      ...data,

      evidenceNames: mediaNames.length > 0 ? mediaNames : undefined,
    });

    router.push("/nova-ocorrencia/revisar");
  }

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div className="mx-auto w-full px-[18px] pb-[22px] pt-[18px] md:max-w-[760px] md:px-8">
        <header className="flex h-[52px] items-center">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Voltar"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-mf-border bg-white"
          >
            <ArrowLeft size={20} />
          </button>

          <h1 className="ml-[10px] text-[18px] font-bold">Nova ocorrência</h1>
        </header>

        <form onSubmit={handleSubmit(onSubmit)}>
          <section className="mt-[14px]">
            <h2 className="text-mf-h3 font-bold">Localização</h2>

            <button
              type="button"
              onClick={handleSelectLocation}
              aria-label={
                hasLocation ? "Alterar localização" : "Selecionar localização"
              }
              className="mt-[14px] block w-full text-left"
            >
              <TerritoryMap selected={hasLocation} />
            </button>

            {!hasLocation ? (
              <button
                type="button"
                onClick={handleSelectLocation}
                className="mt-[14px] block h-[72px] w-full rounded-[12px] border border-mf-border bg-white px-[13px] py-[11px] text-left"
              >
                <span className="block text-mf-caption font-semibold text-mf-muted">
                  Endereço ou referência
                </span>

                <span className="mt-[6px] block text-mf-body-sm text-mf-placeholder">
                  Informe onde você observou a ocorrência.
                </span>
              </button>
            ) : (
              <div className="mt-[14px] min-h-[88px] rounded-[12px] border border-mf-border bg-white px-[13px] py-[11px]">
                <p className="text-mf-body-sm font-bold">{address}</p>

                <p className="mt-1 text-mf-caption text-mf-muted">
                  {draft?.locationContext ?? "Localização definida"}
                </p>

                <button
                  type="button"
                  onClick={handleSelectLocation}
                  className="mt-2 text-mf-caption font-semibold text-mf-primary"
                >
                  Alterar localização
                </button>
              </div>
            )}

            {errors.address && (
              <p className="mt-1 text-mf-caption text-red-600">
                {errors.address.message}
              </p>
            )}
          </section>

          <section className="mt-[14px]">
            <h2 className="text-mf-h3 font-bold">Evidências</h2>

            <label
              onDragOver={handleDragOver}
              onDragEnter={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`mt-[14px] flex h-[128px] flex-col items-center justify-center rounded-[12px] border transition-colors ${
                isDragging
                  ? "border-mf-primary bg-mf-subtle"
                  : "border-mf-border bg-white"
              } ${
                isLimitReached || isCompressing
                  ? "cursor-not-allowed opacity-60"
                  : "cursor-pointer"
              }`}
            >
              {isCompressing ? (
                <>
                  <Loader2 size={20} className="animate-spin text-mf-primary" />

                  <span className="mt-[6px] text-mf-body-sm font-semibold text-mf-primary">
                    Comprimindo imagem...
                  </span>

                  <span className="mt-[6px] text-mf-caption text-mf-muted">
                    {compressionProgress?.fileName}
                  </span>
                </>
              ) : isLimitReached ? (
                <>
                  <CircleCheck size={20} className="text-mf-success" />

                  <span className="mt-[6px] text-mf-body-sm font-semibold text-mf-success">
                    Limite de {MAX_MEDIA_COUNT} mídias atingido
                  </span>

                  <span className="mt-[6px] text-mf-caption text-mf-muted">
                    Remova uma foto se desejar trocar
                  </span>
                </>
              ) : mediaFiles.length > 0 ? (
                <>
                  <Upload size={20} />

                  <span className="mt-[6px] text-mf-body-sm font-semibold">
                    Adicionar mais fotos ou vídeos
                  </span>

                  <span className="mt-[6px] text-mf-caption text-mf-muted">
                    Toque para adicionar mais (
                    {MAX_MEDIA_COUNT - mediaFiles.length} restante
                    {MAX_MEDIA_COUNT - mediaFiles.length !== 1 ? "s" : ""})
                  </span>
                </>
              ) : (
                <>
                  <Upload size={20} />

                  <span className="mt-[6px] text-mf-body-sm font-semibold">
                    Adicionar foto ou vídeo
                  </span>

                  <span className="mt-[6px] text-mf-caption text-mf-muted">
                    Imagem ou vídeo
                  </span>
                </>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                disabled={isLimitReached || isCompressing}
                onChange={handleEvidence}
                className="hidden"
              />
            </label>

            {mediaNames.length > 0 && (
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

                    <div className="flex flex-1 flex-col pt-1">
                      <p className="text-mf-body-sm text-mf-muted">{name}</p>

                      <p className="mt-1 text-mf-caption leading-[17px] text-mf-muted">
                        Imagem selecionada · {index + 1} de {mediaNames.length}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveMedia(index)}
                      aria-label={`Remover ${name}`}
                      className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-mf-muted transition hover:bg-mf-subtle hover:text-mf-primary"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="mt-[14px]">
            <h2 className="text-mf-h3 font-bold">Situação observada</h2>

            <label className="relative mt-[14px] block h-[72px] rounded-[12px] border border-mf-border bg-white px-[13px] py-[11px]">
              <span className="block text-mf-caption font-semibold text-mf-muted">
                Tipo
              </span>

              <select
                {...register("situationType")}
                defaultValue=""
                className="mt-[6px] w-full appearance-none bg-transparent pr-7 text-mf-body-sm outline-none"
              >
                <option value="" disabled>
                  Escolha uma opção
                </option>

                <option value="standingWaterContainers">
                  Recipientes com água parada
                </option>

                <option value="accumulatedWaterTerrain">
                  Água acumulada em terreno
                </option>

                <option value="uncoveredReservoir">
                  Reservatório destampado
                </option>
              </select>

              <ChevronDown
                size={18}
                className="pointer-events-none absolute bottom-[15px] right-[13px]"
              />
            </label>

            {errors.situationType && (
              <p className="mt-1 text-mf-caption text-red-600">
                {errors.situationType.message}
              </p>
            )}

            <label className="mt-[14px] block h-[116px] rounded-[12px] border border-mf-border bg-white px-[13px] py-[11px]">
              <span className="block text-mf-caption font-semibold text-mf-muted">
                Descrição
              </span>

              <textarea
                {...register("description")}
                placeholder="Descreva apenas o que você observou"
                className="mt-[6px] h-[68px] w-full resize-none bg-transparent text-mf-body-sm outline-none placeholder:text-mf-placeholder"
              />
            </label>

            {errors.description && (
              <p className="mt-1 text-mf-caption text-red-600">
                {errors.description.message}
              </p>
            )}
          </section>

          <button
            type={hasLocation ? "submit" : "button"}
            onClick={handlePrimaryAction}
            disabled={isCompressing}
            className="mt-[14px] h-[52px] w-full rounded-[12px] bg-mf-primary text-mf-body-sm font-bold text-white transition hover:bg-mf-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {hasLocation ? "Revisar ocorrência" : "Selecionar localização"}
          </button>
        </form>
      </div>
    </main>
  );
}

export function NewOccurrence() {
  const draftSnapshot = useSyncExternalStore(
    subscribeToOccurrenceDraft,
    getOccurrenceDraftSnapshot,
    () => null,
  );

  const draft = useMemo(() => parseDraft(draftSnapshot), [draftSnapshot]);

  return (
    <NewOccurrenceForm key={draftSnapshot ?? "new-occurrence"} draft={draft} />
  );
}
