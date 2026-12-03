"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Minus, Plus, ShoppingBag, Ticket, X } from "lucide-react";
import { api, type ApiError } from "@/lib/api";
import { cartSubtotalCents, useCartStore } from "@/store/cart-store";
import { formatMoneyFromCents } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useGuestLang } from "@/components/features/qr/guest-language";
import type { LoyaltyPreview } from "@/types/guest-order";

const omitCustomerOrderMergeFlag =
  process.env.NEXT_PUBLIC_OMIT_CUSTOMER_ORDER_MERGE_FLAG === "true";

type CartDrawerProps = {
  orderingRestaurantId: string;
  orderingTableCode: string;
  onOrderPlaced?: (placed: { orderId: string; guestToken: string }) => void;
  /** When set, the cart updates the latest kitchen round instead of placing a new one. */
  amending?: { orderId: string; guestToken: string } | null;
  /** Bumps each time the guest taps Change order, so the cart opens again. */
  amendNonce?: number;
  onAmendDone?: () => void;
  onAmendCancel?: () => void;
};

export function CartDrawer({
  orderingRestaurantId,
  orderingTableCode,
  onOrderPlaced,
  amending = null,
  amendNonce = 0,
  onAmendDone,
  onAmendCancel,
}: CartDrawerProps) {
  const { t } = useGuestLang();
  const qc = useQueryClient();
  const { lines, couponCode, setCouponCode, addItem, decItem, clear } = useCartStore();
  const idempotencyKeyRef = React.useRef<string | null>(null);
  const rid = orderingRestaurantId.trim();
  const tcode = orderingTableCode.trim();
  const hasTableId = Boolean(tcode);
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState<"items" | "details">("items");

  const amendingRef = React.useRef(amending);
  amendingRef.current = amending;
  React.useEffect(() => {
    if (amendNonce === 0 || !amendingRef.current) return;
    setOpen(true);
    setStep("items");
  }, [amendNonce]);

  const [appliedCoupon, setAppliedCoupon] = React.useState<{
    code: string;
    discountCents: number;
  } | null>(null);
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [loyalty, setLoyalty] = React.useState<LoyaltyPreview | null>(null);
  const subtotal = cartSubtotalCents(lines);
  const phoneOk = /^\d{10}$/.test(customerPhone);

  const validateCoupon = useMutation({
    mutationFn: () =>
      api.customer.validateCoupon({
        restaurantId: rid || "unknown",
        code: couponCode.trim(),
        subtotalCents: subtotal,
      }),
    onSuccess: (res) => {
      if (res.valid) {
        setAppliedCoupon({ code: couponCode.trim(), discountCents: res.discountCents });
        toast.success(res.message ?? "Coupon applied");
      } else {
        setAppliedCoupon(null);
        toast.error(res.message ?? "Invalid coupon");
      }
    },
    onError: () => {
      setAppliedCoupon(null);
      toast.error("Failed to validate coupon");
    },
  });

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
  };

  React.useEffect(() => {
    if (step !== "details" || !phoneOk || subtotal <= 0) {
      setLoyalty(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void api.customer
        .previewLoyalty({
          restaurantId: rid,
          phone: customerPhone,
          subtotalCents: subtotal,
          tableCode: tcode,
        })
        .then((res) => {
          if (!cancelled) setLoyalty(res);
        })
        .catch(() => {
          if (!cancelled) setLoyalty(null);
        });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [step, phoneOk, customerPhone, subtotal, rid, tcode]);

  const couponOff = appliedCoupon?.discountCents ?? 0;
  const loyaltyOff = loyalty?.discountCents ?? 0;
  const totalCents = Math.max(0, subtotal - couponOff - loyaltyOff);

  const prevSubtotalRef = React.useRef(subtotal);
  React.useEffect(() => {
    if (prevSubtotalRef.current !== subtotal && appliedCoupon) {
      setAppliedCoupon(null);
    }
    prevSubtotalRef.current = subtotal;
  }, [subtotal, appliedCoupon]);

  const place = useMutation({
    mutationFn: () => {
      const name = customerName.trim();
      const phone = customerPhone.trim();
      const email = customerEmail.trim();
      if (!/^\d{10}$/.test(phone)) {
        throw new Error(t("needPhone"));
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("Enter a valid email address");
      }
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = crypto.randomUUID();
      }
      return api.customer.placeOrder({
        restaurantId: rid || "unknown",
        tableCode: tcode || "unknown",
        idempotencyKey: idempotencyKeyRef.current,
        couponCode: appliedCoupon?.code || couponCode || undefined,
        customerName: name || undefined,
        customerPhone: phone || undefined,
        customerEmail: email || undefined,
        ...(!omitCustomerOrderMergeFlag ? { mergeIntoOpenSession: true } : {}),
        lines: lines.map((l) => ({ itemId: l.itemId, qty: l.qty })),
      });
    },
    onSuccess: (res) => {
      const msg = res.idempotentReplay
        ? `Order already placed (#${res.orderId})`
        : res.merged
          ? `Items added to your table order (#${res.orderId})`
          : `Order placed (#${res.orderId})`;
      toast.success(msg);
      idempotencyKeyRef.current = null;
      setAppliedCoupon(null);
      clear();
      setOpen(false);
      setStep("items");
      if (res.guestToken) onOrderPlaced?.({ orderId: res.orderId, guestToken: res.guestToken });
    },
    onError: (e) => {
      const err = e as ApiError;
      if (err.status == null && err.message) {
        toast.error(err.message);
        return;
      }
      const hint =
        err.errorCode === "TABLE_NOT_FOUND"
          ? " This room is not recognized for this venue—open the link from your room QR or pick a room from the list."
          : "";
      toast.error(
        (err.message?.trim() || "Failed to place order.") +
          hint +
          " Retry will use the same request key.",
      );
    },
  });

  const amend = useMutation({
    mutationFn: () => {
      if (!amending) throw new Error("Nothing to update");
      return api.customer.amendLatestBatch(amending.orderId, {
        token: amending.guestToken,
        lines: lines.map((l) => ({ itemId: l.itemId, qty: l.qty })),
      });
    },
    onSuccess: async (res) => {
      toast.success(res.voided ? t("roundRemoved") : t("orderUpdated"));
      clear();
      setOpen(false);
      setStep("items");
      if (amending) {
        await qc.invalidateQueries({
          queryKey: ["guest.order", amending.orderId, amending.guestToken],
        });
      }
      onAmendDone?.();
    },
    onError: (e) => {
      const err = e as ApiError;
      const closed = err.errorCode === "KITCHEN_STARTED" || err.errorCode === "AMEND_WINDOW_CLOSED";
      toast.error(
        err.errorCode === "KITCHEN_STARTED"
          ? t("kitchenStarted")
          : err.errorCode === "AMEND_WINDOW_CLOSED"
            ? t("amendClosed")
            : err.message?.trim() || "Could not update the order",
      );
      if (closed || err.errorCode === "AMEND_BILL_LOCKED") {
        clear();
        setOpen(false);
        onAmendDone?.();
      }
    },
  });

  React.useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [rid, tcode, lines, couponCode, appliedCoupon?.code]);

  const lineCount = lines.reduce((s, l) => s + l.qty, 0);

  const bump = (itemId: string, name: string, priceCents: number) => {
    const result = addItem({ id: itemId, name, priceCents });
    if (!result.added) toast.message(t("maxQty"));
  };

  if (!open && lineCount === 0 && !amending) return null;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setStep("items");
      }}
    >
      <div
        className={cn(
          "shrink-0 bg-gradient-to-t from-[#f3efe8] via-[#f3efe8] to-[#f3efe8]/80 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:from-background dark:via-background dark:to-background/80",
          lineCount === 0 && !amending && "hidden",
        )}
      >
        <div className="mx-auto max-w-lg">
          <SheetTrigger
            className={cn(
              "flex h-14 w-full items-center gap-3 rounded-2xl bg-primary px-4 text-primary-foreground shadow-[0_14px_30px_-12px_hsl(var(--primary)/0.9)] transition-transform",
              "hover:bg-primary/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-2 active:scale-[0.99]",
            )}
          >
            <span className="min-w-[5.5rem] text-left">
              <span className="block text-[11px] font-medium leading-none text-primary-foreground/85">
                {lineCount === 1 ? t("itemCountOne") : t("itemCount", { count: lineCount })}
              </span>
              <span className="mt-1 block text-sm font-bold leading-none tabular-nums">
                {formatMoneyFromCents(subtotal)}
              </span>
            </span>
            <span className="ml-auto inline-flex items-center gap-0.5 text-[15px] font-semibold tracking-tight">
              {t("viewCart")}
              <ChevronRight className="size-4" aria-hidden />
            </span>
          </SheetTrigger>
        </div>
      </div>
      <SheetContent
        side="right"
        className="flex h-full max-h-dvh w-[min(100vw,28rem)] flex-col gap-0 border-l border-black/[0.06] p-0 dark:border-white/[0.08]"
        showCloseButton
      >
        <SheetHeader className="shrink-0 border-b border-black/[0.06] px-5 py-4 pr-12 text-left dark:border-white/[0.08]">
          <SheetTitle className="text-lg font-medium tracking-tight">
            {step === "items" ? t("yourCart") : t("customerDetails")}
          </SheetTitle>
          <p className="text-[13px] font-normal text-muted-foreground">
            {amending ? t("amendHint") : t("cartHint")}
          </p>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {lines.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
              <ShoppingBag className="mx-auto size-8 text-muted-foreground/70" />
              <p className="mt-3 text-sm font-medium text-foreground">{t("emptyTitle")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {amending ? t("amendEmpty") : t("emptyBody")}
              </p>
              {amending ? (
                <div className="mt-4 space-y-2">
                  <Button
                    type="button"
                    className="w-full"
                    disabled={amend.isPending}
                    onClick={() => amend.mutate()}
                  >
                    {amend.isPending ? t("updating") : t("removeRound")}
                  </Button>
                  <Button
                    type="button"
                    className="w-full"
                    variant="outline"
                    onClick={() => {
                      clear();
                      setOpen(false);
                      onAmendCancel?.();
                    }}
                  >
                    {t("cancelChange")}
                  </Button>
                </div>
              ) : null}
            </div>
          ) : step === "items" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                {lines.map((l) => (
                  <div
                    key={l.itemId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.04] bg-card p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/[0.06]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{l.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatMoneyFromCents(l.priceCents)} {t("each")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon-sm"
                        className="size-8"
                        onClick={() => decItem(l.itemId)}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="size-3.5" />
                      </Button>
                      <span className="min-w-7 text-center text-sm font-semibold tabular-nums">
                        {l.qty}
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon-sm"
                        className="size-8"
                        onClick={() => bump(l.itemId, l.name, l.priceCents)}
                        aria-label="Increase quantity"
                      >
                        <Plus className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-black/[0.04] bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/[0.06]">
                <div className="flex justify-between text-base font-semibold text-foreground">
                  <span>{t("total")}</span>
                  <span className="tabular-nums">{formatMoneyFromCents(subtotal)}</span>
                </div>
                {amending ? (
                  <>
                    <Button
                      type="button"
                      className="mt-4 w-full"
                      size="lg"
                      disabled={amend.isPending}
                      onClick={() => amend.mutate()}
                    >
                      {amend.isPending ? t("updating") : t("updateOrder")}
                    </Button>
                    <Button
                      type="button"
                      className="mt-2 w-full"
                      variant="outline"
                      onClick={() => {
                        clear();
                        setOpen(false);
                        onAmendCancel?.();
                      }}
                    >
                      {t("cancelChange")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button type="button" className="mt-4 w-full" size="lg" onClick={() => setStep("details")}>
                      {t("continue")}
                    </Button>
                    <Button type="button" className="mt-2 w-full" variant="outline" onClick={() => clear()}>
                      {t("clearCart")}
                    </Button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-black/[0.04] bg-muted/40 p-4 dark:border-white/[0.06]">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Ticket className="size-4 text-primary" />
                  {t("coupon")}
                </div>
                {appliedCoupon ? (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
                    <span className="font-medium">
                      {appliedCoupon.code}{" "}
                      <span className="opacity-90">
                        (−{formatMoneyFromCents(appliedCoupon.discountCents)})
                      </span>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="shrink-0"
                      onClick={removeCoupon}
                      aria-label="Remove coupon"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <Input
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="e.g. WELCOME10"
                      className="h-9 flex-1"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      className="shrink-0"
                      disabled={!couponCode.trim() || validateCoupon.isPending}
                      onClick={() => validateCoupon.mutate()}
                    >
                      {validateCoupon.isPending ? "…" : t("apply")}
                    </Button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-black/[0.04] bg-muted/20 p-4 dark:border-white/[0.06]">
                <div className="text-sm font-medium text-foreground">{t("customerDetails")}</div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t("namePh")}
                    autoComplete="name"
                  />
                  <Input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder={t("phonePh")}
                    inputMode="numeric"
                    autoComplete="tel"
                  />
                </div>
                <Input
                  className="mt-2"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder={t("emailPh")}
                  autoComplete="email"
                />
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {loyalty
                    ? loyalty.sameVisit
                      ? t("sameVisit")
                      : loyalty.eligible
                        ? t("loyaltyApplied")
                        : loyalty.visitNumber % 3 === 0
                          ? t("loyaltyNeeds500")
                          : t("loyaltyProgress", {
                              visit: loyalty.visitNumber,
                              until: 3 - (loyalty.visitNumber % 3),
                            })
                    : t("loyaltyHint")}
                </p>
              </div>

              <div className="rounded-xl border border-black/[0.04] bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/[0.06]">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("subtotal")}</span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatMoneyFromCents(subtotal)}
                    </span>
                  </div>
                  {appliedCoupon ? (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>{t("discount")}</span>
                      <span className="tabular-nums">−{formatMoneyFromCents(couponOff)}</span>
                    </div>
                  ) : null}
                  {loyaltyOff > 0 ? (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>{t("loyaltyOff")}</span>
                      <span className="tabular-nums">−{formatMoneyFromCents(loyaltyOff)}</span>
                    </div>
                  ) : null}
                  <Separator className="my-1" />
                  <div className="flex justify-between text-base font-semibold text-foreground">
                    <span>{t("totalAfter")}</span>
                    <span className="tabular-nums">{formatMoneyFromCents(totalCents)}</span>
                  </div>
                </div>
                <Button
                  type="button"
                  className="mt-4 w-full"
                  size="lg"
                  disabled={place.isPending || lines.length === 0 || !hasTableId || !phoneOk}
                  onClick={() => place.mutate()}
                >
                  {!hasTableId
                    ? t("needTable")
                    : !phoneOk
                      ? t("needPhone")
                      : place.isPending
                        ? t("placing")
                        : t("placeOrder")}
                </Button>
                <Button type="button" className="mt-2 w-full" variant="outline" onClick={() => setStep("items")}>
                  {t("back")}
                </Button>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
