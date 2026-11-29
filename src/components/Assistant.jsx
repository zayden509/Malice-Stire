import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { api } from "../backend/index.js";
import { navigate } from "../lib/router.js";
import { LOGO_URL } from "../lib/logo.js";
import { ASSISTANT_ENABLED, WHATSAPP_NUMBER } from "../config.js";

const STORE_KEY = "malice-assistant";
const WELCOME = {
  role: "assistant",
  content: "Bonjou! Mwen se asistan Malice Store. Mwen ka ede w jwenn yon kont pou bidjè ou, oswa reponn kesyon sou peman ak Wallet. Kisa w ap chèche?",
};
const SUGGESTIONS = ["Ki kont mwen ka jwenn ak 5000 HTG?", "Montre m kont Heroic yo", "Kijan pou m peye?", "Kijan Wallet la mache?"];

function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    /* navigatè a bloke sessionStorage */
  }
  return [WELCOME];
}

// Tèks asistan an: liy yo rete, e lyen [Tit](/kont/id) yo vin bouton ki louvri kont lan
function Rich({ text, onLink }) {
  const parts = [];
  const re = /\[([^\]]+)\]\((\/kont\/[\w-]+)\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const [, label, href] = m;
    parts.push(
      <button key={m.index} onClick={() => onLink(href)} className="inline text-left font-semibold text-red-300 underline decoration-red-400/50 underline-offset-2 hover:text-red-200">
        {label}
      </button>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <span className="whitespace-pre-line">{parts}</span>;
}

export default function Assistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(load);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      /* pa grav */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  if (!ASSISTANT_ENABLED) return null;

  async function send(text) {
    const content = text.trim().slice(0, 1000);
    if (!content || busy) return;
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setError("");
    setBusy(true);
    try {
      // Mesaj byenvini an pa voye bay AI a
      const reply = await api.askAssistant(next.filter((m) => m !== WELCOME && m.content !== WELCOME.content));
      setMessages((list) => [...list, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const goTo = (href) => {
    navigate(href);
    if (window.innerWidth < 640) setOpen(false);
  };

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Ouvri asistan an"
          className={`assistant-fab fixed right-5 z-40 flex items-center gap-2 rounded-full bg-gradient-to-br from-red-500 to-brand-600 py-3 pl-3 pr-4 text-sm font-bold text-white shadow-[0_10px_30px_-8px_rgba(239,35,60,.8)] transition hover:scale-105 ${WHATSAPP_NUMBER ? "bottom-24" : "bottom-5"}`}
        >
          <Sparkles size={20} /> Asistan
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Asistan Malice Store"
          className="assistant-panel fixed bottom-3 right-3 z-50 flex h-[min(600px,calc(100dvh-1.5rem))] w-[min(400px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-white/10 bg-ink-800 shadow-2xl"
        >
          <div className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-r from-red-600/25 to-brand/25 px-4 py-3">
            <img src={LOGO_URL} alt="" className="h-9 w-9 rounded-full ring-2 ring-red-500/60" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-black">Asistan Malice Store</div>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Disponib 24/24
              </div>
            </div>
            <button
              onClick={() => {
                setMessages([WELCOME]);
                setError("");
              }}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-white/55 hover:bg-white/10 hover:text-white"
            >
              Nouvo chat
            </button>
            <button onClick={() => setOpen(false)} className="rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Fèmen asistan an">
              <X size={18} />
            </button>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((m, k) => (
              <div key={k} className={`flex gap-2 ${m.role === "user" ? "justify-end" : ""}`}>
                {m.role === "assistant" && (
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-500/20 text-red-300">
                    <Bot size={15} />
                  </span>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === "user" ? "rounded-br-md bg-brand text-white" : "rounded-tl-md bg-ink-700 text-white/90"
                  }`}
                >
                  {m.role === "assistant" ? <Rich text={m.content} onLink={goTo} /> : m.content}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-500/20 text-red-300">
                  <Bot size={15} />
                </span>
                <div className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-ink-700 px-4 py-3" aria-label="Asistan an ap ekri">
                  <span className="typing-dot" />
                  <span className="typing-dot" style={{ animationDelay: ".15s" }} />
                  <span className="typing-dot" style={{ animationDelay: ".3s" }} />
                </div>
              </div>
            )}
            {messages.length === 1 && !busy && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:border-red-400 hover:text-white">
                    {s}
                  </button>
                ))}
              </div>
            )}
            {error && <p className="rounded-xl bg-hot/10 px-3 py-2 text-xs text-hot">{error}</p>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-white/10 p-3"
          >
            <input
              id="assistant-input"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              placeholder="Ekri kesyon ou…"
              aria-label="Kesyon ou"
              className="input !rounded-full !py-2.5"
            />
            <button disabled={busy || !input.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 text-white disabled:opacity-40" aria-label="Voye">
              <Send size={17} />
            </button>
          </form>
          <p className="pb-2 text-center text-[10px] text-white/35">Asistan AI: li ka fè erè. Pa janm bay modpas ou nan chat la.</p>
        </div>
      )}
    </>
  );
}
