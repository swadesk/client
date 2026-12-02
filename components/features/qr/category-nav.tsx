"use client";

import { useGuestLang } from "@/components/features/qr/guest-language";
import type { DietFilter } from "@/lib/diet-kind";
import type { MenuCategory } from "@/types/menu";
import { cn } from "@/lib/utils";

export const ALL_CATEGORY_ID = "__all__";

type CategoryNavProps = {
  categories: MenuCategory[];
  activeId: string;
  diet: DietFilter;
  onSelect: (categoryId: string) => void;
  onDiet: (diet: DietFilter) => void;
};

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

export function CategoryNav({ categories, activeId, diet, onSelect, onDiet }: CategoryNavProps) {
  const { t } = useGuestLang();
  const filters = [{ id: ALL_CATEGORY_ID, name: t("all") }, ...categories.map((category) => ({
    id: category.id,
    name: category.name,
  }))];

  const toggleDiet = (next: Exclude<DietFilter, null>) => {
    onDiet(diet === next ? null : next);
  };

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-lg items-center pb-3">
      <div
        className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] [touch-action:pan-x] [&::-webkit-scrollbar]:hidden"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div role="tablist" aria-label="Menu categories" className="flex w-max flex-nowrap items-center gap-2 pr-2">
          {filters.map((filter) => {
            const selected = filter.id === activeId;
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelect(filter.id)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-semibold leading-none transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2",
                  selected
                    ? "bg-primary text-primary-foreground shadow-[0_4px_12px_-6px_hsl(var(--primary)/0.9)]"
                    : "bg-black/[0.04] text-foreground/75 hover:bg-black/[0.07] hover:text-foreground dark:bg-white/10 dark:text-foreground/80",
                )}
              >
                {filter.name}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="flex shrink-0 items-center gap-1 bg-white pr-3 pl-1 shadow-[-16px_0_12px_white] dark:bg-background dark:shadow-[-16px_0_12px_hsl(var(--background))]"
        role="group"
        aria-label={`${t("veg")} / ${t("nonVeg")}`}
      >
        <button
          type="button"
          aria-pressed={diet === "veg"}
          onClick={() => toggleDiet("veg")}
          className={cn(
            "inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-semibold transition-colors",
            diet === "veg"
              ? "bg-[#e7f6ec] text-[#0c8a3e]"
              : "bg-black/[0.04] text-foreground/70 hover:text-foreground dark:bg-white/10",
          )}
        >
          <DietSquare tone="veg" />
          {t("veg")}
        </button>
        <button
          type="button"
          aria-pressed={diet === "nonveg"}
          onClick={() => toggleDiet("nonveg")}
          className={cn(
            "inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-semibold transition-colors",
            diet === "nonveg"
              ? "bg-[#fdecee] text-[#e23744]"
              : "bg-black/[0.04] text-foreground/70 hover:text-foreground dark:bg-white/10",
          )}
        >
          <DietSquare tone="nonveg" />
          {t("nonVeg")}
        </button>
      </div>
    </div>
  );
}
