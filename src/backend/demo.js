// VÈSYON APÈSI: sit la mache san Firebase, ak kont egzanp. Tout done yo sere nan navigatè a
// (localStorage), kidonk yo pa pataje ak lòt moun. Admin: admin@malice.store / admin123.
// Menm fonksyon ak firebase.js (npm run build:preview).
import { cleanBanners } from "../lib/banners.js";
import heroicCover from "../assets/demo/heroic75-cover.jpg";
import heroicProfile from "../assets/demo/heroic75-pwofil.jpg";
import {
  UserError, STATUS, DEFAULT_PAYMENTS, AUTO_COVER_ID, cleanAccount, cleanPhotos, cleanSecret, cleanOrderInput, cleanPayments, cleanDepositAmount,
  isBuyable, refKeyFor, sortNewest,
} from "../lib/shared.js";

// Kad apèsi a bloke fenèt konfimasyon yo (confirm/prompt): nan apèsi a, yo aksepte otomatikman
window.confirm = () => true;
window.prompt = (_message, fallback = "") => fallback;

export const DEMO_ADMIN = "admin@malice.store";
const KEY = "malice-preview-v9";
const TAKEN = "Yon lòt moun fenk rezève kont sa a. Chwazi yon lòt kont.";
const EXPIRED = "Tan rezèvasyon an fini e yon lòt moun pran kont lan. Chwazi yon lòt kont.";
const USED_REF = "ID tranzaksyon sa a deja itilize. Tcheke l epi eseye ankò.";
const WALLET = { id: "wallet", name: "Balans Wallet" };

const SEED = [
  ["Grandmaster · Evo M1014 Max + Cobra", 78, "Grandmaster", 1200, "M1014 Evo Max, Bundle Cobra, 6 emote rare", 8500, 10500, true, true],
  ["Heroic · Elite Pass Saison 1 a 20", 71, "Heroic", 450, "Tout Elite Pass depi S1, Hip Hop Bundle", 6200, 7000, true, true],
  ["Kont Rare · Sakura + Criminal Rouj", 65, "Diamond", 300, "Sakura, Criminal Rouj, AK Dragon Evo", 12000, 0, true, false],
  ["Kont Bon Mache · Nivo 55", 55, "Platinum", 80, "3 bundle, 5 skin zam", 1500, 2000, false, true],
  ["Diamond IV · MP40 Evo + Thompson Evo", 68, "Diamond", 600, "MP40 Evo, Thompson Evo, 12 bundle", 4800, 5300, false, false],
  ["Heroic · 40 Pèsonaj debloke", 74, "Heroic", 900, "40 pèsonaj, Alok, Chrono, Skyler", 7300, 0, false, false],
  ["Kont Gold · Starter", 42, "Gold", 50, "2 bundle", 900, 1200, false, true],
  ["Grandmaster · Woodpecker Evo Max", 80, "Grandmaster", 2000, "Woodpecker Evo, Scar Megalodon, 30 bundle", 15000, 17500, false, false],
];

// Foto egzanp pou apèsi a (desen SVG ki imite yon ekran Free Fire)
const PHOTO_LABELS = [
  ["PWOFIL", "Nivo ak rang"], ["SKIN ZAM", "M1014 Evo Max"], ["BUNDLE", "Cobra Bundle"], ["PÈSONAJ", "Alok · Chrono · Skyler"],
  ["EMOTE", "6 emote rare"], ["VEYIKIL", "Skin moto ak machin"], ["SAK", "Sak Elite"], ["PARACHIT", "Parachit Evo"],
  ["BAN", "Pa gen ban sou kont lan"], ["DIAMOND", "Diamond ki rete"], ["ELITE PASS", "Saison 1 a 20"], ["ISTORIK", "Match Grandmaster"],
];
function demoPhoto(k, hue) {
  const [title, sub] = PHOTO_LABELS[k % PHOTO_LABELS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,22%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360},80%,10%)"/></linearGradient>
