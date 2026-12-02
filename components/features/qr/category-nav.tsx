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
      className="mx-auto w-full min-w-0 max-w-lg overflow-x-auto overscroll-x-contain px-3 pb-2 [scrollbar-width:none] [touch-action:pan-x] sm:px-4 [&::-webkit-scrollbar]:hidden"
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
                  "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold leading-none transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2",
                  selected
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/80 text-muted-foreground hover:bg-muted hover:text-foreground dark:bg-muted/50",
                )}
              >
                {filter.name}
                <ChevronDown className="size-4 opacity-80" aria-hidden />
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
