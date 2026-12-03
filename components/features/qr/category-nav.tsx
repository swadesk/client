"use client";

import { useGuestLang } from "@/components/features/qr/guest-language";
import type { MenuCategory } from "@/types/menu";
import { cn } from "@/lib/utils";

export const ALL_CATEGORY_ID = "__all__";

type CategoryNavProps = {
  categories: MenuCategory[];
  activeId: string;
  onSelect: (categoryId: string) => void;
};

export function CategoryNav({ categories, activeId, onSelect }: CategoryNavProps) {
  const { t } = useGuestLang();
  const filters = [
    { id: ALL_CATEGORY_ID, name: t("all") },
    ...categories.map((category) => ({
      id: category.id,
      name: category.name,
    })),
  ];

  return (
    <div className="mx-auto w-full min-w-0 max-w-lg pb-3">
      <div
        className="min-w-0 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] [touch-action:pan-x] [&::-webkit-scrollbar]:hidden"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div role="tablist" aria-label="Menu categories" className="flex w-max flex-nowrap items-center gap-1.5 pr-1">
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
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25 focus-visible:ring-offset-2",
                  selected
                    ? "bg-foreground text-background shadow-[0_8px_18px_-10px_rgba(28,25,23,0.7)]"
                    : "bg-white text-foreground/70 shadow-[0_1px_2px_rgba(42,32,22,0.04)] ring-1 ring-black/[0.05] hover:text-foreground dark:bg-white/10 dark:text-foreground/80 dark:ring-white/10",
                )}
              >
                {filter.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
