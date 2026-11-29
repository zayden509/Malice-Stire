// Asistan AI Malice Store (fonksyon sèvè Vercel: POST /api/assistant).
// Kle API a rete sou sèvè a: Vercel → Settings → Environment Variables → ANTHROPIC_API_KEY.
// Asistan an li lis kont ki disponib yo ak mwayen peman yo nan Firestore (done piblik sèlman:
// li pa janm wè imel/modpas kont yo, se admin sèlman ki ka li yo).
import Anthropic from "@anthropic-ai/sdk";
import { FIREBASE_CONFIG, CURRENCY, RESERVATION_MINUTES, WHATSAPP_NUMBER } from "../src/config.js";

const MODEL = "claude-opus-5-5";
const MAX_MESSAGES = 20; // konvèsasyon an pa ka pi long pase sa
const MAX_CHARS = 1000; // chak mesaj kliyan
const RATE_LIMIT = { max: 20, windowMs: 10 * 60_000 }; // 20 mesaj chak 10 minit pou chak adrès IP

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

// Pati ki pa chanje nan enstriksyon yo (li rete nan kach la pou l pi vit e pi bon mache)
const STABLE_SYSTEM = `You are the customer assistant of Malice Store, a website in Haiti that sells Free Fire game accounts.

Language: reply in Haitian Creole by default. If the customer writes in French or English, reply in that language.
Style: short, warm and clear, like a helpful shop employee chatting on WhatsApp. 1 to 5 short sentences or a short list. No long essays. Plain text only (no headings, no tables, no bold).

How the shop works:
- Each account is sold only once. When a customer taps "Achte kounye a", the account is reserved for them for ${RESERVATION_MINUTES} minutes so they can pay. If they don't pay in time, it goes back on the site.
- Payment: send the money by MonCash or NatCash (or another method listed below) to the number shown on the payment page, then enter the transaction ID, the phone number that sent the money, and a screenshot of the payment. Or pay instantly with their Wallet balance.
- Wallet: the customer adds money (transaction ID + screenshot), the admin approves the deposit, then they can buy any account in one tap. Wallet money can only be spent on the site, it cannot be withdrawn as cash.
- After payment, the admin checks it. Once validated, the account email/login and password appear in "Kòmand mwen" (My orders). This usually takes a few minutes, at most a few hours.
- If a payment is rejected (money not found), the account goes back on sale. Wallet payments are refunded to the Wallet automatically.
- After receiving the account, the customer must immediately change the password and link their own email/phone.
- Guarantee: if the account doesn't work on delivery, contact support within 24 hours. No refund after 24 hours or for a change of mind.
- Every account page has photos; the "Wè tout foto kont lan" button shows all of them (skins, bundles, characters...).
${WHATSAPP_NUMBER ? `- Human support on WhatsApp: +${WHATSAPP_NUMBER}.` : "- For human help, tell them to use the support contact on the site."}

Recommending accounts:
- Only recommend accounts from the "Available accounts" list you receive. Never invent an account, a price, a discount or a promotion.
- When you mention an account, write its link exactly like this: [Account title](/kont/ACCOUNT_ID) so the customer can tap it.
- If nothing matches the budget or request, say so honestly and suggest the closest options.
- Prices are in ${CURRENCY}.

Never:
- Ask for or accept passwords, codes, or payment details in the chat.
- Claim to see a customer's order or payment status: you can't. Tell them to check "Kòmand mwen", or contact support.
- Promise that a payment is confirmed, give discounts, or change prices.
- Help with hacking, cheating, or taking back an account after it was sold.
If a question is unrelated to the shop or Free Fire, answer briefly and bring the conversation back to the shop.`;

/* ---------------- Done piblik nan Firestore ---------------- */

