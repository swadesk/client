import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AuthUser } from "@/types/auth";
import { setApiAccessTokenGetter, setApiAccessTokenSetter } from "@/lib/api-access-token";
import { createDurableStateStorage } from "@/lib/durable-storage";
import { disconnectKitchenSocket } from "@/lib/socket";

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  setSession: (token: string, user: AuthUser, refreshToken?: string | null) => void;
  setAccessToken: (token: string) => void;
  setRefreshToken: (token: string | null) => void;
  setUser: (user: AuthUser) => void;
  signOut: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: (accessToken, user, refreshToken) =>
        set((state) => ({
          accessToken,
          user,
          refreshToken: refreshToken === undefined ? state.refreshToken : refreshToken,
        })),
      setAccessToken: (accessToken) => set({ accessToken }),
      setRefreshToken: (refreshToken) => set({ refreshToken }),
      setUser: (user) => set({ user }),
      signOut: () => {
        disconnectKitchenSocket();
        set({ accessToken: null, refreshToken: null, user: null });
      },
    }),
    {
      name: "qryte.auth",
      storage: createJSONStorage(createDurableStateStorage),
    },
  ),
);

setApiAccessTokenGetter(() => useAuthStore.getState().accessToken ?? null);
setApiAccessTokenSetter((token) => useAuthStore.getState().setAccessToken(token));
