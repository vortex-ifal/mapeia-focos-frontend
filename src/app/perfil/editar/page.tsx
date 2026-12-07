import type { Metadata } from "next";

import { EditCitizenProfile } from "@/components/citizen/profile/EditCitizenProfile";

export const metadata: Metadata = {
  title: "Editar perfil | Mapeia Focos",
  description: "Atualize seu nome de exibição no Mapeia Focos.",
};

export default function EditCitizenProfilePage() {
  return <EditCitizenProfile />;
}
