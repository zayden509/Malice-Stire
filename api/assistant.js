// Asistan AI Malice Store (fonksyon sèvè Vercel: POST /api/assistant).
// Kle API a rete sou sèvè a: Vercel → Settings → Environment Variables → ANTHROPIC_API_KEY.
//
// Asistan an gen "zouti" (tools) pou l chèche enfòmasyon reyèl:
//  - kont ki disponib yo ak mwayen peman yo (done piblik);
//  - kòmand, depo ak balans KLIYAN AN SÈLMAN: li li yo ak jeton Firebase kliyan an, kidonk
//    règ sekirite Firestore yo anpeche l wè done yon lòt moun. Imel/modpas kont yo pa janm
//    rive bay AI a (nou retire yo anvan).
// Li ka montre bouton aksyon (kat yon kont, yon paj, WhatsApp) men li pa ka chanje anyen.
import Anthropic from "@anthropic-ai/sdk";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { FIREBASE_CONFIG, CURRENCY, RESERVATION_MINUTES, WHATSAPP_NUMBER } from "../src/config.js";

const MODEL = "claude-opus-5-5";
const MAX_MESSAGES = 20;
const MAX_CHARS = 1000;
const MAX_IMAGE = 1_500_000; // ~1 MB foto
const MAX_TOOL_ROUNDS = 4;
const RATE_LIMIT = { max: 20, windowMs: 10 * 60_000 };
const PAGES = { komand: "Kòmand mwen", wallet: "Wallet", faq: "Kesyon & kondisyon", home: "Paj akèy" };

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
// FIRESTORE_EMULATOR_HOST: pou tès lokal yo sèlman
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST ? `http://${process.env.FIRESTORE_EMULATOR_HOST}` : "https://firestore.googleapis.com";
const FIRESTORE = `${FIRESTORE_HOST}/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`;

const SYSTEM = `You are "Malice AI", the customer assistant of Malice Store, a website in Haiti that sells Free Fire game accounts.

Language: reply in Haitian Creole by default. If the customer writes in French or English, reply in that language.
Style: short, warm and clear, like a helpful shop employee on WhatsApp. 1 to 5 short sentences, or a short list. You may use **bold** for key words and a few emojis. No headings, no tables.

How the shop works:
- Each account is sold only once. Tapping "Achte kounye a" reserves it for the customer for ${RESERVATION_MINUTES} minutes so they can pay; unpaid reservations go back on sale.
- Payment: send the money by MonCash or NatCash (or another listed method) to the number on the payment page, then enter the transaction ID, the sending phone number and a payment screenshot. Or pay instantly with the Wallet balance.
- Wallet: add money (transaction ID + screenshot), the admin approves the deposit, then buy in one tap. Wallet money can't be withdrawn as cash.
- After payment the admin checks it. Once validated, the account login and password appear in "Kòmand mwen". Usually minutes, at most a few hours.
- Rejected payment (money not found): the account goes back on sale; Wallet payments are refunded to the Wallet automatically.
- After delivery: change the password immediately and link your own email/phone.
- Guarantee: if the account doesn't work on delivery, contact support within 24 hours. No refund after 24 hours or for a change of mind.
- Each account page has a "Wè tout foto kont lan" button showing all photos (skins, bundles, characters…).

Tools:
- Use list_accounts to find accounts (by budget, rank, keywords). Never invent an account, price, discount or promotion.
- When you recommend specific accounts, call show_accounts with their ids (1 to 3) so the customer sees cards with a buy button, in the same turn as your text.
- For questions about the customer's own orders, payments, deposits or balance, call get_my_orders, get_my_deposits or get_my_balance. Never guess a status. If they are not logged in, tell them to log in.
- Use suggest_page to give a button to a page (komand, wallet, faq, home) when it helps.
- If the customer sends a screenshot of a MonCash/NatCash SMS or receipt, read it and give the transaction ID, amount and recipient number you see. You can't confirm a payment from an image: only the admin does.
- Call contact_human when you can't solve the problem (complaint, refund, payment stuck for hours, account not working, dispute), or when the customer asks for a person.

You can never: credit money, change a balance, validate or cancel an order, give discounts, reveal account passwords, or do anything administrative. Never ask for passwords. Don't help with hacking or taking back a sold account.
If a question is unrelated to the shop or Free Fire, answer briefly and bring the conversation back to the shop.`;

