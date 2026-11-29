import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft, ChevronRight, Crown, CreditCard, Flame, KeyRound, Medal, MousePointerClick, ShieldCheck, Sparkles, Star,
  Trophy, TrendingUp, Wallet, X,
} from "lucide-react";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { currentSearch, linkProps, navigate, useLocation } from "../lib/router.js";
import { discount, money } from "../lib/format.js";
import AccountCard, { PriceTag } from "../components/AccountCard.jsx";
import { Cover, PageLoader, SectionTitle } from "../components/ui.jsx";
import { LOGO_URL } from "../config.js";

// Premye bànyè a: logo Malice Store
function BrandSlide() {
  return (
    <div className="relative h-[300px] overflow-hidden rounded-3xl border border-red-500/30 bg-[#0a0506] sm:h-[340px]">
      <div className="absolute inset-0 bg-[radial-gradient(60%_90%_at_80%_50%,rgba(220,20,40,.45),transparent_70%),radial-gradient(40%_60%_at_10%_100%,rgba(123,77,255,.35),transparent_70%)]" />
      <img
        src={LOGO_URL}
        alt="Logo Malice Store"
        className="absolute -right-10 top-1/2 h-[280px] w-[280px] -translate-y-1/2 rounded-full opacity-40 shadow-[0_0_80px_rgba(239,35,60,.6)] sm:right-10 sm:h-[300px] sm:w-[300px] sm:opacity-100"
      />
      <div className="relative flex h-full max-w-xl flex-col justify-end p-5 sm:justify-center sm:p-10">
        <span className="chip mb-3 w-fit bg-red-600 text-white">KONT FREE FIRE</span>
        <h1 className="text-3xl font-black leading-none tracking-tight sm:text-5xl">
          MALICE <span className="text-red-500">STORE</span>
        </h1>
        <p className="mt-3 max-w-md text-sm text-white/75 sm:text-base">
          Kont Free Fire verifye. Peye ak MonCash, NatCash oswa Wallet ou. Chak kont vann yon sèl fwa.
        </p>
        <div className="mt-5">
          <button onClick={() => navigate("/#kont")} className="btn !bg-red-600 !px-6 !py-3 text-white shadow-[0_8px_24px_-8px_rgba(239,35,60,.8)] hover:!bg-red-700">
            Gade kont yo
          </button>
        </div>
      </div>
    </div>
  );
}

const RANK_TILES = [
  { rank: "Grandmaster", icon: Crown, color: "text-amber-300" },
  { rank: "Heroic", icon: Trophy, color: "text-rose-300" },
  { rank: "Diamond", icon: Sparkles, color: "text-sky-300" },
  { rank: "Platinum", icon: Medal, color: "text-teal-200" },
  { rank: "Gold", icon: Star, color: "text-yellow-300" },
  { rank: "", icon: Flame, color: "text-brand-400", label: "Tout kont" },
];

const TIERS = [1000, 2500, 5000, 10000];

