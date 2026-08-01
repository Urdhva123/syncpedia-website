"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { rememberVisitAttribution } from "@/lib/lead-attribution";

/** Remembers first landing page + UTMs for later form attribution. */
export function VisitAttribution() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    rememberVisitAttribution();
  }, [pathname, searchParams]);

  return null;
}
