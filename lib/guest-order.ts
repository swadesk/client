export type GuestOrderSession = {
  restaurantId: string;
  tableCode: string;
  orderId: string;
  guestToken: string;
};

const KEY = "namasqr.guestOrder.v1";

export function readGuestOrder(): GuestOrderSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestOrderSession>;
    if (
      typeof parsed.restaurantId !== "string" ||
      typeof parsed.tableCode !== "string" ||
      typeof parsed.orderId !== "string" ||
      typeof parsed.guestToken !== "string" ||
      !parsed.guestToken
    ) {
      return null;
    }
    return {
      restaurantId: parsed.restaurantId,
      tableCode: parsed.tableCode,
      orderId: parsed.orderId,
      guestToken: parsed.guestToken,
    };
  } catch {
    return null;
  }
}

export function saveGuestOrder(session: GuestOrderSession) {
  window.localStorage.setItem(KEY, JSON.stringify(session));
}
