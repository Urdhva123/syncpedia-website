import { headers } from "next/headers";
import { CyberHome } from "@/components/cybersync/CyberHome";
import { cyberBaseFromHeaders } from "@/lib/cybersync/paths";

export default async function CyberHomePage() {
  const h = await headers();
  const base = cyberBaseFromHeaders(h);
  return <CyberHome base={base} />;
}
