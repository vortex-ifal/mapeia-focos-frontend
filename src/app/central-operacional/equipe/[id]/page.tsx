import { TeamMemberDetails } from "@/components/manager/team/TeamMemberDetails";
export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  return <TeamMemberDetails id={id}/>;
}
