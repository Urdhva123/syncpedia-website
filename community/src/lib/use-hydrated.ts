import { useEffect, useState } from "react";

/**
 * False during SSR and the first client paint; true after mount.
 * Use useState+useEffect (not useSyncExternalStore with mismatched
 * server/client snapshots) — the latter triggers React #418.
 */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  return hydrated;
}
