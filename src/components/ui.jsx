import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Camera, Check, Copy, Flame, Loader2, X } from "lucide-react";
import { compressImage } from "../lib/image.js";
import { hueFor } from "../lib/format.js";

/* ---------- Kontèks aplikasyon an: itilizatè, fenèt koneksyon, mesaj ---------- */

export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((text, kind = "ok") => {
    const id = Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  return [toasts, toast];
}

export function Toasts({ toasts }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto max-w-md rounded-xl px-4 py-3 text-sm font-medium shadow-2xl ${
            t.kind === "error" ? "bg-hot text-white" : "bg-white text-ink-900"
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-800 p-5 sm:rounded-3xl ${wide ? "sm:max-w-3xl" : "sm:max-w-md"}`}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Fèmen">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Spinner = ({ size = 18 }) => <Loader2 size={size} className="animate-spin" />;

export function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-white/50">
      <Spinner size={28} />
    </div>
  );
}

// Foto kont lan, oswa yon imaj ak koulè si admin nan pa mete foto
export function Cover({ account, className = "", big }) {
  const img = account?.images?.[0];
  if (img) return <img src={img} alt={account.title} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  const h = hueFor(account?.id);
  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      style={{ background: `radial-gradient(120% 90% at 80% 10%, hsl(${(h + 40) % 360} 90% 55% / .9), transparent 60%), linear-gradient(135deg, hsl(${h} 70% 22%), hsl(${(h + 300) % 360} 80% 12%))` }}
    >
      <Flame className="absolute -right-6 -bottom-6 text-white/10" size={big ? 260 : 140} strokeWidth={1.2} />
      <div className={`relative text-center ${big ? "hidden sm:ml-[40%] sm:block" : ""}`}>
        <div className={`font-black italic tracking-tight text-white drop-shadow ${big ? "text-5xl sm:text-7xl" : "text-3xl"}`}>
          LV {account?.level || "?"}
        </div>
        <div className={`font-bold uppercase tracking-[0.2em] text-white/80 ${big ? "text-sm" : "text-[10px]"}`}>{account?.rank || "Free Fire"}</div>
      </div>
    </div>
  );
}

export function CopyButton({ value, label = "Kopye" }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost !px-3 !py-1.5 text-xs"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* navigatè a pa pèmèt kopye */
        }
      }}
    >
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? "Kopye!" : label}
    </button>
  );
}

const STATUS_STYLE = {
  awaiting_payment: ["Ap tann peman", "bg-sky-400/15 text-sky-300"],
  expired: ["Ekspire", "bg-white/10 text-white/60"],
  pending: ["An verifikasyon", "bg-amber-400/15 text-amber-300"],
  approved: ["Apwouve", "bg-emerald-400/15 text-emerald-300"],
  paid: ["Peye", "bg-amber-400/15 text-amber-300"],
  validated: ["Valide", "bg-emerald-400/15 text-emerald-300"],
  rejected: ["Rejte", "bg-hot/15 text-hot"],
  cancelled: ["Anile", "bg-white/10 text-white/60"],
  available: ["Disponib", "bg-emerald-400/15 text-emerald-300"],
  reserved: ["Rezève", "bg-amber-400/15 text-amber-300"],
  sold: ["Vandi", "bg-brand/20 text-brand-400"],
};

export function StatusBadge({ status }) {
  const [label, cls] = STATUS_STYLE[status] || [status, "bg-white/10"];
  return <span className={`chip ${cls}`}>{label}</span>;
}

export function SectionTitle({ icon: Icon, color = "bg-brand", title, action }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}>
          <Icon size={17} />
        </span>
        <h2 className="text-lg font-bold sm:text-xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

// Chwazi foto ekran peman an (li vin pi piti anvan l voye)
export function ProofPicker({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div>
      {value ? (
        <div className="relative w-fit">
          <img src={value} alt="Prèv peman" className="max-h-56 rounded-xl border border-white/10" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-2 top-2 rounded-lg bg-black/70 p-1.5"
            aria-label="Retire foto a"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 px-4 py-6 text-sm text-white/60 transition hover:border-brand hover:text-white">
          {busy ? <Spinner /> : <Camera size={20} />} Ajoute foto ekran peman an
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true);
              setError("");
              try {
                onChange(await compressImage(file, 1000));
              } catch (err) {
                setError(err.message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      )}
      {error && <p className="mt-1 text-sm text-hot">{error}</p>}
    </div>
  );
}

// Konbyen tan ki rete (mm:ss) jiska yon moman
export function useCountdown(until) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!until) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [until]);
  const left = Math.max(0, (until || 0) - now);
  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  return { left, label: `${mm}:${ss}` };
}
