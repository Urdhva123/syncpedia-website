import { headers } from "next/headers";
import { CyberCurriculum } from "@/components/cybersync/CyberCurriculum";
import { cyberBaseFromHeaders } from "@/lib/cybersync/paths";

export const metadata = {
  title: "Curriculum",
  description:
    "Full Foundation Level Cybersecurity Program and CEHP curriculum on CyberSync — same content as Syncpedia special programs.",
};

export default async function CurriculumPage() {
  const h = await headers();
  const base = cyberBaseFromHeaders(h);
  return <CyberCurriculum base={base} />;
}
