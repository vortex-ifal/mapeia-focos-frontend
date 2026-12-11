"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

import { AuthField } from "@/components/auth/AuthField";
import { CitizenBottomNav } from "@/components/citizen/navigation/CitizenBottomNav";
import { CitizenPageHeader } from "@/components/citizen/navigation/CitizenPageHeader";
import { CitizenSessionGuard } from "@/components/citizen/navigation/CitizenSessionGuard";
import { Button } from "@/components/ui/Button";
import { CITIZEN_PROFILE_ROUTE } from "@/controllers/auth.controller";
import { changeCitizenPassword } from "@/controllers/citizen/profile.controller";
import {
  updateCitizenPasswordSchema,
  type UpdateCitizenPasswordFormData,
} from "@/schemas/citizen-profile.schema";

function ChangeCitizenPasswordContent() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdateCitizenPasswordFormData>({
    resolver: zodResolver(updateCitizenPasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  async function onSubmit(data: UpdateCitizenPasswordFormData) {
    setSubmitError(null);

    try {
      await changeCitizenPassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });

      toast.success("Senha atualizada com sucesso.");
      router.push(CITIZEN_PROFILE_ROUTE);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar a senha.";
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
          title="Alterar senha"
          backHref={CITIZEN_PROFILE_ROUTE}
          backAriaLabel="Voltar para o perfil"
        />

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-[4px] flex flex-col gap-[14px]"
          noValidate
        >
          <AuthField
            id="citizen-current-password"
            label="Senha atual"
            type="password"
            placeholder="Digite sua senha atual"
            autoComplete="current-password"
            className="rounded-[14px]"
            error={errors.currentPassword?.message}
            {...register("currentPassword")}
          />

          <AuthField
            id="citizen-new-password"
            label="Nova senha"
            type="password"
            placeholder="Digite a nova senha"
            autoComplete="new-password"
            className="rounded-[14px]"
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />

          <AuthField
            id="citizen-confirm-password"
            label="Confirmar nova senha"
            type="password"
            placeholder="Digite novamente a nova senha"
            autoComplete="new-password"
            className="rounded-[14px]"
            error={errors.confirmNewPassword?.message}
            {...register("confirmNewPassword")}
          />

          <p className="text-mf-caption leading-[16px] text-mf-muted">
            A nova senha deve ter pelo menos 8 caracteres.
          </p>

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
              Atualizar senha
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
      </div>

      <CitizenBottomNav activeTab="profile" />
    </main>
  );
}

export function ChangeCitizenPassword() {
  return (
    <CitizenSessionGuard>
      <ChangeCitizenPasswordContent />
    </CitizenSessionGuard>
  );
}