<radialGradient id="r" cx=".75" cy=".2" r=".7"><stop offset="0" stop-color="hsl(${(hue + 30) % 360},90%,55%)" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
<rect width="800" height="600" fill="url(#g)"/><rect width="800" height="600" fill="url(#r)"/>
<rect x="40" y="40" width="720" height="520" rx="28" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="3"/>
<text x="70" y="110" font-family="Arial Black,Arial" font-size="26" fill="#fff" fill-opacity=".6">FOTO ${k + 1}</text>
<text x="70" y="330" font-family="Arial Black,Arial" font-size="76" fill="#fff">${title}</text>
<text x="72" y="390" font-family="Arial" font-weight="bold" font-size="34" fill="#fff" fill-opacity=".8">${sub}</text>
<text x="70" y="520" font-family="Arial" font-size="22" fill="#fff" fill-opacity=".5">Foto egzanp · Malice Store</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function seed() {
  const now = Date.now();
  const accounts = SEED.map(([title, level, rank, diamonds, skins, price, oldPrice, featured, hot], i) => ({
    ...cleanAccount({ title, level, rank, diamonds, skins, price, oldPrice, featured, hot, region: "Ameriken", loginType: i % 2 ? "Google" : "Facebook" }),
    description: "Kont an bon eta, pa gen ban. Apre w achte l, chanje modpas la epi mete pwòp imel ou.",
    id: `acc${i + 1}`,
    status: STATUS.available,
    reservedBy: null,
    orderId: null,
    reservedAt: null,
    createdAt: now - i * 3600_000,
  }));
  // Kont egzanp ak vrè foto: kouvèti Malice + ekran pwofil la
  const heroic = {
    ...cleanAccount({
      title: "Heroic Nv.75 · Skin Cyber Ninja", level: 75, rank: "Heroic", diamonds: 6, region: "Ameriken", loginType: "Facebook",
      skins: "Skin Cyber Ninja, Emblèm Heroic 128, 14 339 like", price: 15600, oldPrice: 17000, featured: true, hot: true,
    }),
    description: "Kont Nv.75, rang Heroic. Foto 1: kouvèti Malice Store. Foto 2: ekran pwofil la nan jwèt la.",
    id: "heroic75", status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null, createdAt: now + 1000,
    images: [heroicCover, heroicProfile], autoCover: true, photoCount: 1,
  };
  accounts.unshift(heroic);

  // 3 premye kont yo gen anpil foto pou montre "Wè tout"
  const photos = {};
  photos.heroic75 = [
    { id: AUTO_COVER_ID, image: heroicCover, order: 0 },
    { id: "h2", image: heroicProfile, order: 1 },
  ];
  accounts.slice(1, 4).forEach((a, i) => {
    const count = [12, 9, 7][i];
    photos[a.id] = Array.from({ length: count }, (_, k) => ({ id: `${a.id}p${k}`, image: demoPhoto(k, (i * 110 + k * 25) % 360), order: k }));
    a.images = [photos[a.id][0].image];
    a.photoCount = count;
  });
  return {
    accounts,
    photos,
    secrets: Object.fromEntries(accounts.map((a, i) => [a.id, { login: `kont${i + 1}@gmail.com`, password: `FF-${a.price}-x9`, notes: "" }])),
    orders: [],
    deposits: [],
    proofs: {},
    refs: {},
    users: [{ uid: "u-admin", email: DEMO_ADMIN, name: "Admin", password: "admin123", balance: 0 }],
    session: null,
    payments: DEFAULT_PAYMENTS.map((m) => ({ ...m, number: m.id === "moncash" ? "+509 3700 0000" : "+509 4400 0000", holder: "Malice Store" })),
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* navigatè a bloke localStorage */
  }
  return seed();
}

let state = load();
const listeners = new Set();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* plas fini oswa bloke: n ap kontinye an memwa */
  }
  listeners.forEach((fn) => fn());
}

window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    state = load();
    listeners.forEach((fn) => fn());
  }
});

