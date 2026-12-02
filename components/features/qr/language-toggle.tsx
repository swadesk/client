"use client";

import { cn } from "@/lib/utils";
import { useGuestLang } from "@/components/features/qr/guest-language";

export function LanguageToggle() {
  const { lang, setLang, t } = useGuestLang();
  return (
    <div
      className="inline-flex h-7 shrink-0 items-center rounded-full border border-black/10 bg-white p-0.5 text-[11px] font-bold dark:border-white/15 dark:bg-transparent"
      role="group"
      aria-label={t("language")}
    >
      {(
        [
          ["en", "EN"],
          ["hi", "हि"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={lang === id}
          onClick={() => setLang(id)}
          className={cn(
            "rounded-full px-2 py-1 leading-none transition-colors",
            lang === id
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
