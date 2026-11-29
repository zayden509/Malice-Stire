import { CURRENCY } from "../config.js";

export const money = (n) => `${Number(n || 0).toLocaleString("fr-FR")} ${CURRENCY}`;

export const discount = (price, oldPrice) => (oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0);

export function ago(ms) {
  if (!ms) return "";
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "kounye a";
  if (s < 3600) return `${Math.floor(s / 60)} min de sa`;
  if (s < 86400) return `${Math.floor(s / 3600)} è de sa`;
  return new Date(ms).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

// Koulè fiks pou chak kont ki pa gen foto
export function hueFor(id = "") {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h % 360;
}
