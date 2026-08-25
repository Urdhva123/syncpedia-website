import { headers } from "next/headers";
import { CyberCohort } from "@/components/cybersync/CyberCohort";
import { cyberBaseFromHeaders } from "@/lib/cybersync/paths";

export const metadata = {
  title: "Cohort",
  description: "CyberSync cohort registration — free 1:1 demo, monthly professional cybersecurity cohort by Syncpedia.",
};

export default async function CohortPage() {
  const h = await headers();
  const base = cyberBaseFromHeaders(h);
  return <CyberCohort base={base} />;
}
