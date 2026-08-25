"use client";

import { useEffect } from "react";

/** If someone opens an old #section link, scroll once then strip the hash. */
export function PartnerHashCleaner() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    const id = decodeURIComponent(hash.slice(1));
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }, []);
  return null;
}
