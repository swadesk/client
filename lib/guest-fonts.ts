import { Noto_Sans_Devanagari, Noto_Sans_Oriya } from "next/font/google";

const guestDeva = Noto_Sans_Devanagari({
  weight: ["500", "600", "700"],
  subsets: ["devanagari"],
  variable: "--font-guest-deva",
  display: "swap",
});

const guestOriya = Noto_Sans_Oriya({
  weight: ["400", "500", "600", "700"],
  subsets: ["oriya"],
  variable: "--font-guest-oriya",
  display: "swap",
});

export const guestFontVars = `${guestDeva.variable} ${guestOriya.variable}`;
