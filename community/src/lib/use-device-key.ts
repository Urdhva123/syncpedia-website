import { useEffect, useState } from "react";
import { DEVICE_KEY } from "@/lib/session";
import { useHydrated } from "@/lib/use-hydrated";

/** Hydration-safe device key — empty until after mount. */
export function useDeviceKey(): { deviceKey: string; hydrated: boolean } {
  const hydrated = useHydrated();
  const [deviceKey, setDeviceKey] = useState("");
  useEffect(() => {
    if (!hydrated) return;
    try {
      setDeviceKey(localStorage.getItem(DEVICE_KEY) ?? "");
    } catch {
      setDeviceKey("");
    }
  }, [hydrated]);
  return { deviceKey, hydrated };
}
