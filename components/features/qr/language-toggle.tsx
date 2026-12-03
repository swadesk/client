"use client";

import { cn } from "@/lib/utils";
import { useGuestLang } from "@/components/features/qr/guest-language";
import type { GuestLang } from "@/lib/guest-i18n";

const OPTIONS: { id: GuestLang; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "hi", label: "हि" },
  { id: "or", label: "ଓଡ଼ିଆ" },
];

export function LanguageToggle() {
  const { lang, setLang, t } = useGuestLang();
  return (
    <div
      className="inline-flex h-8 shrink-0 items-center rounded-full bg-white p-0.5 text-[12px] font-semibold shadow-[0_1px_2px_rgba(42,32,22,0.05)] ring-1 ring-black/[0.06] dark:bg-white/5 dark:ring-white/10"
      role="group"
      aria-label={t("language")}
    >
      {OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={lang === option.id}
          onClick={() => setLang(option.id)}
          className={cn(
            "rounded-full px-2 py-1 leading-none transition-colors",
            lang === option.id
              ? "bg-foreground text-background shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
