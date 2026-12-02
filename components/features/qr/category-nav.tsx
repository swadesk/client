"use client";

import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useGuestLang } from "@/components/features/qr/guest-language";
import type { MenuCategory, MenuItem } from "@/types/menu";
import { cn } from "@/lib/utils";

export const ALL_CATEGORY_ID = "__all__";

type CategoryNavProps = {
  categories: MenuCategory[];
  items: MenuItem[];
  activeId: string;
  onSelect: (categoryId: string) => void;
  onPickItem: (categoryId: string, itemId: string) => void;
};

export function CategoryNav({
  categories,
  items,
  activeId,
  onSelect,
  onPickItem,
}: CategoryNavProps) {
  const { t } = useGuestLang();
  const filters = [
    { id: ALL_CATEGORY_ID, name: t("all"), rows: items },
    ...categories.map((category) => ({
      id: category.id,
      name: category.name,
      rows: items.filter((item) => item.categoryId === category.id),
    })),
  ];

  return (
    <div
      className="mx-auto w-full min-w-0 max-w-lg overflow-x-auto overscroll-x-contain px-4 pb-3 [scrollbar-width:none] [touch-action:pan-x] [&::-webkit-scrollbar]:hidden"
      style={{ WebkitOverflowScrolling: "touch" }}
    >
      <div role="tablist" aria-label="Menu categories" className="flex w-max flex-nowrap items-center gap-2">
        {filters.map((filter) => {
          const selected = filter.id === activeId;
          return (
            <DropdownMenu key={filter.id}>
              <DropdownMenuTrigger
                role="tab"
                aria-selected={selected}
                onClick={() => onSelect(filter.id)}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-[13px] font-semibold leading-none transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-black/10 bg-white text-foreground/75 hover:border-black/20 hover:text-foreground dark:border-white/15 dark:bg-transparent dark:text-foreground/80",
                )}
              >
                {filter.name}
                <ChevronDown className={cn("size-3.5", selected ? "opacity-90" : "opacity-50")} aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="max-h-72 min-w-52 overflow-y-auto">
                {filter.rows.length === 0 ? (
                  <DropdownMenuItem disabled>{t("noDishes")}</DropdownMenuItem>
                ) : (
                  filter.rows.map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      onClick={() => onPickItem(filter.id, item.id)}
                    >
                      {item.name}
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })}
      </div>
    </div>
  );
}
