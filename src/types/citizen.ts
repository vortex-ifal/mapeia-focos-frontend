export type CitizenProfile = {
  id: string;
  name: string;
  email: string;
};

export type UpdateCitizenProfilePayload = {
  name: string;
};

export type UpdateCitizenPasswordPayload = {
  currentPassword: string;
  newPassword: string;
};
