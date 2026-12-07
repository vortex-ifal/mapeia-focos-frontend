import type { Metadata } from "next";

import { ChangeCitizenPassword } from "@/components/citizen/profile/ChangeCitizenPassword";

export const metadata: Metadata = {
  title: "Alterar senha | Mapeia Focos",
  description: "Atualize a senha de acesso da sua conta no Mapeia Focos.",
};

export default function ChangeCitizenPasswordPage() {
  return <ChangeCitizenPassword />;
}
