import { useSyncExternalStore } from "react";

/** False during SSR + hydration; true after mount. Avoids SSR/localStorage mismatches (#418). */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