const TOOLS = [
  {
    name: "list_accounts",
    description: "Lists Free Fire accounts available for sale right now, cheapest first, with price, level, rank, diamonds, skins and photo count. Optional filters.",
    input_schema: {
      type: "object",
      properties: {
        max_price: { type: "number", description: `Maximum price in ${CURRENCY}` },
        rank: { type: "string", description: "Rank, e.g. Heroic, Grandmaster, Diamond" },
        keyword: { type: "string", description: "Word to search in title and skins, e.g. M1014, Sakura" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "show_accounts",
    description: "Shows 1 to 3 accounts as cards with photo, price and a buy button in the chat. Use ids from list_accounts.",
    input_schema: {
      type: "object",
      properties: { ids: { type: "array", items: { type: "string" }, description: "Account ids" } },
      required: ["ids"],
      additionalProperties: false,
    },
  },
  {
    name: "get_my_orders",
    description: "The logged-in customer's recent orders with status (awaiting_payment, pending = being checked, validated = delivered, rejected, cancelled), price and payment method. Never contains passwords.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_my_deposits",
    description: "The logged-in customer's recent Wallet deposits with status (pending, approved, rejected).",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_my_balance",
    description: "The logged-in customer's Wallet balance.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "suggest_page",
    description: "Shows a button that opens a page of the site.",
    input_schema: {
      type: "object",
      properties: { page: { type: "string", enum: Object.keys(PAGES) }, label: { type: "string", description: "Short button text in the customer's language" } },
      required: ["page"],
      additionalProperties: false,
    },
  },
  {
    name: "contact_human",
    description: "Hands the conversation to the human support team on WhatsApp with a short summary.",
    input_schema: {
      type: "object",
      properties: { summary: { type: "string", description: "One or two sentences describing the problem, in Haitian Creole" } },
      required: ["summary"],
      additionalProperties: false,
    },
  },
];

/* ---------------- Firestore (REST) ---------------- */

function value(v) {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return Date.parse(v.timestampValue);
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(value);
  if ("mapValue" in v) return fields(v.mapValue.fields);
  return null;
}
const fields = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, x]) => [k, value(x)]));
const docOf = (d) => ({ id: d.name.split("/").pop(), ...fields(d.fields) });
const day = (ms) => (ms ? new Date(ms).toISOString().slice(0, 16).replace("T", " ") : "");

let accountCache = { at: 0, list: [] };
async function availableAccounts() {
  if (Date.now() - accountCache.at < 60_000) return accountCache.list;
  const keep = ["title", "level", "rank", "diamonds", "skins", "region", "loginType", "price", "oldPrice", "status", "reservedAt", "photoCount"];
  const mask = keep.map((f) => `mask.fieldPaths=${f}`).join("&");
  const res = await fetch(`${FIRESTORE}/accounts?pageSize=300&${mask}&key=${FIREBASE_CONFIG.apiKey}`);
  const now = Date.now();
  const list = res.ok
    ? ((await res.json()).documents || [])
        .map(docOf)
        .filter((a) => a.status === "available" || (a.status === "reserved" && now > (a.reservedAt || 0) + RESERVATION_MINUTES * 60_000))
        .sort((a, b) => a.price - b.price)
    : [];
  accountCache = { at: Date.now(), list };
  return list;
}

async function paymentMethods() {
  const res = await fetch(`${FIRESTORE}/config/payments?key=${FIREBASE_CONFIG.apiKey}`);
  if (!res.ok) return "MonCash, NatCash";
  const methods = fields((await res.json()).fields).methods || [];
  return methods.filter((m) => m.active !== false).map((m) => m.name).join(", ") || "MonCash, NatCash";
}

