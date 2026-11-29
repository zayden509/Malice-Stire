// Ti zouti ak règ ki pataje ant paj yo ak Firebase.

import { DEPOSIT_MAX, DEPOSIT_MIN, RESERVATION_MINUTES } from "../config.js";

export class UserError extends Error {}

// Kont yo: available → reserved (kliyan an gen 30 min pou l peye) → pending (peye, admin ap verifye) → sold

export const STATUS = {
  available: "available",
  reserved: "reserved",
  pending: "pending",
  sold: "sold",
};

export const LOGIN_TYPES = ["Facebook", "Google", "VK", "X (Twitter)", "Apple", "Huawei", "Guest/Imel"];

export const RANKS = ["Grandmaster", "Master", "Heroic", "Diamond", "Platinum", "Gold", "Silver", "Bronze"];

// Kouvèti sit la fè otomatikman: li parèt SÈLMAN sou kat kont lan (paj akèy), pa sou paj kont lan ni nan acha a
export const AUTO_COVER_ID = "cover-auto";

// Vrè foto kont lan (san kouvèti otomatik la)
export const realImages = (account) => (account?.autoCover ? (account.images || []).slice(1) : account?.images || []);

// Foto yon kont: premye a se kouvèti a (li parèt sou paj akèy la), tout yo parèt nan "Wè tout"
export const MAX_PHOTOS = 40;

export function cleanPhotos(list) {
  const photos = (list || []).filter((p) => p && typeof p.image === "string" && p.image).slice(0, MAX_PHOTOS);
  return photos.map((p, i) => ({ id: String(p.id || `p${Date.now().toString(36)}${i}`), image: p.image }));
}

// Done piblik yon kont (pa janm imel/modpas la)
export function cleanAccount(input) {
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
  };
  const title = String(input.title || "").trim().slice(0, 80);
  if (!title) throw new UserError("Mete yon tit pou kont lan.");
  const price = num(input.price);
  if (!price) throw new UserError("Mete pri kont lan.");
  const oldPrice = num(input.oldPrice);
  return {
    title,
    description: String(input.description || "").trim().slice(0, 1500),
    level: num(input.level),
    rank: RANKS.includes(input.rank) ? input.rank : "",
    region: String(input.region || "").trim().slice(0, 30),
    diamonds: num(input.diamonds),
    skins: String(input.skins || "").trim().slice(0, 400),
    loginType: LOGIN_TYPES.includes(input.loginType) ? input.loginType : LOGIN_TYPES[0],
    price,
    oldPrice: oldPrice > price ? oldPrice : 0,
    featured: !!input.featured,
    hot: !!input.hot,
    images: (Array.isArray(input.images) ? input.images : []).filter(Boolean).slice(0, 2),
    autoCover: !!input.autoCover,
    photoCount: num(input.photoCount),
  };
}

export function cleanSecret(input) {
  const login = String(input.login || "").trim().slice(0, 120);
  const password = String(input.password || "").slice(0, 120);
  if (!login || !password) throw new UserError("Mete imel (oswa idantifyan) ak modpas kont lan.");
  return { login, password, notes: String(input.notes || "").trim().slice(0, 500) };
}

export const reservationEnds = (account) => (account?.reservedAt || 0) + RESERVATION_MINUTES * 60_000;

// Yon kont rezève ki poko peye apre 30 minit vin disponib ankò
export const isReservationOver = (account, now = Date.now()) =>
  account?.status === STATUS.reserved && now > reservationEnds(account);

export const isBuyable = (account, now = Date.now()) =>
  account?.status === STATUS.available || isReservationOver(account, now);

// Menm fòmil ak refKeyFor nan firestore.rules
export const refKeyFor = (methodId, reference) =>
  `${methodId}_${String(reference).toUpperCase().replace(/[^A-Z0-9]/g, "")}`;

export function cleanDepositAmount(amount) {
  const n = Math.round(Number(amount));
  if (!Number.isFinite(n) || n < DEPOSIT_MIN || n > DEPOSIT_MAX) {
    throw new UserError(`Montan an dwe ant ${DEPOSIT_MIN} ak ${DEPOSIT_MAX.toLocaleString("fr-FR")}.`);
  }
  return n;
}

export function cleanOrderInput({ reference, senderPhone }) {
  const ref = String(reference || "").trim();
  if (ref.length < 3 || ref.length > 60 || !/[A-Za-z0-9]{3}/.test(ref.replace(/[^A-Za-z0-9]/g, ""))) {
    throw new UserError("Mete nimewo tranzaksyon an (ID peman an).");
  }
  const phone = String(senderPhone || "").replace(/[^\d+]/g, "").slice(0, 30);
  if (phone.replace(/\D/g, "").length < 8) throw new UserError("Mete nimewo telefòn ki voye kòb la.");
  return { reference: ref, senderPhone: phone };
}

export function cleanPayments(methods) {
  return (methods || [])
    .map((m, i) => ({
      id: String(m.id || `m${Date.now()}${i}`),
      name: String(m.name || "").trim().slice(0, 40),
      number: String(m.number || "").trim().slice(0, 60),
      holder: String(m.holder || "").trim().slice(0, 60),
      instructions: String(m.instructions || "").trim().slice(0, 400),
      active: m.active !== false,
    }))
    .filter((m) => m.name);
}

// Mwayen peman pa defo (admin nan ka chanje yo nan Panèl admin → Peman).
// MonCash rete etenn jiskaske gen yon nimewo.
export const DEFAULT_PAYMENTS = [
  { id: "natcash", name: "NatCash", number: "+509 4120 8725", holder: "uknow", instructions: "Voye kòb la sou nimewo a, epi kopye ID tranzaksyon an.", active: true },
  { id: "moncash", name: "MonCash", number: "", holder: "", instructions: "Voye kòb la sou nimewo a, epi kopye ID tranzaksyon an.", active: false },
];

export const sortNewest = (list) => [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
