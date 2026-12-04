import { PRO_SECTIONS } from "@/lib/demo/routes";
import { SectionView } from "./section-view";

export const dynamicParams = false;
export const generateStaticParams = () => PRO_SECTIONS.map((section) => ({ section }));

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <SectionView section={section} />;
}
