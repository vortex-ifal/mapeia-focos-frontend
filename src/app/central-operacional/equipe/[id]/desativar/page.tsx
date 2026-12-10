import { TeamMemberDeactivate } from "@/components/manager/team/TeamMemberDeactivate";
export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  return <TeamMemberDeactivate id={id}/>;
}
