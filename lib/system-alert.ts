import { playOrderAlert } from "@/lib/toast-sound";

const ICON = "/branding/namasqr-logo.png";

export type ProminentAlert = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

type LoudNotificationOptions = NotificationOptions & {
  renotify?: boolean;
  vibrate?: number[];
};

/**
 * System notification (sound, vibration, lock screen) plus the in-app siren.
 * Page-level `new Notification` is easy for Android/iOS to drop once the PWA
 * is backgrounded; `registration.showNotification` uses the same path as push.
 */
export async function showProminentAlert(alert: ProminentAlert): Promise<void> {
  const hidden =
    typeof document !== "undefined" &&
    (document.visibilityState === "hidden" || !document.hasFocus());
  playOrderAlert(hidden ? { force: true } : undefined);
  bumpAppBadge();

  if (typeof window === "undefined") return;
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const tag = alert.tag || `qryte-${Date.now()}`;
  const options: LoudNotificationOptions = {
    body: alert.body.slice(0, 240),
    icon: ICON,
    badge: ICON,
    tag,
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [300, 90, 300, 90, 300, 90, 480],
    data: { url: alert.url || "/orders" },
  };

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(alert.title, options);
        return;
      }
    }
  } catch {
    /* fall through to the page Notification */
  }

  try {
    new Notification(alert.title, options);
  } catch {
    try {
      new Notification(alert.title, { body: options.body, tag, icon: ICON });
    } catch {
      /* ignore */
    }
  }
}

function bumpAppBadge(): void {
  const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void> };
  if (typeof nav.setAppBadge !== "function") return;
  void nav.setAppBadge(1).catch(() => undefined);
}

export function clearAppBadge(): void {
  if (typeof navigator === "undefined") return;
  const nav = navigator as Navigator & { clearAppBadge?: () => Promise<void> };
  if (typeof nav.clearAppBadge !== "function") return;
  void nav.clearAppBadge().catch(() => undefined);
}
