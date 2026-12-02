"use client";

import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { MenuItemImage } from "@/components/shared/menu-item-image";
import { useGuestLang } from "@/components/features/qr/guest-language";
import type { MenuItem } from "@/types/menu";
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

function dietKind(name: string): "veg" | "nonveg" | "choice" | null {
  const n = name.toLowerCase();
  const withoutNonVeg = n.replace(/non[-\s]?veg/g, " ");
  const meat = /\b(chicken|mutton|fish|prawn|egg|pork|beef|lamb|meat|keema)\b/.test(n);
  const explicitNon = /non[-\s]?veg/.test(n) || meat;
  const explicitVeg = /\bveg\b|\bvegetable\b|\bpaneer\b/.test(withoutNonVeg);
  if (explicitVeg && explicitNon) return "choice";
  if (explicitNon) return "nonveg";
  if (explicitVeg) return "veg";
  return null;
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

  const add = () => {
    const result = addItem({ id: item.id, name: item.name, priceCents: item.priceCents });
    if (!result.added) toast.message(t("maxQty"));
  };

  return (
    <article
      id={`dish-${item.id}`}
      className="border-b border-black/[0.06] py-4 last:border-b-0 dark:border-white/[0.08]"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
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
              <span className="text-[11px] font-semibold tracking-wide text-[#c2410c]">Must try</span>
            ) : null}
          </div>

          <button type="button" onClick={onToggle} className="mt-1 block w-full text-left">
            <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-foreground">
              {item.name}
            </h3>
            <p className="mt-1 text-[14px] font-medium tabular-nums leading-none text-foreground">
              {formatMoneyFromCents(item.priceCents)}
            </p>
            {item.description ? (
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug text-muted-foreground">
                {item.description}
              </p>
            ) : null}
            {item.prepMinutes ? (
              <p className="mt-1.5 text-[12px] text-muted-foreground">{item.prepMinutes} min</p>
            ) : null}
          </button>
        </div>

        <div className="relative w-[108px] shrink-0 pb-4">
          <div
            className={cn(
              "relative aspect-square overflow-hidden rounded-xl bg-muted",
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
              <div className="absolute inset-0 flex items-center justify-center bg-white/55 text-[10px] font-bold uppercase tracking-wider text-foreground">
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
                  className="flex h-8 w-full items-center justify-center rounded-lg border border-primary bg-white text-[13px] font-extrabold tracking-wide text-primary shadow-[0_2px_8px_rgba(28,28,28,0.12)] transition-colors hover:bg-primary/[0.04] active:scale-[0.98] dark:bg-card"
                  aria-label={`${t("add")} ${item.name}`}
                >
                  {t("add")}
                </button>
              ) : (
                <div
                  className="flex h-8 w-full items-stretch overflow-hidden rounded-lg border border-primary bg-primary text-primary-foreground shadow-[0_2px_8px_rgba(28,28,28,0.16)]"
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
        <div className="mt-3 rounded-xl bg-muted/70 px-3 py-2.5 dark:bg-muted/40">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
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