// Kopi pou React wè chanjman yo
const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
function watch(compute, cb) {
  const run = () => cb(clone(compute()));
  listeners.add(run);
  queueMicrotask(run);
  return () => listeners.delete(run);
}

const delay = () => new Promise((r) => setTimeout(r, 300));
const newId = () => Math.random().toString(36).slice(2, 10);
const me = () => state.users.find((u) => u.uid === state.session) || null;
const account = (id) => state.accounts.find((a) => a.id === id);
const order = (id) => state.orders.find((o) => o.id === id);
function requireUser() {
  const u = me();
  if (!u) throw new UserError("Konekte anvan w achte.");
  return u;
}
function requireAdmin() {
  if (me()?.email !== DEMO_ADMIN) throw new UserError("Se admin sèlman ki ka fè sa.");
}
function claimRef(methodId, reference, uid) {
  const key = refKeyFor(methodId, reference);
  if (state.refs[key]) throw new UserError(USED_REF);
  state.refs[key] = uid;
  return key;
}
function method(methodId) {
  const m = state.payments.find((x) => x.id === methodId && x.active !== false);
  if (!m) throw new UserError("Chwazi yon mwayen peman.");
  return m;
}

export function resetPreview() {
  state = seed();
  save();
}

/* ---------------- Kont itilizatè ---------------- */

export const onUser = (cb) =>
  watch(() => {
    const u = me();
    return u && { uid: u.uid, email: u.email, name: u.name, isAdmin: u.email === DEMO_ADMIN };
  }, cb);

export const watchProfile = (uid, cb) => watch(() => {
  const u = state.users.find((x) => x.uid === uid);
  return u && { email: u.email, name: u.name, balance: u.balance };
}, cb);

export async function signIn(email, password) {
  await delay();
  const u = state.users.find((x) => x.email === email.trim().toLowerCase());
  if (!u || u.password !== password) throw new UserError("Imel oswa modpas la pa bon.");
  state.session = u.uid;
  save();
}

export async function signUp(name, email, password) {
  await delay();
  const mail = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(mail)) throw new UserError("Imel la pa bon.");
  if (password.length < 6) throw new UserError("Modpas la twò kout (6 karaktè omwen).");
  if (state.users.some((u) => u.email === mail)) throw new UserError("Imel sa a deja gen yon kont. Konekte pito.");
  const u = { uid: `u-${newId()}`, email: mail, name: name.trim() || mail.split("@")[0], password, balance: 0 };
  state.users.push(u);
  state.session = u.uid;
  save();
}

export async function signInWithGoogle() {
  throw new UserError("Nan vèsyon apèsi a, kreye yon kont ak imel pito. Google ap mache sou vrè sit la.");
}

export async function resetPassword() {
  throw new UserError("Nan vèsyon apèsi a, pa gen imel ki voye. Kreye yon nouvo kont pito.");
}

export async function signOut() {
  state.session = null;
  save();
}

/* ---------------- Kont Free Fire ---------------- */

export const watchListedAccounts = (cb) => watch(() => sortNewest(state.accounts.filter((a) => isBuyable(a))), cb);
export const watchAccount = (id, cb) => watch(() => account(id) || null, cb);
export const watchAccountPhotos = (id, cb) => watch(() => state.photos?.[id] || [], cb);
export async function getAccountPhotos(id) {
  return clone(state.photos?.[id] || []);
}
export const watchPayments = (cb) => watch(() => state.payments, cb);
export const watchBanners = (cb) => watch(() => state.banners ?? null, cb);

export async function saveBanners(items) {
  await delay();
  requireAdmin();
  state.banners = cleanBanners(items);
  save();
}

/* ---------------- Acha ---------------- */

export async function reserveAccount(accountId) {
  await delay();
  const u = requireUser();
  const acc = account(accountId);
  if (!acc) throw new UserError("Kont sa a pa egziste ankò.");
  if (acc.status === STATUS.reserved && acc.reservedBy === u.uid && !isBuyable(acc)) return acc.orderId;
  if (!isBuyable(acc)) throw new UserError(TAKEN);
  const o = {
    id: `o-${newId()}`, uid: u.uid, email: u.email, accountId, accountTitle: acc.title, accountImage: acc.images?.[0] || "",
    price: acc.price, status: "awaiting_payment", createdAt: Date.now(),
  };
  state.orders.push(o);
  Object.assign(acc, { status: STATUS.reserved, reservedBy: u.uid, orderId: o.id, reservedAt: Date.now() });
  save();
  return o.id;
}

