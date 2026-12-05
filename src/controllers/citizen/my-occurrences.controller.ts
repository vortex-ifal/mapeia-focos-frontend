import {
  getAllCitizenOccurrences,
} from "@/services/api/citizen.service";
import { getOccurrenceDetails } from "@/services/api/occurrence-details.service";
import type { OccurrenceDetail } from "@/types/occurrence-details";
import type { OccurrenceListApiItem } from "@/types/occurrences-list";
import { getOccurrenceRegion } from "@/utils/occurrence.utils";

export const CITIZEN_OCCURRENCES_QUERY_KEY = ["citizen-occurrences"] as const;

export function getCitizenOccurrenceDetailQueryKey(occurrenceId: string) {
  return ["citizen-occurrence-detail", occurrenceId] as const;
}

export async function fetchCitizenOccurrences(): Promise<
  OccurrenceListApiItem[]
> {
  return getAllCitizenOccurrences();
}

export async function fetchCitizenOccurrenceDetail(
  occurrenceId: string,
): Promise<OccurrenceDetail> {
  return getOccurrenceDetails(occurrenceId);
}

const SHORT_MONTHS_PT_BR = [
  "jan.",
  "fev.",
  "mar.",
  "abr.",
  "mai.",
  "jun.",
  "jul.",
  "ago.",
  "set.",
  "out.",
  "nov.",
  "dez.",
] as const;

export function formatCitizenShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "Data indisponível";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = SHORT_MONTHS_PT_BR[date.getMonth()];
  const year = date.getFullYear();

  return `${day} ${month} ${year}`;
}

export function formatCitizenNumericDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "Data indisponível";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

export function formatCitizenOccurrenceLocation(address: string): string {
  const trimmed = address.trim();
  if (!trimmed) {
    return "Localização não informada";
  }

  if (trimmed.includes("·")) {
    return trimmed;
  }

  const parts = trimmed
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const region = getOccurrenceRegion(trimmed);
  const cityCandidate =
    parts.length >= 2 ? parts[parts.length - 1] : undefined;

  const isCleanCity =
    cityCandidate &&
    !/^\d+(-\d+)?$/.test(cityCandidate) &&
    !/^alagoas$/i.test(cityCandidate) &&
    !/^al$/i.test(cityCandidate);

  if (region !== "Região não informada") {
    if (isCleanCity && cityCandidate.toLowerCase() !== region.toLowerCase()) {
      return `${region} · ${cityCandidate}`;
    }

    return region;
  }

  if (parts.length === 2 && isCleanCity && !/^\d+$/.test(parts[1])) {
    return `${parts[0]} · ${parts[1]}`;
  }

  return trimmed;
}
