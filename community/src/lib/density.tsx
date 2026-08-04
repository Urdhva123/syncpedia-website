import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Density = "airy" | "compact";

type Ctx = {
  density: Density;
  setDensity: (d: Density) => void;
  toggle: () => void;
};

const DensityContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "syncpedia:density";

function readStored(): Density | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "airy" || stored === "compact") return stored;
  } catch {
    /* ignore */
  }
  return null;
}

function writeStored(d: Density) {
  try {
    localStorage.setItem(STORAGE_KEY, d);
  } catch {
    /* ignore */
  }
}

function syncHtml(d: Density) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.density = d;
}

export function DensityProvider({ children }: { children: ReactNode }) {
  const [density, setDensityState] = useState<Density>("airy");

  useEffect(() => {
    const stored = readStored();
    if (stored) {
      setDensityState(stored);
      syncHtml(stored);
    } else {
      syncHtml("airy");
    }
  }, []);

  const setDensity = useCallback((d: Density) => {
    setDensityState(d);
    writeStored(d);
    syncHtml(d);
  }, []);

  const toggle = useCallback(() => {
    setDensityState((prev) => {
      const next: Density = prev === "airy" ? "compact" : "airy";
      writeStored(next);
      syncHtml(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ density, setDensity, toggle }),
    [density, setDensity, toggle],
  );

  return <DensityContext.Provider value={value}>{children}</DensityContext.Provider>;
}

export function useDensity(): Ctx {
  const ctx = useContext(DensityContext);
  if (!ctx) {
    return { density: "airy", setDensity: () => {}, toggle: () => {} };
  }
  return ctx;
}

/** Pick a value based on the current density. */
export function dx<T>(density: Density, airy: T, compact: T): T {
  return density === "compact" ? compact : airy;
}
