export type TeamRole = "agent" | "manager";
export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  isActive: boolean;
  activeTasksCount: number;
  territory?: string | null;
};
export type TeamAssignment = {
  occurrenceId: string;
  protocol: string;
  address: string;
  priority: "low"|"medium"|"high"|null;
  statusKey: string;
  statusName: string;
  assignedAt: string;
  notes: string|null;
};
export type TeamMemberDetail = Omit<TeamMember, "activeTasksCount"> & {
  createdAt: string;
  updatedAt: string;
  assignments: TeamAssignment[];
};
export type TeamListResponse = {data:TeamMember[];page:number;pageSize:number;total:number;totalPages:number};
export type TeamCreatePayload = {name:string;email:string;role:TeamRole;cpf:string;password:string};
export type TeamUpdatePayload = Partial<Pick<TeamMember,"name"|"email"|"role">>;
