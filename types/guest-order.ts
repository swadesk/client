export type GuestOrderLine = {
  id: string;
  /** Menu item id. Present so a guest can put this line back in the cart. */
  itemId?: string;
  name: string;
  qty: number;
  priceCents: number;
  prepMinutes: number;
  addedAt: string;
  /** Kitchen round this line belongs to. */
  kitchenBatchId?: string;
};

export type GuestOrderView = {
  orderId: string;
  status: string;
  fulfilled: boolean;
  createdAt: string;
  tableLabel: string;
  subtotalCents: number;
  discountCents: number;
  couponDiscountCents: number;
  loyaltyDiscountCents: number;
  totalCents: number;
  /** Server says the latest round can still be changed. */
  canAmend?: boolean;
  /** ISO time when the change window closes. */
  amendUntil?: string | null;
  /** Latest kitchen round. Only lines with this id are editable. */
  amendBatchId?: string | null;
  items: GuestOrderLine[];
  waiter: {
    id: string;
    name: string;
    photoUrl?: string | null;
    ratingAvg: number | null;
    ratingCount: number;
  } | null;
  feedback: {
    staffStars: number | null;
    foodStars: number | null;
    hotelStars: number | null;
    comment: string | null;
  } | null;
};

export type LoyaltyPreview = {
  validPhone: boolean;
  eligible: boolean;
  discountCents: number;
  visitNumber: number;
  sameVisit: boolean;
  message: string;
};