export const watchOrder = (id, cb) => watch(() => {
  const o = order(id);
  return o && o.uid === me()?.uid ? o : null;
}, cb);

function payable(orderId, uid) {
  const o = order(orderId);
  if (!o || o.uid !== uid || o.status !== "awaiting_payment") throw new UserError("Kòmand sa a pa ka peye ankò.");
  const acc = account(o.accountId);
  if (acc?.orderId !== orderId || acc?.status !== STATUS.reserved) throw new UserError(EXPIRED);
  return [o, acc];
}

export async function payOrder({ orderId, methodId, reference, senderPhone, proof }) {
  await delay();
  const u = requireUser();
  const clean = cleanOrderInput({ reference, senderPhone });
  if (!proof) throw new UserError("Ajoute foto ekran peman an.");
  const m = method(methodId);
  const [o, acc] = payable(orderId, u.uid);
  const refKey = claimRef(m.id, clean.reference, u.uid);
  state.proofs[`order_${orderId}`] = proof;
  Object.assign(o, { status: "pending", methodId: m.id, methodName: m.name, ...clean, refKey, paidAt: Date.now() });
  acc.status = STATUS.pending;
  save();
}

export async function payWithWallet(orderId) {
  await delay();
  const u = requireUser();
  const [o, acc] = payable(orderId, u.uid);
  if (u.balance < o.price) throw new UserError("Balans ou pa ase. Mete kòb sou Wallet ou anvan.");
  u.balance -= o.price;
  Object.assign(o, { status: "pending", methodId: WALLET.id, methodName: WALLET.name, paidAt: Date.now() });
  acc.status = STATUS.pending;
  save();
}

export const watchMyOrders = (uid, cb) => watch(() => sortNewest(state.orders.filter((o) => o.uid === uid)), cb);

export async function cancelOrder(orderId) {
  await delay();
  const o = order(orderId);
  if (!o || o.uid !== me()?.uid || o.status !== "awaiting_payment") throw new UserError("Ou pa ka anile kòmand sa a ankò.");
  Object.assign(o, { status: "cancelled", cancelledAt: Date.now() });
  const acc = account(o.accountId);
  if (acc?.orderId === orderId && acc.status === STATUS.reserved) {
    Object.assign(acc, { status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null });
  }
  save();
}

/* ---------------- Wallet ---------------- */

export async function requestDeposit({ amount, methodId, reference, senderPhone, proof }) {
  await delay();
  const u = requireUser();
  const value = cleanDepositAmount(amount);
  const clean = cleanOrderInput({ reference, senderPhone });
  if (!proof) throw new UserError("Ajoute foto ekran peman an.");
  const m = method(methodId);
  const refKey = claimRef(m.id, clean.reference, u.uid);
  const id = `d-${newId()}`;
  state.proofs[`deposit_${id}`] = proof;
  state.deposits.push({ id, uid: u.uid, email: u.email, amount: value, methodId: m.id, methodName: m.name, ...clean, refKey, status: "pending", createdAt: Date.now() });
  save();
}

export const watchMyDeposits = (uid, cb) => watch(() => sortNewest(state.deposits.filter((d) => d.uid === uid)), cb);

/* ---------------- Admin ---------------- */

export const watchAllAccounts = (cb) => watch(() => sortNewest(state.accounts), cb);
export const watchAllOrders = (cb) => watch(() => sortNewest(state.orders), cb);
export const watchAllDeposits = (cb) => watch(() => sortNewest(state.deposits), cb);

export async function getProof(kind, id) {
  requireAdmin();
  return state.proofs[`${kind === "deposit" ? "deposit" : "order"}_${id}`] || "";
}

