// MÒD DEMO: sit la mache san Firebase. Tout done yo sere nan navigatè a (localStorage),
// kidonk yo pa pataje ak lòt moun. Pou teste panèl admin lan, konekte ak admin@malice.store.
// Menm fonksyon ak firebase.js.
import {
  UserError, STATUS, DEFAULT_PAYMENTS, cleanAccount, cleanSecret, cleanOrderInput, cleanPayments, sortNewest,
} from "../lib/shared.js";

export const DEMO_ADMIN = "admin@malice.store";
const KEY = "malice-demo-v1";
const TAKEN = "Yon lòt moun fenk achte kont sa a. Chwazi yon lòt kont.";

const SEED = [
  { title: "Kont Grandmaster · Evo Gun M1014 Max", level: 78, rank: "Grandmaster", region: "Ameriken", diamonds: 1200, skins: "M1014 Evo Max, Bundle Cobra, 6 Emote rare", loginType: "Facebook", price: 8500, oldPrice: 10500, featured: true, hot: true },
  { title: "Heroic · Elite Pass Saison 1 a 20", level: 71, rank: "Heroic", region: "Ameriken", diamonds: 450, skins: "Tout Elite Pass depi S1, Hip Hop Bundle", loginType: "Google", price: 6200, oldPrice: 7000, featured: true, hot: true },
  { title: "Kont Rare · Sakura Bundle + Criminal Rouj", level: 65, rank: "Diamond", region: "Ameriken", diamonds: 300, skins: "Sakura, Criminal Rouj, AK Dragon Evo", loginType: "Facebook", price: 12000, oldPrice: 0, featured: true, hot: false },
  { title: "Kont Bon Mache · Nivo 55", level: 55, rank: "Platinum", region: "Ameriken", diamonds: 80, skins: "3 bundle, 5 skin zam", loginType: "Google", price: 1500, oldPrice: 2000, hot: true },
  { title: "Diamond IV · MP40 Evo + Thompson Evo", level: 68, rank: "Diamond", region: "Brezil", diamonds: 600, skins: "MP40 Evo, Thompson Evo, 12 bundle", loginType: "VK", price: 4800, oldPrice: 5300 },
  { title: "Heroic · 40 Pèsonaj debloke", level: 74, rank: "Heroic", region: "Ameriken", diamonds: 900, skins: "40 pèsonaj, Alok, Chrono, Skyler", loginType: "Facebook", price: 7300, oldPrice: 0 },
  { title: "Kont Gold · Starter", level: 42, rank: "Gold", region: "Ameriken", diamonds: 50, skins: "2 bundle", loginType: "Guest/Imel", price: 900, oldPrice: 1200, hot: true },
  { title: "Grandmaster · Woodpecker Evo Max", level: 80, rank: "Grandmaster", region: "Ameriken", diamonds: 2000, skins: "Woodpecker Evo, Scar Megalodon, 30 bundle", loginType: "Google", price: 15000, oldPrice: 17500 },
];

function seed() {
  const now = Date.now();
  const accounts = SEED.map((a, i) => ({
    ...cleanAccount(a),
    id: `demo${i + 1}`,
    status: STATUS.available,
    reservedBy: null,
    orderId: null,
    createdAt: now - i * 3600_000,
    description: "Kont sa a an bon eta, pa gen ban. Apre w achte l, chanje modpas la epi konekte nouvo imel ou.",
  }));
  const secrets = Object.fromEntries(
    accounts.map((a) => [a.id, { login: `kont.${a.id}@example.com`, password: `Demo-${a.id}-2026`, notes: "" }]),
  );
  return {
    accounts,
    secrets,
    orders: [],
    users: [{ uid: "u-admin", email: DEMO_ADMIN, name: "Admin", password: "admin123" }],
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

function watch(compute, cb) {
  const run = () => cb(compute());
  listeners.add(run);
  queueMicrotask(run);
  return () => listeners.delete(run);
}

const delay = () => new Promise((r) => setTimeout(r, 250));
const newId = () => Math.random().toString(36).slice(2, 10);
const me = () => state.users.find((u) => u.uid === state.session) || null;
const publicUser = (u) => u && { uid: u.uid, email: u.email, name: u.name, isAdmin: u.email === DEMO_ADMIN };
function requireAdmin() {
  if (!me() || me().email !== DEMO_ADMIN) throw new UserError("Se admin sèlman ki ka fè sa.");
}

export function resetDemo() {
  state = seed();
  save();
}

/* ---------------- Kont itilizatè ---------------- */

export const onUser = (cb) => watch(() => publicUser(me()), cb);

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
  const u = { uid: `u-${newId()}`, email: mail, name: name.trim() || mail.split("@")[0], password };
  state.users.push(u);
  state.session = u.uid;
  save();
}

export async function resetPassword() {
  await delay();
  throw new UserError("Nan mòd demo a, pa gen imel ki voye. Kreye yon nouvo kont pito.");
}

export async function signOut() {
  state.session = null;
  save();
}

/* ---------------- Kont Free Fire ---------------- */

export const watchAvailableAccounts = (cb) =>
  watch(() => sortNewest(state.accounts.filter((a) => a.status === STATUS.available)), cb);

export const watchAccount = (id, cb) => watch(() => state.accounts.find((a) => a.id === id) || null, cb);

export const watchPayments = (cb) => watch(() => state.payments, cb);

/* ---------------- Kòmand ---------------- */

export async function placeOrder({ accountId, methodId, reference, senderPhone }) {
  await delay();
  const user = me();
  if (!user) throw new UserError("Konekte anvan w achte.");
  const clean = cleanOrderInput({ reference, senderPhone });
  const method = state.payments.find((m) => m.id === methodId && m.active !== false);
  if (!method) throw new UserError("Chwazi yon mwayen peman.");
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc || acc.status !== STATUS.available) throw new UserError(TAKEN);
  const order = {
    id: `o-${newId()}`,
    uid: user.uid,
    email: user.email,
    accountId,
    accountTitle: acc.title,
    accountImage: acc.images?.[0] || "",
    price: acc.price,
    methodId: method.id,
    methodName: method.name,
    ...clean,
    status: "pending",
    createdAt: Date.now(),
  };
  state.orders.push(order);
  Object.assign(acc, { status: STATUS.reserved, reservedBy: user.uid, orderId: order.id, reservedAt: Date.now() });
  save();
  return order.id;
}