function Hero({ items }) {
  const [i, setI] = useState(0);
  const n = items.length;
  useEffect(() => {
    if (n < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n]);
  if (!n) return null;
  const a = items[i % n];
  const off = discount(a.price, a.oldPrice);
  return (
    <section className="relative mx-auto max-w-6xl px-4 pt-5" aria-roledescription="carousel">
      {a.brand ? <BrandSlide /> : <a
        {...linkProps(`/kont/${a.id}`)}
        className="relative block h-[300px] overflow-hidden rounded-3xl border border-white/10 sm:h-[340px]"
      >
        <Cover account={a} big />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-end p-5 sm:justify-center sm:p-10">
          <span className="chip mb-3 w-fit bg-brand text-white">
            <Flame size={12} fill="currentColor" /> {off ? `PROMO -${off}%` : "KONT VEDÈT"}
          </span>
          <h1 className="max-w-lg text-2xl font-black leading-tight sm:text-4xl">{a.title}</h1>
          <p className="mt-2 max-w-md text-sm text-white/70">
            Nivo {a.level}
            {a.rank ? ` · ${a.rank}` : ""}
            {a.diamonds ? ` · ${a.diamonds} diamond` : ""}. Aksè kont lan livre apre peman an verifye.
          </p>
          <div className="mt-4 flex items-center gap-4">
            <span className="btn-primary whitespace-nowrap">Achte l</span>
            <PriceTag price={a.price} oldPrice={a.oldPrice} large />
          </div>
        </div>
      </a>}
      {n > 1 && (
        <>
          <button
            onClick={() => setI((i - 1 + n) % n)}
            className="absolute left-1 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ink-700 text-white/80 shadow-lg hover:text-white sm:flex"
            aria-label="Bànyè anvan"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => setI((i + 1) % n)}
            className="absolute right-1 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ink-700 text-white/80 shadow-lg hover:text-white sm:flex"
            aria-label="Pwochen bànyè"
          >
            <ChevronRight size={18} />
          </button>
          <div className="mt-3 flex justify-center gap-2">
            {items.map((x, k) => (
              <button
                key={x.id}
                onClick={() => setI(k)}
                aria-label={`Montre bànyè ${k + 1}`}
                className={`h-2 rounded-full transition-all ${k === i % n ? "w-6 bg-brand" : "w-2 bg-white/30"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Scroller({ children }) {
  const ref = useRef(null);
  const by = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-1">
        {children}
      </div>
      <button onClick={() => by(-1)} className="absolute -left-4 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-ink-600 shadow-lg md:flex" aria-label="Agòch">
        <ChevronLeft size={16} />
      </button>
      <button onClick={() => by(1)} className="absolute -right-4 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-ink-600 shadow-lg md:flex" aria-label="Adwat">
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

const STEPS = [
  { icon: MousePointerClick, title: "Chwazi kont lan", text: "Gade foto yo, nivo a, rang lan ak skin yo." },
  { icon: Wallet, title: "Peye", text: "Voye kòb la ak MonCash oswa NatCash, epi mete ID tranzaksyon an." },
  { icon: KeyRound, title: "Resevwa aksè a", text: "Lè admin nan verifye peman an, imel ak modpas la parèt nan Kòmand mwen." },
];

export default function Home() {
  const [accounts, error] = useWatch((cb, onErr) => api.watchListedAccounts(cb, onErr), []);
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const q = (params.get("q") || "").toLowerCase();
  const rank = params.get("rang") || "";
  const max = Number(params.get("max")) || 0;
  const [shown, setShown] = useState(9);

  const setFilter = (key, value) => {
    const p = new URLSearchParams(currentSearch());
    if (value) p.set(key, value);
    else p.delete(key);
    const s = p.toString();
    navigate(`/${s ? `?${s}` : ""}#kont`);
    setTimeout(() => document.getElementById("kont")?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const filtered = useMemo(() => {
    if (!accounts) return [];
    return accounts.filter(
      (a) =>
        (!rank || a.rank === rank) &&
        (!max || a.price <= max) &&
        (!q || `${a.title} ${a.rank} ${a.skins} ${a.level} ${a.region}`.toLowerCase().includes(q)),
    );
  }, [accounts, q, rank, max]);

  if (error) return <div className="mx-auto max-w-6xl px-4 py-20 text-center text-hot">{error.message}</div>;
  if (!accounts) return <PageLoader />;

  const featured = accounts.filter((a) => a.featured).slice(0, 5);
  const heroItems = [{ id: "brand", brand: true }, ...(featured.length ? featured : accounts.slice(0, 3))];
  const hot = accounts.filter((a) => a.hot || a.oldPrice > a.price).slice(0, 10);
  const hasFilter = Boolean(q || rank || max);

  return (
    <div>
      <Hero items={heroItems} />

      <div className="mx-auto max-w-6xl space-y-12 px-4 pt-10">
        <section>
          <SectionTitle icon={Crown} title="Chwazi pa rang" />
          <div className="no-scrollbar -mx-4 grid auto-cols-[110px] grid-flow-col gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid-flow-row sm:grid-cols-6 sm:px-0">
            {RANK_TILES.map((t) => {
              const count = t.rank ? accounts.filter((a) => a.rank === t.rank).length : accounts.length;
              const active = rank === t.rank && (t.rank || !hasFilter);
              return (
                <button
                  key={t.rank || "all"}
                  onClick={() => (t.rank ? setFilter("rang", t.rank) : navigate("/#kont"))}
                  className={`card flex aspect-square flex-col items-center justify-center gap-2.5 transition hover:border-brand/60 ${active ? "border-brand bg-brand/10" : ""}`}
                >
                  <t.icon size={34} className={t.color} strokeWidth={1.6} />
                  <span className="text-xs font-semibold">{t.label || t.rank}</span>
                  <span className="text-[10px] text-white/40">{count} kont</span>
                </button>
              );
            })}
          </div>
        </section>

        {hot.length > 0 && (
          <section id="hot" className="scroll-mt-28">
            <SectionTitle icon={Flame} color="bg-hot" title="Hot Deals" />
            <Scroller>
              {hot.map((a) => (
                <div key={a.id} className="snap-start">
                  <AccountCard account={a} wide />
                </div>
              ))}
            </Scroller>
          </section>
        )}

        <section id="kont" className="scroll-mt-28">
          <SectionTitle
            icon={TrendingUp}
            title={hasFilter ? `Rezilta (${filtered.length})` : "Tout kont yo"}
            action={
              hasFilter && (
                <button onClick={() => navigate("/#kont")} className="btn-ghost !px-3 !py-1.5 text-xs">
                  <X size={14} /> Retire filt yo
                </button>
              )
            }
          />
          {hasFilter && (
            <div className="mb-4 flex flex-wrap gap-2 text-xs">
              {q && <span className="chip bg-white/10 text-white/80">"{q}"</span>}
              {rank && <span className="chip bg-white/10 text-white/80">{rank}</span>}
              {max > 0 && <span className="chip bg-white/10 text-white/80">≤ {money(max)}</span>}
            </div>
          )}
          {filtered.length === 0 ? (
            <div className="card px-6 py-14 text-center text-white/55">
              {accounts.length === 0 ? "Pa gen kont disponib kounye a. Tounen pita!" : "Pa gen kont ki koresponn ak rechèch ou a."}
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.slice(0, shown).map((a) => (
                  <AccountCard key={a.id} account={a} />
                ))}
              </div>
              {filtered.length > shown && (
                <div className="mt-5 text-center">
                  <button onClick={() => setShown((s) => s + 9)} className="btn-ghost text-xs">Montre plis</button>
                </div>
              )}
            </>
          )}
        </section>

        <section>
          <SectionTitle icon={CreditCard} title="Chwazi bidjè ou" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TIERS.map((t) => (
              <button
                key={t}
                onClick={() => setFilter("max", max === t ? "" : String(t))}
                className={`card py-5 text-center transition hover:border-brand/60 ${max === t ? "border-brand bg-brand/10" : ""}`}
              >
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">Jiska</div>
                <div className="mt-1 text-2xl font-black sm:text-3xl">{t.toLocaleString("fr-FR")}</div>
                <div className="text-xs font-semibold text-white/50">HTG</div>
              </button>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle icon={ShieldCheck} color="bg-emerald-500" title="Kijan sa mache" />
          <div className="grid gap-3 sm:grid-cols-3">
            {STEPS.map((s, k) => (
              <div key={s.title} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand-400">
                    <s.icon size={20} />
                  </span>
                  <span className="text-xs font-bold text-white/40">ETAP {k + 1}</span>
                </div>
                <h3 className="mt-3 font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-white/55">{s.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