export async function getSecret(id) {
  requireAdmin();
  return state.secrets[id] || { login: "", password: "", notes: "" };
}

export async function saveAccount({ id, data, secret, photos }) {
  await delay();
  requireAdmin();
  const list = cleanPhotos(photos);
  const pub = cleanAccount({ ...data, images: list.slice(0, 1).map((p) => p.image), photoCount: list.length });
  const sec = cleanSecret(secret);
  if (id) Object.assign(account(id), pub);
  else {
    id = `a-${newId()}`;
    state.accounts.push({ ...pub, id, status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null, createdAt: Date.now() });
  }
  state.secrets[id] = sec;
  state.photos = { ...(state.photos || {}), [id]: list.map((p, order) => ({ ...p, order })) };
  save();
}

export async function deleteAccount(id) {
  await delay();
  requireAdmin();
  if (account(id)?.status === STATUS.pending) throw new UserError("Kont sa a gen yon kòmand ki peye. Valide oswa rejte kòmand lan anvan.");
  state.accounts = state.accounts.filter((a) => a.id !== id);
  delete state.secrets[id];
  if (state.photos) delete state.photos[id];
  save();
}

export async function validateOrder(orderId) {
  await delay();
  requireAdmin();
  const o = order(orderId);
  if (!o || o.status !== "pending") throw new UserError("Kòmand sa a pa an atant ankò.");
  const acc = account(o.accountId);
  if (!acc || acc.orderId !== orderId) throw new UserError("Kont lan pa rezève pou kòmand sa a.");
  const s = state.secrets[acc.id];
  if (!s) throw new UserError("Kont lan pa gen imel/modpas. Modifye kont lan pou w ajoute yo.");
  Object.assign(o, { status: "validated", validatedAt: Date.now(), credentials: { ...s, loginType: acc.loginType } });
  Object.assign(acc, { status: STATUS.sold, soldAt: Date.now(), soldTo: o.uid });
  save();
}

export async function rejectOrder(orderId, reason) {
  await delay();
  requireAdmin();
  const o = order(orderId);
  if (!o || o.status !== "pending") throw new UserError("Kòmand sa a pa an atant ankò.");
  const refund = o.methodId === WALLET.id;
  Object.assign(o, { status: "rejected", rejectedAt: Date.now(), reason: String(reason || "").slice(0, 300), refunded: refund });
  if (refund) state.users.find((u) => u.uid === o.uid).balance += o.price;
  const acc = account(o.accountId);
  if (acc?.orderId === orderId) Object.assign(acc, { status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null });
  save();
}

export async function approveDeposit(id) {
  await delay();
  requireAdmin();
  const d = state.deposits.find((x) => x.id === id);
  if (!d || d.status !== "pending") throw new UserError("Depo sa a pa an atant ankò.");
  d.status = "approved";
  d.decidedAt = Date.now();
  state.users.find((u) => u.uid === d.uid).balance += d.amount;
  save();
}

export async function rejectDeposit(id, reason) {
  await delay();
  requireAdmin();
  const d = state.deposits.find((x) => x.id === id);
  if (!d || d.status !== "pending") throw new UserError("Depo sa a pa an atant ankò.");
  Object.assign(d, { status: "rejected", decidedAt: Date.now(), reason: String(reason || "").slice(0, 300) });
  save();
}

export async function savePayments(methods) {
  await delay();
  requireAdmin();
  state.payments = cleanPayments(methods);
  save();
}

/* ---------------- Asistan (apèsi) ---------------- */

