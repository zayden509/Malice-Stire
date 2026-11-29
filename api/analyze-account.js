// Li ekran pwofil yon kont Free Fire ak AI (POST /api/analyze-account), pou admin nan sèlman.
// Li bay nivo a, rang lan, diamond yo… pou ranpli fòm kont lan otomatikman, epi li avèti si
// foto a gen yon nimewo telefòn oswa yon kontak (pou kliyan pa ale achte dirèk nan men vandè a).
import Anthropic from "@anthropic-ai/sdk";
import { isAdmin, verifyIdToken } from "./_lib/firebase.js";

const MODEL = "claude-opus-5-5";
const MAX_IMAGE = 2_500_000;
const RANKS = ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Heroic", "Master", "Grandmaster"];

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

const SCHEMA = {
  type: "object",
  properties: {
    is_free_fire_profile: { type: "boolean", description: "True if the image is a Free Fire account screen (profile, lobby, vault, rank page…)." },
    level: { type: ["integer", "null"], description: "Account level (shown as Nv., Lv., Niv. or Level), or null if not visible." },
    rank: { type: ["string", "null"], enum: [...RANKS, null], description: "Battle Royale rank (from the rank badge or text such as 'Emblème héroïque'), or null." },
    diamonds: { type: ["integer", "null"], description: "Diamond count shown in the top bar, or null." },
    likes: { type: ["integer", "null"], description: "Likes count on the profile, or null." },
    nickname: { type: ["string", "null"], description: "In-game nickname, or null." },
    contact_info: { type: ["string", "null"], description: "Any phone number, WhatsApp, social handle or sale message written in the image (e.g. in the signature), copied as text. Null if none." },
  },
  required: ["is_free_fire_profile", "level", "rank", "diamonds", "likes", "nickname", "contact_info"],
  additionalProperties: false,
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST sèlman." });
  if (!client) return res.status(503).json({ error: "Lekti AI a poko aktive (ANTHROPIC_API_KEY)." });

  const token = typeof req.body?.idToken === "string" ? req.body.idToken : null;
  const uid = await verifyIdToken(token);
  if (!uid || !(await isAdmin(uid, token))) return res.status(403).json({ error: "Se admin sèlman ki ka fè sa." });

  const image = typeof req.body?.image === "string" && req.body.image.length <= MAX_IMAGE ? req.body.image : "";
  const match = image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return res.status(400).json({ error: "Foto a pa bon." });

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 1500,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: match[1], data: match[2] } },
            {
              type: "text",
              text: "Read this Free Fire screenshot for a shop listing. Extract the account level, Battle Royale rank, diamonds, likes and nickname exactly as shown. Report any phone number, WhatsApp, social handle or sale message written anywhere in the image. Use null for anything not clearly visible; never guess.",
            },
          ],
        },
      ],
    });
    if (response.stop_reason === "refusal") return res.status(422).json({ error: "AI a pa ka li foto sa a." });
    const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const data = JSON.parse(text);
    return res.status(200).json({
      isProfile: !!data.is_free_fire_profile,
      level: Number.isInteger(data.level) && data.level > 0 && data.level < 200 ? data.level : null,
      rank: RANKS.includes(data.rank) ? data.rank : null,
      diamonds: Number.isInteger(data.diamonds) && data.diamonds >= 0 ? data.diamonds : null,
      likes: Number.isInteger(data.likes) ? data.likes : null,
      nickname: typeof data.nickname === "string" ? data.nickname.slice(0, 40) : null,
      contact: typeof data.contact_info === "string" && data.contact_info.trim() ? data.contact_info.slice(0, 200) : null,
    });
  } catch (err) {
    if (err instanceof SyntaxError) return res.status(502).json({ error: "AI a pa t bay yon repons klè. Eseye ankò." });
    if (err instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "AI a twò okipe. Eseye ankò nan yon ti moman." });
    console.error("analyze-account:", err?.status, err?.message);
    return res.status(502).json({ error: "Lekti AI a pa disponib kounye a." });
  }
}
