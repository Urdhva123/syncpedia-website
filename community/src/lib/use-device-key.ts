import { useEffect, useState } from "react";
import { getOrCreateDeviceKey, readDeviceKey } from "@/lib/session";
import { useHydrated } from "@/lib/use-hydrated";

/** Hydration-safe device key — creates one after mount if missing. */
export function useDeviceKey(): { deviceKey: string; hydrated: boolean } {
  const hydrated = useHydrated();
  const [deviceKey, setDeviceKey] = useState("");
  useEffect(() => {
    if (!hydrated) return;
    try {
      setDeviceKey(getOrCreateDeviceKey() || readDeviceKey() || "");
    } catch {
      setDeviceKey("");
    }
  }, [hydrated]);
  return { deviceKey, hydrated };
}
