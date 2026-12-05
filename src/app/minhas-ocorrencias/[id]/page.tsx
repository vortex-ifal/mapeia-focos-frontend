import type { Metadata } from "next";

import { CitizenOccurrenceDetail } from "@/components/citizen/occurrences/CitizenOccurrenceDetail";

export const metadata: Metadata = {
  title: "Detalhe da ocorrência | Mapeia Focos",
  description:
    "Consulte a linha do tempo e o status atualizado da sua ocorrência.",
};

type CitizenOccurrenceDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CitizenOccurrenceDetailPage({
  params,
}: CitizenOccurrenceDetailPageProps) {
  const { id } = await params;

  return <CitizenOccurrenceDetail occurrenceId={decodeURIComponent(id)} />;
}
