import type { Metadata } from "next";

import { CitizenOccurrencesList } from "@/components/citizen/occurrences/CitizenOccurrencesList";

export const metadata: Metadata = {
  title: "Minhas ocorrências | Mapeia Focos",
  description:
    "Acompanhe o andamento das ocorrências registradas com a sua conta no Mapeia Focos.",
};

export default function CitizenOccurrencesPage() {
  return <CitizenOccurrencesList />;
}
