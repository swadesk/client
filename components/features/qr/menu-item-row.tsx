"use client";

import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { MenuItemImage } from "@/components/shared/menu-item-image";
import { useGuestLang } from "@/components/features/qr/guest-language";
import type { MenuItem } from "@/types/menu";
import { dietKind } from "@/lib/diet-kind";
import { formatMoneyFromCents } from "@/lib/format";
import { useCartStore } from "@/store/cart-store";
import { cn } from "@/lib/utils";

function ingredientLines(raw?: string): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(/\n|,/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function DietSquare({ tone }: { tone: "veg" | "nonveg" }) {
  const veg = tone === "veg";
  return (
    <span
      className={cn(
        "inline-flex size-[14px] shrink-0 items-center justify-center rounded-[3px] border-[1.5px] bg-white dark:bg-transparent",
        veg ? "border-[#0c8a3e]" : "border-[#e23744]",
      )}
      aria-hidden
    >
      <span className={cn("size-[6px] rounded-full", veg ? "bg-[#0c8a3e]" : "bg-[#e23744]")} />
    </span>
  );
}

export function QrMenuItemRow({
  item,
  expanded,
  onToggle,
}: {
  item: MenuItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const decItem = useCartStore((s) => s.decItem);
  const qtyInCart = useCartStore((s) => s.lines.find((l) => l.itemId === item.id)?.qty ?? 0);
  const { t } = useGuestLang();
  const used = ingredientLines(item.ingredients);
  const diet = dietKind(item.name);
  const showPrep = typeof item.prepMinutes === "number" && item.prepMinutes > 0 && item.prepMinutes !== 15;

  const add = () => {
    const result = addItem({ id: item.id, name: item.name, priceCents: item.priceCents });
    if (!result.added) toast.message(t("maxQty"));
  };

  return (
    <article
      id={`dish-${item.id}`}
      className="mb-2.5 rounded-[1.25rem] bg-white px-3.5 pb-5 pt-3.5 shadow-[0_1px_1px_rgba(42,32,22,0.04),0_12px_28px_-18px_rgba(42,32,22,0.45)] ring-1 ring-black/[0.045] last:mb-0 dark:bg-card dark:ring-white/10"
    >
      <div className="flex items-start gap-3.5">
        <div className="min-w-0 flex-1">
          {diet || item.mustTry ? (
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              {diet === "choice" ? (
                <span className="inline-flex items-center gap-1" aria-label="Veg or non-veg">
                  <DietSquare tone="veg" />
                  <DietSquare tone="nonveg" />
                </span>
              ) : diet ? (
                <span aria-label={diet === "veg" ? "Vegetarian" : "Non-vegetarian"}>
                  <DietSquare tone={diet} />
                </span>
              ) : null}
              {item.mustTry ? (
                <span className="rounded-full bg-[#fff1e8] px-2 py-0.5 text-[10px] font-semibold text-[#c2410c]">
                  {t("mustTry")}
                </span>
              ) : null}
            </div>
          ) : null}

          <button type="button" onClick={onToggle} className="block w-full text-left">
            <h3 className="line-clamp-2 text-[16px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
              {item.name}
            </h3>
            <p className="mt-1 text-[15px] font-medium tabular-nums leading-none text-foreground">
              {formatMoneyFromCents(item.priceCents)}
            </p>
            {diet === "choice" ? (
              <p className="mt-1 text-[12px] font-medium text-muted-foreground">{t("vegOrNonVeg")}</p>
            ) : null}
            {item.description ? (
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-[1.45] text-muted-foreground">
                {item.description}
              </p>
            ) : null}
            {showPrep ? (
              <p className="mt-1.5 text-[12px] text-muted-foreground">
                {t("minutes", { count: item.prepMinutes ?? 0 })}
              </p>
            ) : null}
          </button>
        </div>

        <div className="relative w-[118px] shrink-0 pb-4">
          <div
            className={cn(
              "relative aspect-square overflow-hidden rounded-2xl bg-muted ring-1 ring-black/[0.05] dark:ring-white/10",
              !item.available && "opacity-60",
            )}
          >
            <MenuItemImage
              src={item.imageUrl}
              alt={item.name}
              fill
              sizes="108px"
              className="h-full w-full object-cover"
            />
            {!item.available ? (
              <div className="absolute inset-0 flex items-center justify-center bg-white/70 px-2 text-center text-[11px] font-semibold text-foreground">
                {t("soldOut")}
              </div>
            ) : null}
          </div>

          {item.available ? (
            <div className="absolute inset-x-1 bottom-0 translate-y-1/2">
              {qtyInCart === 0 ? (
                <button
                  type="button"
                  onClick={add}
                  className="flex h-9 w-full items-center justify-center rounded-xl border-[1.5px] border-primary bg-white px-1 text-[12px] font-bold text-primary shadow-[0_8px_16px_-10px_rgba(28,25,23,0.55)] transition-colors hover:bg-primary/[0.04] active:scale-[0.98] dark:bg-card"
                  aria-label={`${t("add")} ${item.name}`}
                >
                  {t("add")}
                </button>
              ) : (
                <div
                  className="flex h-9 w-full items-stretch overflow-hidden rounded-xl border border-primary bg-primary text-primary-foreground shadow-[0_4px_14px_-6px_rgba(28,28,28,0.45)]"
                  role="group"
                  aria-label={item.name}
                >
                  <button
                    type="button"
                    onClick={() => decItem(item.id)}
                    className="flex w-8 shrink-0 items-center justify-center active:bg-black/10"
                    aria-label={item.name}
                  >
                    <Minus className="size-3.5 stroke-[2.75]" aria-hidden />
                  </button>
                  <span className="flex min-w-0 flex-1 items-center justify-center text-[13px] font-bold tabular-nums">
                    {qtyInCart}
                  </span>
                  <button
                    type="button"
                    onClick={add}
                    className="flex w-8 shrink-0 items-center justify-center active:bg-black/10"
                    aria-label={item.name}
                  >
                    <Plus className="size-3.5 stroke-[2.75]" aria-hidden />
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {expanded ? (
        <div className="mt-4 rounded-2xl bg-muted/60 px-3.5 py-3 dark:bg-muted/40">
          <p className="text-[12px] font-semibold text-foreground/70">
            {t("ingredients")}
          </p>
          {used.length === 0 ? (
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{t("noIngredients")}</p>
          ) : (
            <ul className="mt-1.5 space-y-0.5">
              {used.map((line) => (
                <li key={line} className="text-[13px] leading-snug text-foreground">
                  {line}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </article>
  );
}