export const watchMyOrders = (uid, cb) => watch(() => sortNewest(state.orders.filter((o) => o.uid === uid)), cb);

export async function cancelOrder(orderId) {
  await delay();
  const o = state.orders.find((x) => x.id === orderId && x.uid === me()?.uid);
  if (!o || o.status !== "pending") throw new UserError("Ou pa ka anile kòmand sa a ankò.");
  o.status = "cancelled";
  o.cancelledAt = Date.now();
  const acc = state.accounts.find((a) => a.id === o.accountId);
  if (acc?.orderId === orderId) Object.assign(acc, { status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null });
  save();
}

/* ---------------- Admin ---------------- */

export const watchAllAccounts = (cb) => watch(() => sortNewest(state.accounts), cb);
export const watchAllOrders = (cb) => watch(() => sortNewest(state.orders), cb);

export async function getSecret(id) {
  requireAdmin();
  return state.secrets[id] || { login: "", password: "", notes: "" };
}

export async function saveAccount({ id, data, secret }) {
  await delay();
  requireAdmin();
  const pub = cleanAccount(data);
  const sec = cleanSecret(secret);
  if (id) {
    Object.assign(state.accounts.find((a) => a.id === id), pub);
  } else {
    id = `a-${newId()}`;
    state.accounts.push({ ...pub, id, status: STATUS.available, reservedBy: null, orderId: null, createdAt: Date.now() });
  }
  state.secrets[id] = sec;
  save();
}

export async function deleteAccount(id) {
  await delay();
  requireAdmin();
  const acc = state.accounts.find((a) => a.id === id);
  if (acc?.status === STATUS.reserved) throw new UserError("Kont sa a gen yon kòmand an atant. Valide oswa rejte kòmand lan anvan.");
  state.accounts = state.accounts.filter((a) => a.id !== id);
  delete state.secrets[id];
  save();
}

export async function validateOrder(orderId) {
  await delay();
  requireAdmin();
  const o = state.orders.find((x) => x.id === orderId);
  if (!o || o.status !== "pending") throw new UserError("Kòmand sa a pa an atant ankò.");
  const acc = state.accounts.find((a) => a.id === o.accountId);
  if (!acc) throw new UserError("Kont lan pa egziste ankò.");
  const s = state.secrets[acc.id];
  if (!s) throw new UserError("Kont lan pa gen imel/modpas. Modifye kont lan pou w ajoute yo.");
  Object.assign(o, { status: "validated", validatedAt: Date.now(), credentials: { ...s, loginType: acc.loginType } });
  Object.assign(acc, { status: STATUS.sold, soldAt: Date.now(), soldTo: o.uid });
  save();
}

export async function rejectOrder(orderId, reason) {
  await delay();
  requireAdmin();
  const o = state.orders.find((x) => x.id === orderId);
  if (!o || o.status !== "pending") throw new UserError("Kòmand sa a pa an atant ankò.");
  Object.assign(o, { status: "rejected", rejectedAt: Date.now(), reason: String(reason || "").slice(0, 300) });
  const acc = state.accounts.find((a) => a.id === o.accountId);
  if (acc?.orderId === orderId) Object.assign(acc, { status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null });
  save();
}

export async function savePayments(methods) {
  await delay();
  requireAdmin();
  state.payments = cleanPayments(methods);
  save();
}
