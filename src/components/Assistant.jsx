// Asistan Cuenta AI + bouton "Èd" (asistan oswa WhatsApp).
import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronRight, Image as ImageIcon, MessageCircle, Mic, Plus, Sparkles, Square, User, X } from "lucide-react";
import { api } from "../backend/index.js";
import { navigate } from "../lib/router.js";
import { money } from "../lib/format.js";
import { LOGO_URL } from "../lib/logo.js";
import { ASSISTANT_ENABLED, WHATSAPP_NUMBER } from "../config.js";
import { whatsappLink } from "./WhatsApp.jsx";
import { Cover, useApp } from "./ui.jsx";

const STORE_KEY = "malice-assistant-v2";
const WELCOME = {
  id: "welcome",
  role: "assistant",
  content: "👋 Bonjou! Mwen se **Cuenta AI**.\n\nMwen ka ede w jwenn yon kont Free Fire pou bidjè ou, swiv kòmand ou yo, peman, Wallet ou, ak tout lòt bagay sou sit la.\n\nKisa w bezwen?",
};
const SUGGESTIONS = [
  { label: "🔥 Kont Heroic", text: "Montre m kont Heroic ki disponib yo." },
  { label: "💸 Mwen gen 5000 HTG", text: "Mwen gen 5000 HTG, ki kont mwen ka achte?" },
  { label: "🧾 Kòmand mwen", text: "Ki kote kòmand mwen ye?" },
  { label: "💳 Kijan pou m peye?", text: "Kijan pou m peye yon kont?" },
  { label: "👛 Wallet mwen", text: "Konbyen kòb mwen genyen sou Wallet mwen?" },
  { label: "📷 Voye foto resi", text: "__photo__" },
];
const PAGE_PATHS = { komand: "/komand", wallet: "/wallet", faq: "/faq", home: "/" };
const PAGE_LABELS = { komand: "Kòmand mwen", wallet: "Wallet", faq: "Kesyon & kondisyon", home: "Paj akèy" };

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (Array.isArray(saved) && saved.length) return saved.map((m) => ({ ...m, fresh: false }));
  } catch {
    /* navigatè a bloke localStorage */
  }
  return [WELCOME];
}

// **gra** ak lyen [Tit](/kont/id)
function rich(text, onLink) {
  return String(text || "")
    .split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(\/kont\/[\w-]+\))/g)
    .map((part, i) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
      const link = part.match(/^\[([^\]]+)\]\((\/kont\/[\w-]+)\)$/);
      if (link) {
        return (
          <button key={i} onClick={() => onLink(link[2])} className="inline text-left font-semibold text-red-300 underline underline-offset-2">
            {link[1]}
          </button>
        );
      }
      return <span key={i}>{part}</span>;
    });
}

// Repons lan ekri lèt pa lèt (nouvo mesaj sèlman)
function TypeText({ text, onLink, onTick }) {
  const full = String(text || "");
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= full.length) return undefined;
    const step = Math.max(1, Math.ceil(full.length / 50));
    const t = setTimeout(() => {
      setN((v) => Math.min(full.length, v + step));
      onTick?.();
    }, 16);
    return () => clearTimeout(t);
  }, [n, full, onTick]);
  let shown = full.slice(0, n);
  if ((shown.match(/\*\*/g) || []).length % 2) shown = shown.slice(0, shown.lastIndexOf("**"));
  if (n < full.length) shown = shown.replace(/\[[^\]]*$|\[[^\]]+\]\([^)]*$/, "");
  return (
    <>
      {rich(shown, onLink)}
      {n < full.length && <span className="ai-caret" />}
    </>
  );
}