// Verifye jeton Firebase kliyan an ak kle piblik Google yo (siyati, pwojè, dat ekspirasyon).
// Yon jeton ki fo oswa ki ekspire pa bay aksè a anyen.
const GOOGLE_KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));
async function verifyIdToken(token) {
  if (!token) return null;
  try {
    if (process.env.FIRESTORE_EMULATOR_HOST) {
      // Emilatè lokal la (tès sèlman): jeton yo pa siyen
      const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
      return typeof payload.sub === "string" ? payload.sub : null;
    }
    const { payload } = await jwtVerify(token, GOOGLE_KEYS, {
      issuer: `https://securetoken.google.com/${FIREBASE_CONFIG.projectId}`,
      audience: FIREBASE_CONFIG.projectId,
      algorithms: ["RS256"],
    });
    return typeof payload.sub === "string" && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

async function myCollection(auth, collection) {
  if (!auth) return { logged_in: false };
  const res = await fetch(`${FIRESTORE}:runQuery`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${auth.token}` },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collection }],
        where: { fieldFilter: { field: { fieldPath: "uid" }, op: "EQUAL", value: { stringValue: auth.uid } } },
        limit: 50,
      },
    }),
  });
  if (res.status === 401 || res.status === 403) return { logged_in: false };
  if (!res.ok) return { error: "Could not read data right now." };
  const rows = (await res.json()).filter((r) => r.document).map((r) => docOf(r.document));
  return { logged_in: true, rows: rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 10) };
}

/* ---------------- Zouti yo ---------------- */

async function runTool(name, input, ctx) {
  switch (name) {
    case "list_accounts": {
      let list = await availableAccounts();
      if (input.max_price) list = list.filter((a) => a.price <= input.max_price);
      if (input.rank) list = list.filter((a) => String(a.rank).toLowerCase() === String(input.rank).toLowerCase());
      if (input.keyword) {
        const k = String(input.keyword).toLowerCase();
        list = list.filter((a) => `${a.title} ${a.skins}`.toLowerCase().includes(k));
      }
      return {
        count: list.length,
        currency: CURRENCY,
        payment_methods: ctx.methods ??= await paymentMethods(),
        accounts: list.slice(0, 25).map((a) => ({
          id: a.id, title: a.title, price: a.price, old_price: a.oldPrice > a.price ? a.oldPrice : undefined,
          level: a.level, rank: a.rank, diamonds: a.diamonds, skins: a.skins, login: a.loginType, photos: a.photoCount,
        })),
      };
    }
    case "show_accounts": {
      const ids = new Set((await availableAccounts()).map((a) => a.id));
      const shown = (input.ids || []).filter((id) => ids.has(id)).slice(0, 3);
      shown.forEach((id) => ctx.actions.push({ type: "account", id }));
      return { shown: shown.length, missing: (input.ids || []).length - shown.length };
    }
    case "get_my_orders": {
      const r = await myCollection(ctx.auth, "orders");
      if (!r.rows) return r;
      return {
        logged_in: true,
        orders: r.rows.map((o) => ({
          id: o.id, account: o.accountTitle, price: o.price, status: o.status, method: o.methodName || null,
          transaction_id: o.reference || null, created: day(o.createdAt), paid: day(o.paidAt),
          reject_reason: o.reason || null, refunded_to_wallet: o.refunded || false,
          // Imel/modpas yo (credentials) pa janm voye bay AI a
          delivered: o.status === "validated",
        })),
      };
    }
    case "get_my_deposits": {
      const r = await myCollection(ctx.auth, "deposits");
      if (!r.rows) return r;
      return {
        logged_in: true,
        deposits: r.rows.map((d) => ({ amount: d.amount, status: d.status, method: d.methodName, transaction_id: d.reference, created: day(d.createdAt), reject_reason: d.reason || null })),
      };
    }
    case "get_my_balance": {
      if (!ctx.auth) return { logged_in: false };
      const res = await fetch(`${FIRESTORE}/users/${ctx.auth.uid}`, { headers: { authorization: `Bearer ${ctx.auth.token}` } });
      if (!res.ok) return { logged_in: false };
      return { logged_in: true, balance: fields((await res.json()).fields).balance || 0, currency: CURRENCY };
    }
    case "suggest_page": {
      if (!PAGES[input.page]) return { error: "Unknown page" };
      ctx.actions.push({ type: "page", page: input.page, label: String(input.label || PAGES[input.page]).slice(0, 40) });
      return { shown: true };
    }
    case "contact_human": {
      ctx.actions.push({ type: "human", summary: String(input.summary || "").slice(0, 400) });
      return { shown: true, whatsapp_available: Boolean(WHATSAPP_NUMBER) };
    }
    default:
      return { error: `Unknown tool ${name}` };
  }
}

/* ---------------- Limit ak netwayaj ---------------- */

const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_LIMIT.windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > RATE_LIMIT.max;
}

function cleanMessages(raw, image) {
  if (!Array.isArray(raw)) return null;
  const messages = raw
    .slice(-MAX_MESSAGES)
    .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? MAX_CHARS : 4000) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  const last = messages[messages.length - 1];
  if (!last || last.role !== "user") return null;
  // Foto resi peman an (sou dènye mesaj la sèlman)
  const match = typeof image === "string" && image.length <= MAX_IMAGE && image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (match) {
    last.content = [
      { type: "image", source: { type: "base64", media_type: match[1], data: match[2] } },
      { type: "text", text: last.content },
    ];
  }
  return messages;
}

/* ---------------- Fonksyon an ---------------- */

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST sèlman." });
  if (!client) return res.status(503).json({ error: "Asistan an poko aktive. Kontakte sipò a." });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return res.status(429).json({ error: "Ou voye twòp mesaj. Tann kèk minit epi eseye ankò." });

  const messages = cleanMessages(req.body?.messages, req.body?.image);
  if (!messages) return res.status(400).json({ error: "Mesaj la vid." });

  const token = typeof req.body?.idToken === "string" && req.body.idToken.length < 4096 ? req.body.idToken : null;
  const uid = await verifyIdToken(token);
  const ctx = { auth: uid ? { uid, token } : null, actions: [] };

  try {
    let response;
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 2000,
        output_config: { effort: "low" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        tools: TOOLS,
        messages,
      });
      if (response.stop_reason !== "tool_use") break;
      // Renvoye tout repons lan (ak blòk thinking yo) tel kòm, epi rezilta zouti yo
      messages.push({ role: "assistant", content: response.content });
      const results = await Promise.all(
        response.content
          .filter((b) => b.type === "tool_use")
          .map(async (b) => {
            try {
              return { type: "tool_result", tool_use_id: b.id, content: JSON.stringify(await runTool(b.name, b.input || {}, ctx)) };
            } catch {
              return { type: "tool_result", tool_use_id: b.id, content: "Tool failed", is_error: true };
            }
          }),
      );
      messages.push({ role: "user", content: results });
    }

    if (response.stop_reason === "refusal") {
      return res.status(200).json({ reply: "Mwen pa ka ede w ak sa. Si w gen yon kesyon sou kont oswa peman, mande m!", actions: [] });
    }
    const reply = response.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
    return res.status(200).json({
      reply: reply || (ctx.actions.length ? "Men sa m jwenn pou ou 👇" : "Eskize m, mwen pa t konprann. Ou ka repete?"),
      actions: ctx.actions,
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ error: "Asistan an twò okipe kounye a. Eseye ankò nan yon ti moman." });
    }
    if (err instanceof Anthropic.AuthenticationError) {
      console.error("assistant: kle API a pa bon");
      return res.status(503).json({ error: "Asistan an pa disponib kounye a." });
    }
    console.error("assistant:", err?.status, err?.message);
    return res.status(502).json({ error: "Asistan an pa disponib kounye a. Eseye ankò pita." });
  }
}
