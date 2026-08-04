"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  LANGUAGE_KEY,
  isLocaleCode,
  localeMeta,
  type LocaleCode,
} from "./locales";
import { translate, type MessageKey } from "./messages";

type I18nContextValue = {
  locale: LocaleCode;
  setLocale: (code: LocaleCode) => void;
  t: (key: MessageKey) => string;
  ready: boolean;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function applyDocumentLang(code: LocaleCode) {
  if (typeof document === "undefined") return;
  const meta = localeMeta(code);
  document.documentElement.lang = meta.bcp47;
  document.documentElement.dir = meta.dir ?? "ltr";
  try {
    document.documentElement.dataset.locale = code;
  } catch {
    /* ignore */
  }
}

function readStoredLocale(): LocaleCode {
  try {
    const v = localStorage.getItem(LANGUAGE_KEY);
    if (v && isLocaleCode(v)) return v;
  } catch {
    /* ignore */
  }
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const next = readStoredLocale();
    setLocaleState(next);
    applyDocumentLang(next);
    setReady(true);
  }, []);

  const setLocale = useCallback((code: LocaleCode) => {
    setLocaleState(code);
    try {
      localStorage.setItem(LANGUAGE_KEY, code);
    } catch {
      /* ignore */
    }
    applyDocumentLang(code);
  }, []);

  const t = useCallback(
    (key: MessageKey) => translate(locale, key),
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t, ready }),
    [locale, setLocale, t, ready],
  );

  return (
    <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: "en",
      setLocale: () => {},
      t: (key) => translate("en", key),
      ready: false,
    };
  }
  return ctx;
}

export function useT() {
  return useI18n().t;
}
