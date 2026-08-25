import { useEffect, useState } from "react";
import {
  getOrCreateDeviceKey,
  PROFILE_SYNCED_EVENT,
  readDeviceKey,
  SIGNED_OUT_EVENT,
} from "@/lib/session";
import { useHydrated } from "@/lib/use-hydrated";

/** Hydration-safe device key — creates one after mount if missing. */
export function useDeviceKey(): { deviceKey: string; hydrated: boolean } {
  const hydrated = useHydrated();
  const [deviceKey, setDeviceKey] = useState("");
  useEffect(() => {
    if (!hydrated) return;
    const refresh = () => {
      try {
        setDeviceKey(getOrCreateDeviceKey() || readDeviceKey() || "");
      } catch {
        setDeviceKey("");
      }
    };
    refresh();
    window.addEventListener(PROFILE_SYNCED_EVENT, refresh);
    window.addEventListener(SIGNED_OUT_EVENT, refresh);
    return () => {
      window.removeEventListener(PROFILE_SYNCED_EVENT, refresh);
      window.removeEventListener(SIGNED_OUT_EVENT, refresh);
    };
  }, [hydrated]);
  return { deviceKey, hydrated };
}
