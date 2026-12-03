"use client";

import { useGuestLang } from "@/components/features/qr/guest-language";
import type { DietFilter } from "@/lib/diet-kind";
import { cn } from "@/lib/utils";

function DietSquare({ tone }: { tone: "veg" | "nonveg" }) {
  const veg = tone === "veg";
  return (
    <span
      className={cn(
        "inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] bg-white",
        veg ? "border-[#0c8a3e]" : "border-[#e23744]",
      )}
      aria-hidden
    >
      <span className={cn("size-1.5 rounded-full", veg ? "bg-[#0c8a3e]" : "bg-[#e23744]")} />
    </span>
  );
}

export function MenuDietFilter({
  diet,
  onDiet,
}: {
  diet: DietFilter;
  onDiet: (diet: DietFilter) => void;
}) {
  const { t } = useGuestLang();

  const toggle = (next: Exclude<DietFilter, null>) => {
    onDiet(diet === next ? null : next);
  };

  return (
    <div
      className="flex w-max items-center gap-1.5"
      role="group"
      aria-label={`${t("veg")} / ${t("nonVeg")}`}
    >
      <button
        type="button"
        aria-pressed={diet === "veg"}
        onClick={() => toggle("veg")}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold leading-none transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0c8a3e]/35 focus-visible:ring-offset-2",
          diet === "veg"
            ? "bg-[#e8f6ee] text-[#0c8a3e] shadow-[0_1px_2px_rgba(12,138,62,0.12)] ring-1 ring-[#0c8a3e]/25"
            : "bg-white text-foreground/70 shadow-[0_1px_2px_rgba(42,32,22,0.04)] ring-1 ring-black/[0.06] hover:text-foreground dark:bg-white/10 dark:ring-white/10",
        )}
      >
        <DietSquare tone="veg" />
        {t("veg")}
      </button>
      <button
        type="button"
        aria-pressed={diet === "nonveg"}
        onClick={() => toggle("nonveg")}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold leading-none transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e23744]/35 focus-visible:ring-offset-2",
          diet === "nonveg"
            ? "bg-[#fdecee] text-[#c42332] shadow-[0_1px_2px_rgba(226,55,68,0.12)] ring-1 ring-[#e23744]/25"
            : "bg-white text-foreground/70 shadow-[0_1px_2px_rgba(42,32,22,0.04)] ring-1 ring-black/[0.06] hover:text-foreground dark:bg-white/10 dark:ring-white/10",
        )}
      >
        <DietSquare tone="nonveg" />
        {t("nonVeg")}
      </button>
    </div>
  );
}
