"use client";

import * as React from "react";
import { useSonner } from "sonner";
import type { ToastT } from "sonner";
import { clearAppBadge, showProminentAlert } from "@/lib/system-alert";
import { orderAlertPlayedRecently, playOrderAlert, playToastSound, unlockToastAudio } from "@/lib/toast-sound";

function extractText(node: unknown): string | null {
  if (node == null) return null;
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (typeof node === "function") {
    try {
      return extractText((node as () => unknown)());
    } catch {
      return null;
    }
  }
  return null;
}

function toastSummary(t: ToastT): string {
  const title = extractText(t.title);
  const desc = extractText(t.description);
  if (title && desc) return `${title} · ${desc}`;
  if (title) return title;
  if (desc) return desc;
  return "New activity";
}

function pageNeedsSystemAlert(): boolean {
  if (typeof document === "undefined") return false;
  return document.visibilityState === "hidden" || !document.hasFocus();
}

function notifyIfBackground(toast: ToastT): void {
  if (typeof window === "undefined") return;
  if (!pageNeedsSystemAlert()) return;
  const body = toastSummary(toast);
  void showProminentAlert({
    title: "NamasQr",
    body,
    url: "/orders",
    tag: `qryte-toast-${String(toast.id)}-${Date.now()}`,
  });
}

/**
 * Confirms beeps after Sonner updates the list (async `setTimeout` / `flushSync`) and drives
 * background system notifications. `installSonnerToastSound()` also calls `playToastSound` in the
 * same turn as `toast.success` / `error` / etc. so autoplay policy is satisfied; duplicate chimes
 * are suppressed briefly in `playToastSound`.
 */
export function ToastSoundBridge() {
  const { toasts } = useSonner();
  const typeByIdRef = React.useRef<Map<string | number, string>>(new Map());

  React.useEffect(() => {
    const unlock = () => unlockToastAudio();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);

    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string } | null;
      if (!data || data.type !== "qryte-alert") return;
      const hidden = document.visibilityState === "hidden" || !document.hasFocus();
      if (hidden) {
        playOrderAlert({ force: true });
        return;
      }
      if (orderAlertPlayedRecently()) return;
      playOrderAlert();
    };
    const onVisible = () => {
      unlockToastAudio();
      if (document.visibilityState === "visible") clearAppBadge();
    };
    navigator.serviceWorker?.addEventListener("message", onSwMessage);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      navigator.serviceWorker?.removeEventListener("message", onSwMessage);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  React.useEffect(() => {
    const map = typeByIdRef.current;
    const alive = new Set<string | number>();

    for (const t of toasts) {
      alive.add(t.id);
      const type = t.type ?? "normal";

      if (type === "loading") {
        map.set(t.id, type);
        continue;
      }

      const prev = map.get(t.id);
      const isNew = prev === undefined;
      const fromLoading = prev === "loading";

      if (isNew || fromLoading) {
        if (pageNeedsSystemAlert()) notifyIfBackground(t);
        else playToastSound(type);
      }

      map.set(t.id, type);
    }

    for (const id of [...map.keys()]) {
      if (!alive.has(id)) map.delete(id);
    }
  }, [toasts]);

  return null;
}
