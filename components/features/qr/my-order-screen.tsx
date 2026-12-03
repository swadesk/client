"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles, Star, UserRound } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useGuestLang } from "@/components/features/qr/guest-language";
import { MustTrySheet } from "@/components/features/qr/must-try-sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatMoneyFromCents } from "@/lib/format";
import type { MenuCategory, MenuItem } from "@/types/menu";
import type { GuestOrderLine, GuestOrderView } from "@/types/guest-order";
import type { CartLine } from "@/store/cart-store";

function linesForLatestRound(order: GuestOrderView, menu: MenuItem[]): CartLine[] {
  if (!order.amendBatchId) return [];
  return order.items
    .filter((line) => line.kitchenBatchId === order.amendBatchId && line.itemId)
    .map((line) => {
      const dish = menu.find((item) => item.id === line.itemId);
      return {
        itemId: line.itemId!,
        name: dish?.name ?? line.name,
        priceCents: dish?.priceCents ?? line.priceCents,
        qty: line.qty,
      };
    });
}

function remainSeconds(line: GuestOrderLine, now: number) {
  const end = new Date(line.addedAt).getTime() + Math.max(1, line.prepMinutes) * 60_000;
  return Math.max(0, Math.ceil((end - now) / 1000));
}

function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function StarPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <div className="mt-1 flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className="rounded-full p-1"
            aria-label={`${label} ${star}`}
            onClick={() => onChange(star)}
          >
            <Star
              className={
                star <= value
                  ? "size-7 fill-amber-400 text-amber-400"
                  : "size-7 text-muted-foreground/50"
              }
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function MyOrderScreen({
  orderId,
  guestToken,
  categories,
  items,
  onOrderMore,
  onChangeOrder,
}: {
  orderId: string;
  guestToken: string;
  categories: MenuCategory[];
  items: MenuItem[];
  onOrderMore: () => void;
  onChangeOrder?: (lines: CartLine[]) => void;
}) {
  const { t } = useGuestLang();
  const qc = useQueryClient();
  const [now, setNow] = React.useState(() => Date.now());
  const [mustOpen, setMustOpen] = React.useState(false);
  const [staffStars, setStaffStars] = React.useState(0);
  const [foodStars, setFoodStars] = React.useState(0);
  const [hotelStars, setHotelStars] = React.useState(0);
  const [comment, setComment] = React.useState("");

  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const orderQuery = useQuery({
    queryKey: ["guest.order", orderId, guestToken],
    queryFn: () => api.customer.order(orderId, guestToken),
    refetchInterval: 8000,
  });

  const order = orderQuery.data;
  const amendLeft =
    order?.canAmend && order.amendUntil
      ? Math.max(0, Math.ceil((new Date(order.amendUntil).getTime() - now) / 1000))
      : 0;
  const roundLines = order ? linesForLatestRound(order, items) : [];
  const hasEarlierRound = Boolean(
    order?.amendBatchId &&
      order.items.some(
        (line) => line.kitchenBatchId && line.kitchenBatchId !== order.amendBatchId,
      ),
  );
  const longest = order
    ? order.items.reduce((max, line) => Math.max(max, remainSeconds(line, now)), 0)
    : 0;

  const feedback = useMutation({
    mutationFn: () =>
      api.customer.feedback(orderId, {
        token: guestToken,
        staffStars: staffStars || undefined,
        foodStars: foodStars || undefined,
        hotelStars: hotelStars || undefined,
        comment: comment.trim() || undefined,
      }),
    onSuccess: async () => {
      toast.success(t("thanks"));
      await qc.invalidateQueries({ queryKey: ["guest.order", orderId, guestToken] });
    },
    onError: () => toast.error("Could not send feedback"),
  });

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4">
      <div className="mx-auto w-full max-w-lg space-y-4 pb-8">
        {orderQuery.isError ? (
          <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            This order could not be loaded.
          </p>
        ) : !order ? (
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        ) : (
          <>
            <div className="rounded-3xl border border-black/[0.06] bg-card p-5 text-center shadow-card dark:border-white/[0.08]">
              {order.fulfilled ? (
                <>
                  <p className="text-xs font-semibold text-primary">{order.tableLabel}</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight">{t("enjoy")}</h2>
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold text-primary">
                    {order.status === "Ready" ? t("ready") : t("preparing")}
                  </p>
                  <p className="mt-2 text-4xl font-semibold tabular-nums tracking-tight">{formatClock(longest)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{order.tableLabel}</p>
                </>
              )}
            </div>

            {amendLeft > 0 && roundLines.length > 0 && onChangeOrder ? (
              <div className="space-y-2">
                <Button type="button" className="w-full" onClick={() => onChangeOrder(roundLines)}>
                  {t("changeOrder")} · {formatClock(amendLeft)}
                </Button>
                <p className="text-center text-xs text-muted-foreground">{t("amendHint")}</p>
                {hasEarlierRound ? (
                  <p className="text-center text-xs text-muted-foreground">{t("latestRoundOnly")}</p>
                ) : null}
              </div>
            ) : null}

            <div className="rounded-2xl border border-black/[0.06] bg-card p-4 dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-full bg-muted text-primary">
                  <UserRound className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-muted-foreground">
                    {t("waiter")}
                  </p>
                  <p className="truncate text-base font-semibold">
                    {order.waiter?.name ?? t("noWaiter")}
                  </p>
                  {order.waiter && order.waiter.ratingCount > 0 && order.waiter.ratingAvg != null ? (
                    <p className="text-xs text-muted-foreground">
                      ★ {order.waiter.ratingAvg.toFixed(1)} · {t("ratings", { count: order.waiter.ratingCount })}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {order.items.length === 0 && !order.fulfilled ? (
              <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                {t("roundGone")}
              </p>
            ) : null}

            <ul className="space-y-2">
              {order.items.map((line) => {
                const left = remainSeconds(line, now);
                return (
                  <li
                    key={line.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-card px-4 py-3 dark:border-white/[0.08]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {line.qty} × {line.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatMoneyFromCents(line.priceCents)}</p>
                    </div>
                    {!order.fulfilled ? (
                      <span className="shrink-0 text-sm font-bold tabular-nums text-primary">
                        {formatClock(left)}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            <div className="rounded-2xl border border-black/[0.06] bg-card p-4 text-sm dark:border-white/[0.08]">
              <div className="flex justify-between text-muted-foreground">
                <span>{t("subtotal")}</span>
                <span className="tabular-nums">{formatMoneyFromCents(order.subtotalCents)}</span>
              </div>
              {order.couponDiscountCents > 0 ? (
                <div className="mt-1 flex justify-between text-emerald-600">
                  <span>{t("discount")}</span>
                  <span className="tabular-nums">−{formatMoneyFromCents(order.couponDiscountCents)}</span>
                </div>
              ) : null}
              {order.loyaltyDiscountCents > 0 ? (
                <div className="mt-1 flex justify-between text-emerald-600">
                  <span>{t("loyaltyOff")}</span>
                  <span className="tabular-nums">−{formatMoneyFromCents(order.loyaltyDiscountCents)}</span>
                </div>
              ) : null}
              <div className="mt-2 flex justify-between text-base font-semibold">
                <span>{t("totalAfter")}</span>
                <span className="tabular-nums">{formatMoneyFromCents(order.totalCents)}</span>
              </div>
            </div>

            {order.fulfilled ? (
              <div className="rounded-2xl border border-black/[0.06] bg-card p-4 dark:border-white/[0.08]">
                {order.feedback ? (
                  <p className="text-sm font-medium">{t("thanks")}</p>
                ) : (
                  <div className="space-y-3">
                    <StarPicker
                      label={t("rateStaff", { name: order.waiter?.name ?? t("waiter") })}
                      value={staffStars}
                      onChange={setStaffStars}
                    />
                    <StarPicker label={t("food")} value={foodStars} onChange={setFoodStars} />
                    <StarPicker label={t("hotel")} value={hotelStars} onChange={setHotelStars} />
                    <Textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder={t("feedbackPh")}
                      maxLength={1000}
                    />
                    <Button
                      type="button"
                      className="w-full"
                      disabled={
                        feedback.isPending ||
                        (!staffStars && !foodStars && !hotelStars && !comment.trim())
                      }
                      onClick={() => feedback.mutate()}
                    >
                      {t("submitRating")}
                    </Button>
                  </div>
                )}
              </div>
            ) : null}

            <Button type="button" variant="outline" className="w-full" onClick={onOrderMore}>
              {t("orderMore")}
            </Button>
            <Button type="button" className="w-full" onClick={() => setMustOpen(true)}>
              <Sparkles className="size-4" />
              {t("mustTries")}
            </Button>
          </>
        )}
      </div>
      <MustTrySheet
        open={mustOpen}
        onOpenChange={setMustOpen}
        categories={categories}
        items={items}
      />
    </div>
  );
}
