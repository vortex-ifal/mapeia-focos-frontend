import type { Metadata } from "next";
import { TeamMemberForm } from "@/components/manager/team/TeamMemberForm";
export const metadata:Metadata={title:"Criar acesso | Mapeia Focos"};
export default function Page(){return <TeamMemberForm mode="create"/>;}
