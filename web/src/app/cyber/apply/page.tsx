import { headers } from "next/headers";
import { CyberApply } from "@/components/cybersync/CyberApply";
import { cyberBaseFromHeaders } from "@/lib/cybersync/paths";

export const metadata = { title: "Apply for cohort" };

export default async function CyberApplyPage() {
  const h = await headers();
  const base = cyberBaseFromHeaders(h);
  return <CyberApply base={base} />;
}
