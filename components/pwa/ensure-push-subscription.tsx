"use client";

import * as React from "react";
import { useAuthStore } from "@/store/auth-store";
import { useRestaurantStore } from "@/store/restaurant-store";
import {
  canSubscribeWebPush,
  getExistingPushSubscription,
  isPwaPushRuntimeEnabled,
  registerPushSubscriptionWithServer,
  subscribeWebPush,
} from "@/lib/web-push-client";

/**
 * If notification permission is already granted, make sure this device is
 * actually subscribed. The in-app sound dies as soon as the phone suspends
 * the PWA; Web Push is what rings while another app is in front.
 */
export function EnsurePushSubscription() {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const accessToken = useAuthStore((s) => s.accessToken);
  const restaurantId = useRestaurantStore((s) => s.activeRestaurantId);

  React.useEffect(() => {
    if (!userId || !accessToken) return;
    if (!isPwaPushRuntimeEnabled() || !canSubscribeWebPush()) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;

    let cancelled = false;

    const sync = async () => {
      try {
        const existing = await getExistingPushSubscription();
        const sub = existing ?? (await subscribeWebPush());
        if (!sub || cancelled) return;
        await registerPushSubscriptionWithServer({
          subscription: sub.toJSON(),
          restaurantId: restaurantId ?? null,
        });
      } catch {
        /* permission or network; the header button can retry */
      }
    };

    void sync();
    return () => {
      cancelled = true;
    };
  }, [accessToken, restaurantId, userId]);

  return null;
}
