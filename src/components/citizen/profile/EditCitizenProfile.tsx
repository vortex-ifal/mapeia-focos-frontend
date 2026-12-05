"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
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
  getAuthSession,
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

  const sessionUser = getAuthSession();

  const {
    data: profile,
    isLoading,
    error,
  } = useQuery({
    queryKey: CITIZEN_PROFILE_QUERY_KEY,
    queryFn: fetchCitizenProfile,
    placeholderData: sessionUser
      ? {
          id: sessionUser.id,
          name: sessionUser.name,
          email: sessionUser.email,
        }
      : undefined,
  });

  useEffect(() => {
    if (error instanceof CitizenApiError && error.status === 401) {
      clearAuthSession();
      router.replace(LOGIN_ROUTE);
    }
  }, [error, router]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<UpdateCitizenProfileFormData>({
    resolver: zodResolver(updateCitizenProfileSchema),
    defaultValues: {
      name: profile?.name ?? "",
    },
  });

  useEffect(() => {
    if (profile && !isDirty) {
      reset({ name: profile.name });
    }
  }, [profile, isDirty, reset]);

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
    <main className="min-h-dvh bg-[#FBF8F2] text-[#171717]">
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

        {isLoading && !profile ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-[#716B67]">
            <Loader2 size={28} className="animate-spin text-[#C94F32]" />
            <p className="text-[14px] font-medium">Carregando dados...</p>
          </div>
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
                    focus-within:border-[#C94F32]
                    focus-within:ring-1
                    focus-within:ring-[#C94F32]/15
                  `,
                  errors.name ? "border-[#9D352D]" : "border-[#E9E0D4]",
                )}
              >
                <label
                  htmlFor="citizen-edit-name"
                  className="mb-1 text-[12px] font-medium leading-4 text-[#716B67]"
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
                    text-[14px]
                    leading-[20px]
                    text-[#171717]
                    outline-none
                    placeholder:text-[#716B67]
                  "
                  {...register("name")}
                />
              </div>

              {errors.name ? (
                <p
                  id="citizen-edit-name-error"
                  role="alert"
                  className="mt-1 text-[12px] leading-4 text-[#9D352D]"
                >
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="flex min-h-[72px] flex-col justify-center rounded-[14px] border border-[#E9E0D4] bg-[#FDFCF9] px-[14px] py-[12px]">
              <label
                htmlFor="citizen-edit-email"
                className="mb-1 text-[12px] font-medium leading-4 text-[#716B67]"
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
                  text-[14px]
                  leading-[20px]
                  text-[#716B67]
                  outline-none
                "
              />
            </div>

            {submitError ? (
              <p
                role="alert"
                className="rounded-[10px] bg-[#F8E3E0] px-3 py-2 text-[12px] leading-4 text-[#9D352D]"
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
