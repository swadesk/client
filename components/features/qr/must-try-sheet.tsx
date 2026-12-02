"use client";

import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useGuestLang } from "@/components/features/qr/guest-language";
import { MenuItemImage } from "@/components/shared/menu-item-image";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatMoneyFromCents } from "@/lib/format";
import { useCartStore } from "@/store/cart-store";
import type { MenuCategory, MenuItem } from "@/types/menu";

type MustTrySheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: MenuCategory[];
  items: MenuItem[];
};

export function MustTrySheet({ open, onOpenChange, categories, items }: MustTrySheetProps) {
  const { t } = useGuestLang();
  const addItem = useCartStore((s) => s.addItem);
  const groups = categories
    .map((category) => ({
      category,
      rows: items.filter((item) => item.categoryId === category.id && item.mustTry && item.available),
    }))
    .filter((group) => group.rows.length > 0);
  const uncategorized = items.filter(
    (item) => item.mustTry && item.available && !categories.some((category) => category.id === item.categoryId),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl px-4 pb-6 pt-4">
        <SheetHeader className="text-left">
          <SheetTitle>{t("mustTries")}</SheetTitle>
          <p className="text-sm text-muted-foreground">{t("mustTriesHint")}</p>
        </SheetHeader>
        {groups.length === 0 && uncategorized.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">{t("noDishes")}</p>
        ) : (
          <div className="mt-4 space-y-5">
            {groups.map((group) => (
              <section key={group.category.id}>
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
                  {group.category.name}
                </h3>
                <ul className="mt-2 space-y-2">
                  {group.rows.map((item) => (
                    <MustTryRow
                      key={item.id}
                      item={item}
                      onAdd={() => {
                        const result = addItem({
                          id: item.id,
                          name: item.name,
                          priceCents: item.priceCents,
                        });
                        if (!result.added) toast.message(t("maxQty"));
                      }}
                    />
                  ))}
                </ul>
              </section>
            ))}
            {uncategorized.length > 0 ? (
              <ul className="space-y-2">
                {uncategorized.map((item) => (
                  <MustTryRow
                    key={item.id}
                    item={item}
                    onAdd={() => {
                      const result = addItem({
                        id: item.id,
                        name: item.name,
                        priceCents: item.priceCents,
                      });
                      if (!result.added) toast.message(t("maxQty"));
                    }}
                  />
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function MustTryRow({ item, onAdd }: { item: MenuItem; onAdd: () => void }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-card p-2 dark:border-white/[0.08]">
      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
        <MenuItemImage src={item.imageUrl} alt="" fill className="object-cover" sizes="56px" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{item.name}</p>
        <p className="text-xs font-bold tabular-nums text-muted-foreground">
          {formatMoneyFromCents(item.priceCents)}
        </p>
      </div>
      <Button type="button" size="icon" className="size-11 shrink-0 rounded-full" onClick={onAdd} aria-label={item.name}>
        <Plus className="size-5" />
      </Button>
    </li>
  );
}
