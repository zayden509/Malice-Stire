import { useState } from "react";
import { Crown, Expand, Gem, Globe, Images, KeyRound, Lock, ShieldCheck, Shirt, Trophy } from "lucide-react";
import { Lightbox, PhotoGrid, useGallery } from "../components/Gallery.jsx";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { linkProps, navigate } from "../lib/router.js";
import { PriceTag } from "../components/AccountCard.jsx";
import { Cover, PageLoader, Spinner, useApp } from "../components/ui.jsx";
import { AUTO_COVER_ID, isBuyable, realImages } from "../lib/shared.js";
import { RESERVATION_MINUTES } from "../config.js";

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
  const { user, openAuth, toast } = useApp();
  const [img, setImg] = useState(0);
  const [busy, setBusy] = useState(false);
  const [photos] = useWatch((cb, onErr) => api.watchAccountPhotos(id, cb, onErr), [id]);
  const gallery = useGallery();

  if (error) return <div className="py-20 text-center text-hot">{error.message}</div>;
  if (account === undefined) return <PageLoader />;
  if (!account) return <div className="py-24 text-center text-white/60">Kont sa a pa egziste.</div>;

  const available = isBuyable(account);
  const mine = account.status === "reserved" && account.reservedBy === user?.uid && !available;
  // Tout foto yo; kont ki te kreye anvan "Wè tout" la gen foto yo nan account.images
  // Kouvèti otomatik la pa parèt isit la: kliyan an wè vrè foto kont lan sèlman
  const own = (photos || []).filter((p) => p.id !== AUTO_COVER_ID);
  const images = own.length ? own.map((p) => p.image) : realImages(account);
  const shown = images.slice(0, 5);
  const extra = images.length - shown.length;
  const blocked = { sold: "Vandi", pending: "Vandi", reserved: "Rezève" }[account.status];

  // Etap 1: kont lan rezève pou kliyan an, epi li ale peye
  const reserve = async () => {
    setBusy(true);
    try {
      const orderId = await api.reserveAccount(id);
      navigate(`/peye/${orderId}`);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };
  const buy = () => {
    if (user) reserve();
    else openAuth("Konekte oswa kreye yon kont pou w ka achte.", reserve);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10">
            {images.length ? (
              <button onClick={() => gallery.setViewer(img)} className="group block h-full w-full" aria-label="Wè foto a an gran">
                <img src={images[img]} alt={account.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]" />
                <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1.5 text-xs font-bold backdrop-blur">
                  <Expand size={14} /> {img + 1}/{images.length}
                </span>
              </button>
            ) : (
              <Cover account={{ ...account, images }} big />
            )}
            {!available && blocked && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                <span className="rounded-xl bg-ink-900 px-5 py-3 text-lg font-black uppercase tracking-widest">{blocked}</span>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {shown.map((src, k) => {
                const last = k === shown.length - 1 && extra > 0;
                return (
                  <button
                    key={k}
                    onClick={() => (last ? gallery.setGrid(true) : setImg(k))}
                    className={`relative aspect-[4/3] overflow-hidden rounded-lg border-2 ${k === img && !last ? "border-red-500" : "border-transparent"}`}
                    aria-label={last ? `Wè tout ${images.length} foto yo` : `Foto ${k + 1}`}
                  >
                    <img src={src} alt="" className={`h-full w-full object-cover ${k === img || last ? "" : "opacity-60"}`} />
                    {last && (
                      <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 text-sm font-black">
                        +{extra + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          {images.length > 0 && (
            <button
              onClick={() => gallery.setGrid(true)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 py-3 text-sm font-bold text-red-300 transition hover:bg-red-500/20"
            >
              <Images size={18} /> Wè tout foto kont lan ({images.length})
            </button>
          )}
          {gallery.grid && (
            <PhotoGrid photos={images} title={account.title} onClose={() => gallery.setGrid(false)} onOpen={(k) => gallery.setViewer(k)} />
          )}
          {gallery.viewer !== null && (
            <Lightbox photos={images} index={gallery.viewer} onIndex={gallery.setViewer} onClose={() => gallery.setViewer(null)} />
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
              <>
                <button onClick={buy} disabled={busy} className="btn-primary mt-4 w-full !py-3 text-base">
                  {busy && <Spinner />} Achte kounye a
                </button>
                <p className="mt-2 text-center text-xs text-white/45">
                  Kont lan ap rezève pou ou pandan {RESERVATION_MINUTES} minit pou w peye.
                </p>
              </>
            ) : mine ? (
              <a {...linkProps(`/peye/${account.orderId}`)} className="btn-primary mt-4 w-full !py-3">Ou rezève kont sa a · Peye kounye a</a>
            ) : (
              <div className="mt-4 rounded-xl bg-white/5 py-3 text-center text-sm font-semibold text-white/60">
                {account.status === "reserved" ? "Yon lòt kliyan rezève kont sa a. Tounen pita." : "Kont sa a deja vann."}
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
              Chak kont vann yon sèl fwa. Depi ou klike "Achte", kont lan rezève pou ou epi li disparèt sou sit la.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
