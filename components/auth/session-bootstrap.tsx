"use client";

import * as React from "react";
import { api, refreshAccessToken, type ApiError } from "@/lib/api";
import { getKitchenSocket } from "@/lib/socket";
import { useAuthStore } from "@/store/auth-store";
import { useRestaurantStore } from "@/store/restaurant-store";

function isApiError(e: unknown): e is ApiError {
  return typeof e === "object" && e !== null && "status" in e;
}

function readJwtExpMs(token: string): number | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const padded = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof json.exp === "number" ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

function accessTokenExpiringSoon(token: string, withinMs = 2 * 60 * 1000): boolean {
  const exp = readJwtExpMs(token);
  if (!exp) return false;
  return exp - Date.now() < withinMs;
}

function accessTokenExpired(token: string): boolean {
  const exp = readJwtExpMs(token);
  if (!exp) return false;
  return exp - Date.now() <= 15_000;
}

async function whenHydrated(): Promise<void> {
  const p = useAuthStore.persist;
  if (!p || p.hasHydrated()) return;
  await new Promise<void>((resolve) => {
    const timeout = window.setTimeout(resolve, 2500);
    const unsub = p.onFinishHydration(() => {
      window.clearTimeout(timeout);
      unsub();
      resolve();
    });
  });
}

async function bootstrapSession(): Promise<void> {
  let { accessToken, refreshToken } = useAuthStore.getState();
  if (!accessToken && !refreshToken) return;

  if (!accessToken && refreshToken) {
    const attempt = await refreshAccessToken();
    if (!attempt.token) {
      if (attempt.fatal) useAuthStore.getState().signOut();
      return;
    }
    accessToken = attempt.token;
  }

  const current = useAuthStore.getState().accessToken;
  if (current && accessTokenExpiringSoon(current)) {
    const attempt = await refreshAccessToken();
    if (!attempt.token && attempt.fatal) {
      const still = useAuthStore.getState().accessToken;
      if (!still || accessTokenExpired(still)) {
        useAuthStore.getState().signOut();
        return;
      }
    }
  }

  if (!useAuthStore.getState().accessToken) return;

  try {
    const { user } = await api.auth.me();
    useAuthStore.getState().setUser(user);
  } catch (e) {
    if (!isApiError(e) || e.status !== 401) return;
    const attempt = await refreshAccessToken();
    if (attempt.token) {
      try {
        const { user } = await api.auth.me();
        useAuthStore.getState().setUser(user);
      } catch (err) {
        if (isApiError(err) && (err.status === 401 || err.status === 403)) {
          useAuthStore.getState().signOut();
        }
      }
      return;
    }
    if (attempt.fatal) useAuthStore.getState().signOut();
  }
}

function reconnectRealtime(): void {
  const { accessToken } = useAuthStore.getState();
  if (!accessToken) return;
  const restaurantId = useRestaurantStore.getState().activeRestaurantId;
  const socket = getKitchenSocket(restaurantId, accessToken);
  if (socket && !socket.connected) socket.connect();
}

let resumeInflight: Promise<void> | null = null;
let booted = false;

function resumeSession(): Promise<void> {
  if (resumeInflight) return resumeInflight;
  resumeInflight = (async () => {
    await whenHydrated();
    const state = useAuthStore.getState();
    if (booted && !state.accessToken) {
      await useAuthStore.persist.rehydrate();
    }
    booted = true;
    await bootstrapSession();
    reconnectRealtime();
  })().finally(() => {
    resumeInflight = null;
  });
  return resumeInflight;
}

/** Restores the session after the PWA is killed or thawed, and refreshes before the access token lapses. */
export function SessionBootstrap() {
  React.useEffect(() => {
    const kick = () => {
      void resumeSession();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") kick();
    };

    kick();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", kick);
    window.addEventListener("online", kick);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", kick);
      window.removeEventListener("online", kick);
    };
  }, []);

  return null;
}
