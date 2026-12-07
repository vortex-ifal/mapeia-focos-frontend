import { z } from "zod";

export const updateCitizenProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "O nome de exibição deve ter pelo menos 2 caracteres.")
    .max(255, "O nome de exibição deve ter no máximo 255 caracteres."),
});

export type UpdateCitizenProfileFormData = z.infer<
  typeof updateCitizenProfileSchema
>;

export const updateCitizenPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Informe sua senha atual."),
    newPassword: z
      .string()
      .min(8, "A nova senha deve ter pelo menos 8 caracteres.")
      .max(72, "A nova senha deve conter no máximo 72 caracteres."),
    confirmNewPassword: z.string().min(1, "Confirme a nova senha."),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmNewPassword"],
  });

export type UpdateCitizenPasswordFormData = z.infer<
  typeof updateCitizenPasswordSchema
>;
