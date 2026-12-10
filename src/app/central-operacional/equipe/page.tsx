import type { Metadata } from "next";
import { TeamList } from "@/components/manager/team/TeamList";
export const metadata:Metadata={title:"Equipe | Mapeia Focos"};
export default function Page(){return <TeamList/>;}
