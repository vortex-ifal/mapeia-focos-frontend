import { updateAuthSessionName } from "@/controllers/auth.controller";
import {
  getCitizenProfile,
  updateCitizenPassword,
  updateCitizenProfile,
} from "@/services/api/citizen.service";
import type {
  CitizenProfile,
  UpdateCitizenPasswordPayload,
  UpdateCitizenProfilePayload,
} from "@/types/citizen";

export const CITIZEN_PROFILE_QUERY_KEY = ["citizen-profile"] as const;

export async function fetchCitizenProfile(): Promise<CitizenProfile> {
  return getCitizenProfile();
}

export async function saveCitizenProfileName(
  payload: UpdateCitizenProfilePayload,
): Promise<void> {
  const trimmedName = payload.name.trim();
  await updateCitizenProfile({ name: trimmedName });
  updateAuthSessionName(trimmedName);
}

export async function changeCitizenPassword(
  payload: UpdateCitizenPasswordPayload,
): Promise<void> {
  await updateCitizenPassword(payload);
}
