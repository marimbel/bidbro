import { ORG_PROJECT_IDS } from "@/lib/demo/routes";
import { ProjectView } from "./project-view";

export const dynamicParams = false;
export const generateStaticParams = () => ORG_PROJECT_IDS.map((id) => ({ id }));

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProjectView id={id} />;
}
