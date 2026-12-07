import type { Metadata } from "next";

import { CitizenProfile } from "@/components/citizen/profile/CitizenProfile";

export const metadata: Metadata = {
  title: "Perfil | Mapeia Focos",
  description: "Gerencie seus dados de perfil e conta no Mapeia Focos.",
};

export default function CitizenProfilePage() {
  return <CitizenProfile />;
}
