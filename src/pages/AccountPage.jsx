import { useState } from "react";
import { ArrowLeft, Crown, Gem, Globe, KeyRound, Lock, ShieldCheck, Shirt, Trophy } from "lucide-react";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { linkProps, navigate } from "../lib/router.js";
import { PriceTag } from "../components/AccountCard.jsx";
import { Cover, PageLoader, useApp } from "../components/ui.jsx";

function Stat({ icon: Icon, label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div className="rounded-xl bg-ink-700 p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/45">
        <Icon size={13} /> {label}
      </div>
      <div className="mt-1 text-sm font-bold">{value}</div>
    </div>
  );
}

export default function AccountPage({ id }) {
  const [account, error] = useWatch((cb, onErr) => api.watchAccount(id, cb, onErr), [id]);
  const { user, openAuth } = useApp();
  const [img, setImg] = useState(0);

  if (error) return <div className="py-20 text-center text-hot">{error.message}</div>;
  if (account === undefined) return <PageLoader />;
  if (!account) return <div className="py-24 text-center text-white/60">Kont sa a pa egziste.</div>;

  const mine = account.status === "reserved" && account.reservedBy === user?.uid;
  const available = account.status === "available";
  const images = account.images || [];

  const buy = () => {
    if (user) navigate(`/achte/${id}`);
    else openAuth("Konekte oswa kreye yon kont pou w ka achte.", () => navigate(`/achte/${id}`));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <a {...linkProps("/")} className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white">
        <ArrowLeft size={16} /> Tounen
      </a>
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10">
            {images.length ? (
              <img src={images[img]} alt={account.title} className="h-full w-full object-cover" />
            ) : (
              <Cover account={account} big />
            )}
            {!available && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                <span className="rounded-xl bg-ink-900 px-5 py-3 text-lg font-black uppercase tracking-widest">
                  {account.status === "sold" ? "Vandi" : "Rezève"}
                </span>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {images.map((src, k) => (
                <button
                  key={k}
                  onClick={() => setImg(k)}
                  className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${k === img ? "border-brand" : "border-transparent opacity-60"}`}
                  aria-label={`Foto ${k + 1}`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          {account.description && (
            <div className="card mt-5 p-5">
              <h2 className="mb-2 font-bold">Deskripsyon</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-white/70">{account.description}</p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h1 className="text-xl font-black leading-snug sm:text-2xl">{account.title}</h1>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Stat icon={Trophy} label="Nivo" value={account.level} />
              <Stat icon={Crown} label="Rang" value={account.rank} />
              <Stat icon={Gem} label="Diamond" value={account.diamonds || null} />
              <Stat icon={Globe} label="Rejyon" value={account.region} />
              <Stat icon={KeyRound} label="Koneksyon" value={account.loginType} />
            </div>
            {account.skins && (
              <div className="mt-2 rounded-xl bg-ink-700 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/45">
                  <Shirt size={13} /> Skin & bundle
                </div>
                <p className="mt-1 text-sm">{account.skins}</p>
              </div>
            )}
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-5">
              <span className="text-sm text-white/55">Pri</span>
              <PriceTag price={account.price} oldPrice={account.oldPrice} large />
            </div>
            {available ? (
              <button onClick={buy} className="btn-primary mt-4 w-full !py-3 text-base">Achte kounye a</button>
            ) : mine ? (
              <a {...linkProps("/komand")} className="btn-ghost mt-4 w-full !py-3">Ou rezève kont sa a · Gade kòmand ou</a>
            ) : (
              <div className="mt-4 rounded-xl bg-white/5 py-3 text-center text-sm font-semibold text-white/60">
                {account.status === "sold" ? "Kont sa a deja vann." : "Yon lòt kliyan rezève kont sa a."}
              </div>
            )}
          </div>
          <div className="card space-y-3 p-5 text-sm text-white/65">
            <p className="flex gap-2.5">
              <Lock size={18} className="mt-0.5 shrink-0 text-brand-400" />
              Imel ak modpas kont lan kache. Ou resevwa yo nan "Kòmand mwen" lè admin nan fin verifye peman ou.
            </p>
            <p className="flex gap-2.5">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-300" />
              Chak kont vann yon sèl fwa. Depi ou peye, kont lan rezève pou ou epi li disparèt sou sit la.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
