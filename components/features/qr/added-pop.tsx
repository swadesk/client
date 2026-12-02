"use client";

import * as React from "react";
import { useGuestLang } from "@/components/features/qr/guest-language";
import { useCartStore } from "@/store/cart-store";

export function AddedPop() {
  const lastAdded = useCartStore((s) => s.lastAdded);
  const clearLastAdded = useCartStore((s) => s.clearLastAdded);
  const { t } = useGuestLang();

  React.useEffect(() => {
    if (!lastAdded) return;
    const timer = window.setTimeout(clearLastAdded, 1100);
    return () => window.clearTimeout(timer);
  }, [lastAdded, clearLastAdded]);

  if (!lastAdded) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center px-6">
      <div
        key={lastAdded.nonce}
        className="guest-add-pop rounded-3xl bg-foreground px-8 py-5 text-center text-background shadow-2xl"
      >
        <p className="text-xs font-bold uppercase tracking-[0.18em] opacity-80">{t("added")}</p>
        <p className="mt-1 max-w-[16rem] text-lg font-semibold leading-tight">{lastAdded.name}</p>
        <p className="mt-1 text-sm font-bold tabular-nums">×{lastAdded.qty}</p>
      </div>
    </div>
  );
}
