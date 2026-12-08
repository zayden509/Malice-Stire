// Afich yo ki vire nan gwo bànyè paj akèy la.
// Admin nan ka chanje yo nan Panèl admin → Bànyè. Si li poko chanje yo, sit la montre afich sa yo.
import brand from "../assets/banners/brand.jpg";
import heroic from "../assets/banners/heroic.jpg";
import howToBuy from "../assets/banners/kijan-achte.jpg";
import { UserError } from "./shared.js";

export const DEFAULT_BANNERS = [
  { id: "brand", image: brand },
  { id: "heroic", image: heroic },
  { id: "kijan-achte", image: howToBuy },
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