function Avatar({ human }) {
  return (
    <span className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-white ${human ? "bg-emerald-500" : "bg-gradient-to-br from-red-500 to-brand-600"}`}>
      {human ? <User size={15} /> : <Sparkles size={15} />}
    </span>
  );
}

// Kat yon kont nan chat la, ak bouton pou achte l
function AccountCardMini({ account, onBuy, onOpen, busy }) {
  if (!account) return null;
  return (
    <div className="mt-2 flex w-full max-w-[290px] gap-3 overflow-hidden rounded-2xl border border-white/10 bg-ink-800 p-2">
      <button onClick={onOpen} className="h-[68px] w-[90px] shrink-0 overflow-hidden rounded-xl" aria-label={`Wè ${account.title}`}>
        <Cover account={account} />
      </button>
      <div className="flex min-w-0 flex-1 flex-col">
        <button onClick={onOpen} className="line-clamp-2 text-left text-[13px] font-bold leading-snug">{account.title}</button>
        <div className="mt-0.5 text-[11px] text-white/50">LV {account.level} · {account.rank}</div>
        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="text-sm font-black">{money(account.price)}</span>
          <button
            onClick={onBuy}
            disabled={busy}
            className="flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 px-3 py-1.5 text-[12px] font-extrabold text-white shadow-[0_6px_16px_-6px_rgba(34,197,94,.9)] disabled:opacity-60"
          >
            💳 Achte l
          </button>
        </div>
      </div>
    </div>
  );
}

function Bubble({ message, accounts, onLink, onBuy, buying, onPage, onHuman, onFeedback, onTick }) {
  if (message.role === "system") {
    return (
      <div className="my-1 text-center">
        <span className="inline-block rounded-full bg-amber-400/15 px-3 py-1.5 text-xs text-amber-200">{message.content}</span>
      </div>
    );
  }
  const isUser = message.role === "user";
  return (
    <div className={`ai-msg-in flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && <Avatar />}
      <div className={`flex max-w-[84%] flex-col ${isUser ? "items-end" : "items-start"}`}>
        <div
          className={`whitespace-pre-wrap px-4 py-2.5 text-[15px] leading-relaxed ${
            isUser
              ? "rounded-[20px_20px_6px_20px] bg-gradient-to-br from-red-500 to-brand-600 text-white"
              : "rounded-[20px_20px_20px_6px] border border-white/10 bg-ink-700 text-white/90"
          }`}
        >
          {message.image && <img src={message.image} alt="" className="mb-1.5 max-h-48 rounded-xl object-cover" />}
          {message.fresh && !isUser ? <TypeText text={message.content} onLink={onLink} onTick={onTick} /> : rich(message.content, onLink)}
        </div>
        {(message.actions || []).map((a, k) => {
          if (a.type === "account") {
            const acc = accounts?.find((x) => x.id === a.id);
            return <AccountCardMini key={k} account={acc} busy={buying === a.id} onBuy={() => onBuy(a.id)} onOpen={() => onLink(`/kont/${a.id}`)} />;
          }
          if (a.type === "page" && PAGE_PATHS[a.page]) {
            return (
              <button key={k} onClick={() => onPage(a.page)} className="mt-2 flex items-center gap-1 rounded-full bg-brand px-4 py-2 text-[13px] font-bold text-white">
                {a.label || PAGE_LABELS[a.page]} <ChevronRight size={14} />
              </button>
            );
          }
          if (a.type === "human" && WHATSAPP_NUMBER) {
            return (
              <button key={k} onClick={() => onHuman(a.summary)} className="mt-2 flex items-center gap-1.5 rounded-full bg-[#25d366] px-4 py-2 text-[13px] font-bold text-white">
                <MessageCircle size={14} /> Pale ak ekip la sou WhatsApp
              </button>
            );
          }
          return null;
        })}
        {!isUser && message.id !== "welcome" && !message.live && (
          <div className="mt-1.5 flex items-center gap-1">
            {[["up", "👍"], ["down", "👎"]].map(([k, e]) => (
              <button
                key={k}
                onClick={() => onFeedback(k)}
                aria-label={k === "up" ? "Bon repons" : "Move repons"}
                className={`rounded-full px-2 py-0.5 text-xs ${message.feedback === k ? "bg-white/10 opacity-100" : "opacity-45"}`}
              >
                {e}
              </button>
            ))}
            {message.feedback === "down" && WHATSAPP_NUMBER && <span className="ml-1 text-[11px] text-white/45">Peze « Pale ak yon moun » anba a.</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function AssistantWindow({ open, setOpen, onUnread }) {
  const { user, openAuth, toast } = useApp();
  const [messages, setMessages] = useState(loadSaved);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState("");
  const [pendingImage, setPendingImage] = useState(null);
  const [listening, setListening] = useState(false);
  const [accounts, setAccounts] = useState(null);
  const [buying, setBuying] = useState("");
  const scrollRef = useRef(null);
  const photoRef = useRef(null);
  const recRef = useRef(null);
  const openRef = useRef(open);
  const SpeechRec = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(messages.filter((m) => !m.image).slice(-40)));
    } catch {
      /* pa grav */
    }
  }, [messages]);

  // Kont yo pou kat yo nan chat la (sèlman lè chat la ouvè)
  useEffect(() => (open ? api.watchListedAccounts(setAccounts, () => setAccounts([])) : undefined), [open]);

  // Avi an dirèk: lè yon kòmand oswa yon depo chanje, asistan an di kliyan an
  useEffect(() => {
    if (!user) return undefined;
    const seen = {};
    const push = (id, text) => {
      setMessages((m) => (m.some((x) => x.id === id) ? m : [...m, { id, role: "assistant", content: text, fresh: true, live: true }]));
      if (!openRef.current) onUnread(true);
    };
    const stopOrders = api.watchMyOrders(user.uid, (orders) => {
      for (const o of orders) {
        const prev = seen[`o${o.id}`];
        seen[`o${o.id}`] = o.status;
        if (!prev || prev === o.status) continue;
        if (o.status === "validated") push(`live-${o.id}-v`, `✅ Kòmand **${o.accountTitle}** ou a **valide**! Imel ak modpas kont lan nan "Kòmand mwen". Chanje modpas la touswit 🔐`);
        if (o.status === "rejected") push(`live-${o.id}-r`, o.refunded ? `↩️ Peman kòmand **${o.accountTitle}** la pa t pase. **${money(o.price)}** retounen sou Wallet ou.` : `⚠️ Peman kòmand **${o.accountTitle}** la pa t pase${o.reason ? `: ${o.reason}` : "."} Ekri m si w bezwen èd.`);
      }
    });
    const stopDeposits = api.watchMyDeposits(user.uid, (deps) => {
      for (const d of deps) {
        const prev = seen[`d${d.id}`];
        seen[`d${d.id}`] = d.status;
        if (!prev || prev === d.status) continue;
        if (d.status === "approved") push(`live-${d.id}-a`, `✅ Depo **${money(d.amount)}** ou a pase: Wallet ou rechaje!`);
        if (d.status === "rejected") push(`live-${d.id}-r`, `⚠️ Depo **${money(d.amount)}** ou a pa t pase${d.reason ? `: ${d.reason}` : "."}`);
      }
    });
    return () => {
      stopOrders();
      stopDeposits();
    };
  }, [user, onUnread]);

  useEffect(() => {
    openRef.current = open;
    if (open) onUnread(false);
  }, [open, onUnread]);

  const scrollDown = () => {
    const el = scrollRef.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTop = el.scrollHeight;
  };
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length, sending, open]);

  useEffect(() => {
    if (!sending) return setSlow(false);
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, [sending]);

  // Sou telefòn, paj la pa defile dèyè chat la
  useEffect(() => {
    if (!open || window.innerWidth >= 768) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  async function pickPhoto(file) {
    if (!file || !/^image\//.test(file.type)) return;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(bmp.width * k);
      cv.height = Math.round(bmp.height * k);
      cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      setPendingImage(cv.toDataURL("image/jpeg", 0.8));
    } catch {
      setError("Foto a pa ka ouvri. Eseye yon lòt.");
    }
  }

  function toggleMic() {
    if (!SpeechRec) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "fr-FR";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => setInput(Array.from(e.results).map((r) => r[0].transcript).join(" "));
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function send(text) {
    if (text === "__photo__") {
      photoRef.current?.click();
      return;
    }
    const content = (text ?? input).trim().slice(0, 1000) || (pendingImage ? "Men foto resi peman mwen an. Ki ID tranzaksyon an?" : "");
    const image = pendingImage;
    if (!content || sending) return;
    const next = [...messages, { id: `u${Date.now()}`, role: "user", content, image }];
    setMessages(next);
    setInput("");
    setPendingImage(null);
    setError("");
    setSending(true);
    try {
      const history = next.filter((m) => m.id !== "welcome" && (m.role === "user" || m.role === "assistant")).map((m) => ({ role: m.role, content: m.content }));
      const { reply, actions } = await api.askAssistant(history, image);
      setMessages((m) => [...m, { id: `a${Date.now()}`, role: "assistant", content: reply, actions: actions || [], fresh: true }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  const close = () => setOpen(false);
  const goTo = (path) => {
    navigate(path);
    if (window.innerWidth < 768) close();
  };
  const buy = async (id) => {
    const reserve = async () => {
      setBuying(id);
      try {
        const orderId = await api.reserveAccount(id);
        close();
        navigate(`/peye/${orderId}`);
      } catch (err) {
        toast(err.message, "error");
      } finally {
        setBuying("");
      }
    };
    if (user) reserve();
    else {
      close();
      openAuth("Konekte oswa kreye yon kont pou w ka achte.", reserve);
    }
  };
  const human = (summary) => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";
    const text = `Bonjou Store Cuenta FF, mwen bezwen pale ak yon moun.\n${summary || lastUser}${user ? `\nImel: ${user.email}` : ""}`;
    window.open(whatsappLink(text), "_blank", "noopener");
  };
  const newChat = () => {
    setMessages([WELCOME]);
    setError("");
    setPendingImage(null);
  };

  if (!open) return null;
  return (
    <>
      <div className="fixed inset-0 z-50 bg-[rgba(5,5,12,.55)] backdrop-blur-[3px] md:hidden" onClick={close} />
      <div
        role="dialog"
        aria-label="Asistan Cuenta AI"
        className="ai-sheet fixed inset-x-0 bottom-0 z-50 flex flex-col md:inset-auto md:bottom-24 md:right-5"
        style={{ height: "min(92dvh, 720px)" }}
      >
        <div className="mx-auto flex h-full w-full flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-ink-800 shadow-[0_-10px_50px_rgba(0,0,0,.45)] md:w-[400px] md:rounded-[28px]">
          {/* Antèt */}
          <div className="ai-header relative shrink-0 px-4 pb-4 pt-2.5">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/45 md:hidden" />
            <div className="flex items-center gap-3">
              <span className="relative h-11 w-11 shrink-0">
                <img src={LOGO_URL} alt="" className="h-11 w-11 rounded-2xl border border-white/35 object-cover" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#7b2ff7] bg-emerald-500" />
              </span>
              <div className="min-w-0 flex-1 text-white">
                <div className="text-base font-extrabold leading-tight">Cuenta AI</div>
                <div className="text-xs opacity-90">An liy · reponn 24/24</div>
              </div>
              <button onClick={newChat} aria-label="Nouvo konvèsasyon" title="Nouvo konvèsasyon" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
                <Plus size={18} />
              </button>
              <button onClick={close} aria-label="Fèmen" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Mesaj yo */}
          <div className="relative min-h-0 flex-1 overflow-hidden bg-ink-900">
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              <span className="ai-blob" style={{ width: 260, height: 260, left: -80, top: -40, background: "#ef233c" }} />
              <span className="ai-blob" style={{ width: 240, height: 240, right: -90, top: "35%", background: "#7b4dff", animationDelay: "-6s" }} />
              <span className="ai-blob" style={{ width: 200, height: 200, left: "20%", bottom: -70, background: "#f97316", animationDelay: "-11s" }} />
              <span className="absolute inset-0 opacity-50" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.08) 1px, transparent 1px)", backgroundSize: "22px 22px" }} />
            </div>
            <div ref={scrollRef} className="relative flex h-full flex-col gap-4 overflow-y-auto px-4 py-4" aria-live="polite">
              {messages.map((m) => (
                <Bubble
                  key={m.id}
                  message={m}
                  accounts={accounts}
                  buying={buying}
                  onLink={goTo}
                  onBuy={buy}
                  onPage={(p) => goTo(PAGE_PATHS[p])}
                  onHuman={human}
                  onTick={scrollDown}
                  onFeedback={(fb) => setMessages((ms) => ms.map((x) => (x.id === m.id ? { ...x, feedback: fb, fresh: false } : x)))}
                />
              ))}
              {messages.length <= 1 && (
                <div className="grid grid-cols-2 gap-2 pl-10">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={s.label}
                      onClick={() => send(s.text)}
                      className="ai-msg-in rounded-2xl border border-white/10 bg-ink-800/90 px-3 py-2.5 text-left text-[13px] font-semibold backdrop-blur hover:border-red-400/60"
                      style={{ animationDelay: `${0.15 + i * 0.07}s` }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
              {sending && (
                <div className="flex items-end gap-2">
                  <Avatar />
                  <div className="rounded-[20px_20px_20px_6px] border border-white/10 bg-ink-700 px-4 py-3">
                    <span className="flex items-center gap-1.5" aria-label="Cuenta AI ap ekri">
                      {[0, 1, 2].map((i) => (
                        <span key={i} className="ai-typing h-[7px] w-[7px] rounded-full bg-white/50" style={{ animationDelay: `${i * 0.18}s` }} />
                      ))}
                    </span>
                    {slow && <div className="mt-1.5 text-[11px] text-white/50">Cuenta AI ap chèche bon repons lan…</div>}
                  </div>
                </div>
              )}
              {error && <div className="rounded-xl bg-hot/10 px-3 py-2 text-xs text-hot">{error}</div>}
            </div>
          </div>

          {/* Zòn pou ekri */}
          <div className="shrink-0 border-t border-white/10 bg-ink-800 px-3 pt-2.5" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 12px)" }}>
            {WHATSAPP_NUMBER && (
              <div className="no-scrollbar mb-2.5 flex gap-2 overflow-x-auto">
                <button onClick={() => human("")} className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand-400">
                  <User size={13} /> Pale ak yon moun
                </button>
                <a href={whatsappLink("Bonjou Store Cuenta FF, mwen bezwen èd.")} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#25d366]/15 px-3 py-1.5 text-xs font-semibold text-[#25d366]">
                  <MessageCircle size={13} /> WhatsApp
                </a>
              </div>
            )}
            {pendingImage && (
              <div className="mb-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-ink-700 p-2">
                <img src={pendingImage} alt="" className="h-12 w-12 rounded-xl object-cover" />
                <span className="flex-1 text-xs text-white/55">Foto a pare. Ekri yon mesaj oswa voye l konsa.</span>
                <button onClick={() => setPendingImage(null)} aria-label="Retire foto a" className="p-1.5 text-white/55">
                  <X size={16} />
                </button>
              </div>
            )}
            <input
              ref={photoRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                pickPhoto(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className={`flex items-center gap-1.5 rounded-full border bg-ink-700 px-1.5 py-1.5 ${listening ? "border-hot" : "border-white/10"}`}>
              <button onClick={() => photoRef.current?.click()} disabled={sending} aria-label="Voye yon foto" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/55">
                <ImageIcon size={18} />
              </button>
              <input
                id="assistant-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder={listening ? "M ap koute w…" : "Ekri mesaj ou…"}
                disabled={sending}
                maxLength={1000}
                aria-label="Mesaj ou"
                className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-white outline-none placeholder:text-white/35"
              />
              {SpeechRec && !input.trim() && !pendingImage ? (
                <button onClick={toggleMic} disabled={sending} aria-label={listening ? "Sispann koute" : "Pale"} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${listening ? "bg-hot" : "bg-white/10"}`}>
                  {listening ? <Square size={14} fill="currentColor" /> : <Mic size={18} />}
                </button>
              ) : (
                <button
                  onClick={() => send()}
                  disabled={sending || (!input.trim() && !pendingImage)}
                  aria-label="Voye"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition ${(input.trim() || pendingImage) && !sending ? "bg-gradient-to-br from-red-500 to-brand-600" : "bg-white/10"}`}
                >
                  <ArrowUp size={18} />
                </button>
              )}
            </div>
            <p className="pt-1.5 text-center text-[10px] text-white/30">Cuenta AI ka fè erè. Pa janm bay modpas ou nan chat la.</p>
          </div>
        </div>
      </div>
    </>
  );
}

// Yon sèl bouton "Èd" ki ouvri yon ti meni: asistan an oswa WhatsApp
export default function SupportFab() {
  const [menu, setMenu] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(false);
  if (!ASSISTANT_ENABLED && !WHATSAPP_NUMBER) return null;

  const openChat = () => {
    setMenu(false);
    setChatOpen(true);
  };
  const option = (icon, title, sub, onClick, href) => {
    const inner = (
      <>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl">{icon}</span>
        <span className="flex min-w-0 flex-col text-left leading-tight">
          <span className="text-sm font-bold">{title}</span>
          <span className="text-[11px] text-white/50">{sub}</span>
        </span>
        <ChevronRight size={16} className="ml-auto shrink-0 text-white/40" />
      </>
    );
    const cls = "flex w-full items-center gap-3 rounded-xl bg-ink-700 px-3 py-2.5 hover:bg-ink-600";
    return href ? (
      <a href={href} target="_blank" rel="noreferrer" className={cls} onClick={() => setMenu(false)}>{inner}</a>
    ) : (
      <button type="button" className={cls} onClick={onClick}>{inner}</button>
    );
  };

  return (
    <>
      {menu && <div className="fixed inset-0 z-40" onClick={() => setMenu(false)} />}
      {menu && (
        <div className="ai-menu fixed bottom-24 right-5 z-40 flex w-[250px] flex-col gap-1.5 rounded-2xl border border-white/10 bg-ink-800 p-2 shadow-[0_12px_40px_rgba(0,0,0,.45)]">
          <div className="px-2 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wide text-white/45">Ou bezwen èd?</div>
          {ASSISTANT_ENABLED &&
            option(
              <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-red-500 to-brand-600"><Sparkles size={20} /></span>,
              "Cuenta AI",
              "Repons touswit, 24/24",
              openChat,
            )}
          {WHATSAPP_NUMBER &&
            option(
              <span className="flex h-full w-full items-center justify-center bg-[#25d366]"><MessageCircle size={20} fill="currentColor" /></span>,
              "WhatsApp",
              "Pale ak ekip la",
              null,
              whatsappLink("Bonjou Store Cuenta FF, mwen bezwen èd."),
            )}
        </div>
      )}
      {!chatOpen && (
        <button
          type="button"
          onClick={() => (ASSISTANT_ENABLED && !WHATSAPP_NUMBER ? openChat() : setMenu((v) => !v))}
          aria-label="Ou bezwen èd?"
          aria-expanded={menu}
          className={`fixed bottom-5 right-5 z-40 flex h-[54px] w-[54px] items-center justify-center rounded-full transition ${
            menu ? "border border-white/10 bg-ink-800" : "ai-fab bg-gradient-to-br from-red-500 to-brand-600"
          }`}
        >
          {menu ? <X size={22} /> : <MessageCircle size={24} />}
          {unread && !menu && <span className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-hot" />}
        </button>
      )}
      <AssistantWindow open={chatOpen} setOpen={setChatOpen} onUnread={setUnread} />
    </>
  );
}