const FIRESTORE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`;

function value(v) {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return Date.parse(v.timestampValue);
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(value);
  if ("mapValue" in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, value(x)]));
  return null;
}

let cache = { at: 0, text: "" };

// Lis kont ki disponib yo (san foto, pou demann lan rete lejè). Rafrechi chak minit.
async function shopContext() {
  if (Date.now() - cache.at < 60_000 && cache.text) return cache.text;
  const fields = ["title", "level", "rank", "diamonds", "skins", "region", "loginType", "price", "oldPrice", "status", "reservedAt", "photoCount", "description"];
  const mask = fields.map((f) => `mask.fieldPaths=${f}`).join("&");
  const key = `key=${FIREBASE_CONFIG.apiKey}`;
  const [accRes, payRes] = await Promise.all([
    fetch(`${FIRESTORE}/accounts?pageSize=300&${mask}&${key}`),
    fetch(`${FIRESTORE}/config/payments?${key}`),
  ]);
  const accounts = accRes.ok ? (await accRes.json()).documents || [] : [];
  const payments = payRes.ok ? value({ mapValue: { fields: (await payRes.json()).fields || {} } }).methods || [] : [];
  const now = Date.now();
  const available = accounts
    .map((d) => ({ id: d.name.split("/").pop(), ...value({ mapValue: { fields: d.fields || {} } }) }))
    .filter((a) => a.status === "available" || (a.status === "reserved" && now > (a.reservedAt || 0) + RESERVATION_MINUTES * 60_000))
    .sort((a, b) => a.price - b.price);

  const lines = available.map((a) =>
    [
      `- ${a.title} (id: ${a.id})`,
      `price ${a.price} ${CURRENCY}${a.oldPrice > a.price ? ` (was ${a.oldPrice})` : ""}`,
      a.level ? `level ${a.level}` : "",
      a.rank ? `rank ${a.rank}` : "",
      a.diamonds ? `${a.diamonds} diamonds` : "",
      a.loginType ? `login via ${a.loginType}` : "",
      a.region ? `region ${a.region}` : "",
      a.photoCount ? `${a.photoCount} photos` : "",
      a.skins ? `skins: ${a.skins}` : "",
      a.description ? `notes: ${String(a.description).slice(0, 200)}` : "",
    ]
      .filter(Boolean)
      .join(" | "),
  );
  const methods = payments.filter((m) => m.active !== false).map((m) => m.name).join(", ");
  const text = `Available accounts right now (${available.length}):\n${lines.join("\n") || "- none at the moment"}\n\nActive payment methods: ${methods || "MonCash, NatCash"} and Wallet balance.`;
  cache = { at: Date.now(), text };
  return text;
}

/* ---------------- Limit pou anpeche abi ---------------- */

const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_LIMIT.windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > RATE_LIMIT.max;
}

function cleanMessages(raw) {
  if (!Array.isArray(raw)) return null;
  const messages = raw
    .slice(-MAX_MESSAGES)
    .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? MAX_CHARS : 4000) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return null;
  return messages;
}

/* ---------------- Fonksyon an ---------------- */

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST sèlman." });
  if (!client) return res.status(503).json({ error: "Asistan an poko aktive. Kontakte sipò a." });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return res.status(429).json({ error: "Ou voye twòp mesaj. Tann kèk minit epi eseye ankò." });

  const messages = cleanMessages(req.body?.messages);
  if (!messages) return res.status(400).json({ error: "Mesaj la vid." });

  try {
    const context = await shopContext();
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      // Chat: repons kout e rapid
      output_config: { effort: "low" },
      // Si modèl la refize yon demann pa erè, yon lòt modèl reponn
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [
        { type: "text", text: STABLE_SYSTEM, cache_control: { type: "ephemeral" } },
        { type: "text", text: context },
      ],
      messages,
    });

    if (response.stop_reason === "refusal") {
      return res.status(200).json({ reply: "Mwen pa ka ede w ak sa. Si w gen yon kesyon sou kont oswa peman, mande m!" });
    }
    const reply = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
    return res.status(200).json({ reply: reply || "Eskize m, mwen pa t konprann. Ou ka repete?" });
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
