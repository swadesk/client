"use client";

import * as React from "react";
import { guestText, type GuestKey, type GuestLang } from "@/lib/guest-i18n";

const STORAGE_KEY = "namasqr.guestLang";

type GuestLanguageValue = {
  lang: GuestLang;
  setLang: (lang: GuestLang) => void;
  t: (key: GuestKey, vars?: Record<string, string | number>) => string;
};

const GuestLanguageContext = React.createContext<GuestLanguageValue | null>(null);

export function GuestLanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<GuestLang>("en");

  React.useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "hi" || saved === "en") setLangState(saved);
  }, []);

  const setLang = React.useCallback((next: GuestLang) => {
    setLangState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = React.useMemo<GuestLanguageValue>(
    () => ({
      lang,
      setLang,
      t: (key, vars) => guestText(lang, key, vars),
    }),
    [lang, setLang],
  );

  return <GuestLanguageContext.Provider value={value}>{children}</GuestLanguageContext.Provider>;
}

export function useGuestLang() {
  const ctx = React.useContext(GuestLanguageContext);
  if (!ctx) {
    return {
      lang: "en" as GuestLang,
      setLang: () => undefined,
      t: (key: GuestKey, vars?: Record<string, string | number>) => guestText("en", key, vars),
    };
  }
  return ctx;
}
