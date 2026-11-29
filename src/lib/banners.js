// Afich yo ki vire nan gwo bànyè paj akèy la.
// Admin nan ka chanje yo nan Panèl admin → Bànyè. Si li poko chanje yo, sit la montre afich sa yo.
import newWeek from "../assets/banners/new-week.jpg";
import storeOpen from "../assets/banners/store-open.jpg";
import promo30 from "../assets/banners/promo-30.jpg";
import { UserError } from "./shared.js";

export const DEFAULT_BANNERS = [
  { id: "new-week", image: newWeek },
  { id: "store-open", image: storeOpen },
  { id: "promo-30", image: promo30 },
];

export const MAX_BANNERS = 6;

export function cleanBanners(list) {
  const items = (list || [])
    .filter((b) => typeof b.image === "string" && b.image)
    .slice(0, MAX_BANNERS)
    .map((b, i) => ({ id: String(b.id || `b${Date.now()}${i}`), image: b.image }));
  // Yon dokiman Firestore pa ka depase 1 MB
  const size = items.reduce((n, b) => n + b.image.length, 0);
  if (size > 900_000) throw new UserError("Afich yo twò lou. Retire youn oswa sèvi ak foto ki pi piti.");
  return items;
}