// Nan apèsi a pa gen vrè AI: kèk repons egzanp pou montre kijan chat la ye.
export async function askAssistant(messages, image) {
  await new Promise((r) => setTimeout(r, 1100));
  const q = messages[messages.length - 1].content.toLowerCase();
  const list = sortNewest(state.accounts.filter((a) => isBuyable(a))).sort((a, b) => a.price - b.price);
  const cards = (arr) => arr.map((a) => ({ type: "account", id: a.id }));
  if (image) {
    return { reply: "📷 Mwen wè resi a (egzanp):\n- ID tranzaksyon: **8841203556**\n- Montan: **5 000 HTG**\n- Voye bay: **+509 3700 0000**\n\nKopye ID a sou paj peman an. Se admin nan ki ap konfime peman an.", actions: [] };
  }
  const budget = Number((q.match(/\d[\d\s.]*/) || [""])[0].replace(/[\s.]/g, ""));
  if (budget > 0) {
    const fit = list.filter((a) => a.price <= budget).slice(-3).reverse();
    return fit.length
      ? { reply: `Ak **${budget.toLocaleString("fr-FR")} HTG**, men ${fit.length} kont ki pi bon yo 👇`, actions: cards(fit) }
      : { reply: `Pa gen kont pou ${budget.toLocaleString("fr-FR")} HTG kounye a 😕 Pi bon mache a se sa a:`, actions: cards(list.slice(0, 1)) };
  }
  const rank = ["grandmaster", "heroic", "diamond", "platinum", "gold"].find((r) => q.includes(r));
  if (rank) {
    const fit = list.filter((a) => a.rank.toLowerCase() === rank).slice(0, 3);
    if (fit.length) return { reply: `🔥 Men kont **${fit[0].rank}** ki disponib yo:`, actions: cards(fit) };
  }
  if (/k[oò]mand/.test(q)) {
    const me = state.users.find((u) => u.uid === state.session);
    if (!me) return { reply: "Konekte pou m ka wè kòmand ou yo 🔐", actions: [] };
    const mine = sortNewest(state.orders.filter((o) => o.uid === me.uid));
    if (!mine.length) return { reply: "Ou poko gen okenn kòmand. Vle m montre w kèk kont?", actions: [] };
    const o = mine[0];
    const st = { awaiting_payment: "ap tann peman", pending: "an verifikasyon", validated: "valide ✅", rejected: "rejte", cancelled: "anile" }[o.status];
    return { reply: `Dènye kòmand ou a: **${o.accountTitle}** (${o.price.toLocaleString("fr-FR")} HTG) — li **${st}**.`, actions: [{ type: "page", page: "komand", label: "Wè Kòmand mwen" }] };
  }
  if (/wallet|balans|k[oò]b/.test(q)) {
    const me = state.users.find((u) => u.uid === state.session);
    if (!me) return { reply: "Konekte pou m ka wè balans Wallet ou 🔐", actions: [] };
    return { reply: `👛 Balans Wallet ou: **${(me.balance || 0).toLocaleString("fr-FR")} HTG**.`, actions: [{ type: "page", page: "wallet", label: "Mete kòb sou Wallet" }] };
  }
  if (/peye|moncash|natcash|peman/.test(q)) {
    return { reply: "💳 2 fason pou peye:\n1. **MonCash / NatCash**: voye kòb la sou nimewo ki sou paj peman an, epi mete ID tranzaksyon an ak yon foto resi a.\n2. **Wallet**: peye an yon klik ak balans ou.\n\nKont lan rezève pou ou pandan 30 minit pou w peye.", actions: [{ type: "page", page: "faq", label: "Wè tout kesyon yo" }] };
  }
  return { reply: "Mwen se Malice AI (vèsyon apèsi) 🤖 Eseye: \"Mwen gen 5000 HTG\", \"Montre m kont Heroic yo\", \"Kòmand mwen\" oswa voye yon foto resi. Sou vrè sit la, se yon AI ki konprann nenpòt kesyon.", actions: [] };
}

// Apèsi: pa gen vrè AI; repons egzanp (sa AI a te li sou ekran pwofil Heroic Nv.75 la)
export async function analyzeAccountPhoto() {
  requireAdmin();
  await new Promise((r) => setTimeout(r, 1200));
  return { isProfile: true, level: 75, rank: "Heroic", diamonds: 6, likes: 14339, nickname: "BRADAL", contact: "kont sa pou vann 120$ nimero 3396n4505", demo: true };
}
