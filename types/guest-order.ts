export type GuestOrderLine = {
  id: string;
  name: string;
  qty: number;
  priceCents: number;
  prepMinutes: number;
  addedAt: string;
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
