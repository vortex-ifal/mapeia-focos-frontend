"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

import { CitizenBottomNav } from "@/components/citizen/navigation/CitizenBottomNav";
import { CitizenPageHeader } from "@/components/citizen/navigation/CitizenPageHeader";
import { CitizenSessionGuard } from "@/components/citizen/navigation/CitizenSessionGuard";
import { Button } from "@/components/ui/Button";
import {
  CITIZEN_PROFILE_ROUTE,
  clearAuthSession,
  LOGIN_ROUTE,
} from "@/controllers/auth.controller";
import {
  CITIZEN_PROFILE_QUERY_KEY,
  fetchCitizenProfile,
  saveCitizenProfileName,
} from "@/controllers/citizen/profile.controller";
import {
  updateCitizenProfileSchema,
  type UpdateCitizenProfileFormData,
} from "@/schemas/citizen-profile.schema";
import { CitizenApiError } from "@/services/api/citizen.service";

function EditCitizenProfileContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: CITIZEN_PROFILE_QUERY_KEY,
    queryFn: fetchCitizenProfile,
  });

  useEffect(() => {
    if (error instanceof CitizenApiError && error.status === 401) {
      clearAuthSession();
      router.replace(LOGIN_ROUTE);
    }
  }, [error, router]);

  const profileName = profile?.name;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<UpdateCitizenProfileFormData>({
    resolver: zodResolver(updateCitizenProfileSchema),
    defaultValues: {
      name: profileName ?? "",
    },
  });

  useEffect(() => {
    if (profileName !== undefined && !isDirty) {
      reset({ name: profileName });
    }
  }, [profileName, isDirty, reset]);

  const loadErrorMessage =
    error instanceof Error
      ? error.message
      : "Não foi possível carregar os dados do seu perfil.";

  async function onSubmit(data: UpdateCitizenProfileFormData) {
    setSubmitError(null);

    try {
      await saveCitizenProfileName({ name: data.name });
      await queryClient.invalidateQueries({
        queryKey: CITIZEN_PROFILE_QUERY_KEY,
      });
      toast.success("Nome de exibição atualizado com sucesso.");
      router.push(CITIZEN_PROFILE_ROUTE);
    } catch (err) {
      if (err instanceof CitizenApiError && err.status === 401) {
        clearAuthSession();
        router.replace(LOGIN_ROUTE);
        return;
      }

      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar o nome de exibição.";
      setSubmitError(message);
      toast.error(message);
    }
  }

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div
        className="
          mx-auto
          flex
          min-h-dvh
          w-full
          flex-col
          gap-[14px]
          px-[18px]
          pb-[104px]
          pt-[18px]
          md:max-w-[760px]
          md:px-8
          max-[360px]:px-4
        "
      >
        <CitizenPageHeader
          title="Editar perfil"
          backHref={CITIZEN_PROFILE_ROUTE}
          backAriaLabel="Voltar para o perfil"
        />

        {isLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-mf-muted">
            <Loader2 size={28} className="animate-spin text-mf-primary" />
            <p className="text-mf-body-sm font-medium">Carregando dados...</p>
          </div>
        ) : isError || !profile ? (
          <section className="mt-2 flex flex-col gap-[14px]">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-[14px] border border-[#F2C2B8] bg-[#FDF0ED] p-[16px] text-mf-primary"
            >
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="text-mf-body-sm font-semibold">{loadErrorMessage}</p>
                <p className="mt-1 text-mf-label text-[#A83820]">
                  Tente carregar novamente ou volte para a tela de perfil.
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => void refetch()}
              className="min-h-[52px] w-full rounded-[14px]"
            >
              Tentar novamente
            </Button>

            <Button
              href={CITIZEN_PROFILE_ROUTE}
              variant="secondary"
              className="min-h-[52px] w-full rounded-[14px]"
            >
              Voltar para o perfil
            </Button>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mt-[4px] flex flex-col gap-[14px]"
            noValidate
          >
            <div>
              <div
                className={clsx(
                  `
                    flex
                    min-h-[72px]
                    flex-col
                    justify-center
                    rounded-[14px]
                    border
                    bg-white
                    px-[14px]
                    py-[12px]
                    transition
                    focus-within:border-mf-primary
                    focus-within:ring-1
                    focus-within:ring-mf-primary/15
                  `,
                  errors.name ? "border-mf-danger" : "border-mf-border",
                )}
              >
                <label
                  htmlFor="citizen-edit-name"
                  className="mb-1 text-mf-caption font-medium leading-4 text-mf-muted"
                >
                  Nome de exibição
                </label>

                <input
                  id="citizen-edit-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Digite seu nome de exibição"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? "citizen-edit-name-error" : undefined
                  }
                  className="
                    min-h-[22px]
                    w-full
                    border-0
                    bg-transparent
                    p-0
                    text-mf-body-sm
                    leading-[20px]
                    text-mf-ink
                    outline-none
                    placeholder:text-mf-muted
                  "
                  {...register("name")}
                />
              </div>

              {errors.name ? (
                <p
                  id="citizen-edit-name-error"
                  role="alert"
                  className="mt-1 text-mf-caption leading-4 text-mf-danger"
                >
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="flex min-h-[72px] flex-col justify-center rounded-[14px] border border-mf-border bg-[#FDFCF9] px-[14px] py-[12px]">
              <label
                htmlFor="citizen-edit-email"
                className="mb-1 text-mf-caption font-medium leading-4 text-mf-muted"
              >
                E-mail
              </label>

              <input
                id="citizen-edit-email"
                type="email"
                value={profile?.email ?? ""}
                readOnly
                disabled
                aria-readonly="true"
                className="
                  min-h-[22px]
                  w-full
                  cursor-not-allowed
                  border-0
                  bg-transparent
                  p-0
                  text-mf-body-sm
                  leading-[20px]
                  text-mf-muted
                  outline-none
                "
              />
            </div>

            {submitError ? (
              <p
                role="alert"
                className="rounded-[10px] bg-mf-danger-soft px-3 py-2 text-mf-caption leading-4 text-mf-danger"
              >
                {submitError}
              </p>
            ) : null}

            <div className="mt-[2px] flex flex-col gap-[12px]">
              <Button
                type="submit"
                loading={isSubmitting}
                className="min-h-[52px] w-full rounded-[14px]"
              >
                Salvar alterações
              </Button>

              <Button
                href={CITIZEN_PROFILE_ROUTE}
                variant="secondary"
                disabled={isSubmitting}
                className="min-h-[52px] w-full rounded-[14px]"
              >
                Cancelar
              </Button>
            </div>
          </form>
        )}
      </div>

      <CitizenBottomNav activeTab="profile" />
    </main>
  );
}

export function EditCitizenProfile() {
  return (
    <CitizenSessionGuard>
      <EditCitizenProfileContent />
    </CitizenSessionGuard>
  );
}
