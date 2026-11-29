import { useMemo, useRef, useState } from "react";
import {
  ChevronLeft, ChevronRight, Crown, CreditCard, Flame, KeyRound, Medal, MousePointerClick, ShieldCheck, Sparkles, Star,
  Trophy, TrendingUp, Wallet, X,
} from "lucide-react";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { currentSearch, navigate, useLocation } from "../lib/router.js";
import { money } from "../lib/format.js";
import AccountCard from "../components/AccountCard.jsx";
import { PageLoader, SectionTitle } from "../components/ui.jsx";
import PosterHero from "../components/PosterHero.jsx";


const RANK_TILES = [
  { rank: "Grandmaster", icon: Crown, color: "text-amber-300" },
  { rank: "Heroic", icon: Trophy, color: "text-rose-300" },
  { rank: "Diamond", icon: Sparkles, color: "text-sky-300" },
  { rank: "Platinum", icon: Medal, color: "text-teal-200" },
  { rank: "Gold", icon: Star, color: "text-yellow-300" },
  { rank: "", icon: Flame, color: "text-brand-400", label: "Tout kont" },
];

const TIERS = [1000, 2500, 5000, 10000];

const LEVEL_TIERS = [
  { min: 40, chip: "bg-sky-500 text-white", on: "bg-sky-500/20 text-white ring-1 ring-sky-400" },
  { min: 60, chip: "bg-brand text-white", on: "bg-brand/25 text-white ring-1 ring-brand-400" },
  { min: 70, chip: "bg-amber-400 text-ink-900", on: "bg-amber-400/20 text-white ring-1 ring-amber-400" },
];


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
  const minLevel = Number(params.get("lv")) || 0;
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
        (!minLevel || (a.level || 0) >= minLevel) &&
        (!q || `${a.title} ${a.rank} ${a.skins} ${a.level} ${a.region}`.toLowerCase().includes(q)),
    );
  }, [accounts, q, rank, max, minLevel]);

  if (error) return <div className="mx-auto max-w-6xl px-4 py-20 text-center text-hot">{error.message}</div>;
  if (!accounts) return <PageLoader />;

  const hot = accounts.filter((a) => a.hot || a.oldPrice > a.price).slice(0, 10);
  const hasFilter = Boolean(q || rank || max || minLevel);

  return (
    <div>
      <PosterHero />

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
          {/* Nivo: sit la klase kont yo dapre nivo AI a li sou foto a */}
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {LEVEL_TIERS.map((t) => {
              const count = accounts.filter((a) => (a.level || 0) >= t.min).length;
              const active = minLevel === t.min;
              return (
                <button
                  key={t.min}
                  onClick={() => setFilter("lv", active ? "" : String(t.min))}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition ${active ? "border-transparent " + t.on : "border-white/10 bg-ink-800 hover:border-white/30"}`}
                >
                  <span className={`chip ${t.chip}`}>LV {t.min}+</span>
                  <span className="text-xs font-semibold text-white/50">{count} kont</span>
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
              {minLevel > 0 && <span className="chip bg-white/10 text-white/80">Nivo {minLevel}+</span>}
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
