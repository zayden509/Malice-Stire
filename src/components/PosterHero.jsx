import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { navigate } from "../lib/router.js";
import { DEFAULT_BANNERS } from "../lib/banners.js";
import { LOGO_URL } from "../config.js";
import { Modal } from "./ui.jsx";

const AUTOPLAY_MS = 4000;

// Ti etensèl dife ki monte nan fon bànyè a (pozisyon fiks pou yo pa chanje chak fwa)
const EMBERS = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 53) % 100}%`,
  delay: `${((i * 7) % 18) / 3}s`,
  duration: `${5 + ((i * 3) % 5)}s`,
  size: 2 + (i % 3),
}));

// Pozisyon yon afich parapò ak sa ki aktif la: -1 = agòch, 0 = aktif, 1 = adwat…
function offsetOf(k, active, n) {
  let d = k - active;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}

function posterStyle(d) {
  const a = Math.abs(d);
  return {
    transform: `translate(-50%, -50%) translateX(${d * 64}%) scale(${1 - a * 0.18}) rotateY(${d * -30}deg)`,
    zIndex: 10 - a,
    opacity: a > 1 ? 0 : 1,
    filter: a ? "brightness(.45) saturate(.8)" : "none",
    pointerEvents: a > 1 ? "none" : "auto",
  };
}

function Brand({ className = "" }) {
  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <img src={LOGO_URL} alt="" className="h-14 w-14 rounded-full ring-2 ring-red-500/70 shadow-[0_0_30px_rgba(239,35,60,.6)] sm:h-16 sm:w-16" />
        <span className="chip bg-red-600 text-white">KONT FREE FIRE</span>
      </div>
      <h1 className="mt-4 text-3xl font-black leading-none tracking-tight sm:text-5xl">
        MALICE <span className="text-red-500">STORE</span>
      </h1>
      <p className="mt-3 max-w-sm text-sm text-white/75 sm:text-base">
        Kont Free Fire verifye. Peye ak MonCash, NatCash oswa Wallet ou. Chak kont vann yon sèl fwa.
      </p>
      <button
        onClick={() => navigate("/#kont")}
        className="btn mt-5 !bg-red-600 !px-6 !py-3 text-white shadow-[0_8px_24px_-8px_rgba(239,35,60,.8)] hover:!bg-red-700"
      >
        Gade kont yo
      </button>
    </div>
  );
}

export default function PosterHero() {
  const [saved] = useWatch((cb) => api.watchBanners(cb), []);
  const items = saved && saved.length ? saved : DEFAULT_BANNERS;
  const n = items.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [zoom, setZoom] = useState(null);
  const swipe = useRef(null);

  const go = useCallback((k) => setActive(((k % n) + n) % n), [n]);

  useEffect(() => {
    if (active >= n) setActive(0);
  }, [n, active]);

  useEffect(() => {
    if (n < 2 || paused || zoom) return undefined;
    const t = setTimeout(() => go(active + 1), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [active, n, paused, zoom, go]);

  // Glise ak dwèt sou telefòn
  const onPointerDown = (e) => {
    swipe.current = { x: e.clientX, moved: false };
  };
  const onPointerUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 40) {
      s.moved = true;
      go(active + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 pt-5" aria-roledescription="carousel" aria-label="Pwomosyon Malice Store">
      <div
        className="relative isolate overflow-hidden rounded-3xl bg-[#07050a]"
        onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setPaused(false)}
      >
        {/* Kontou limyè k ap vire */}
        <div className="hero-ring pointer-events-none absolute inset-[-60%]" />
        <div className="pointer-events-none absolute inset-[1.5px] rounded-[calc(1.5rem-1.5px)] bg-[#07050a]" />
        {/* Fon: afich aktif la flou, ak limyè wouj ak vyolèt */}
        {items.map((b, k) => (
          <img
            key={b.id}
            src={b.image}
            alt=""
            aria-hidden="true"
            className="hero-drift pointer-events-none absolute inset-[1.5px] h-[calc(100%-3px)] w-[calc(100%-3px)] rounded-[calc(1.5rem-1.5px)] object-cover blur-3xl transition-opacity duration-1000"
            style={{ opacity: k === active ? 0.55 : 0 }}
          />
        ))}
        <div className="pointer-events-none absolute inset-[1.5px] rounded-[calc(1.5rem-1.5px)] bg-[radial-gradient(70%_80%_at_20%_50%,rgba(7,5,10,.92),transparent_75%),radial-gradient(50%_60%_at_90%_10%,rgba(220,20,40,.35),transparent_70%),radial-gradient(50%_60%_at_0%_100%,rgba(123,77,255,.3),transparent_70%)]" />
        <div className="hero-sparkles pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden="true">
          {EMBERS.map((e, i) => (
            <span
              key={i}
              className="ember absolute bottom-0 rounded-full"
              style={{ left: e.left, width: e.size, height: e.size, animationDelay: e.delay, animationDuration: e.duration }}
            />
          ))}
        </div>

        <div className="relative grid items-center gap-2 p-4 sm:p-8 lg:grid-cols-[1fr_1.15fr]">
          <Brand className="hidden lg:block" />

          {/* Sèn afich yo */}
          <div
            className="relative h-[330px] touch-pan-y select-none sm:h-[430px]"
            style={{ perspective: "1200px" }}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (swipe.current = null)}
          >
            {items.map((b, k) => {
              const d = offsetOf(k, active, n);
              const isActive = d === 0;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => (isActive ? setZoom(b.image) : go(k))}
                  aria-label={isActive ? "Wè afich la an gran" : `Montre afich ${k + 1}`}
                  className="poster absolute left-1/2 top-1/2 w-[236px] transition-all duration-700 ease-[cubic-bezier(.2,.8,.2,1)] sm:w-[300px]"
                  style={posterStyle(d)}
                >
                  <div className={isActive ? "poster-float" : "poster-float-side"}>
                    <div
                      className={`relative aspect-[4/5] overflow-hidden rounded-2xl ring-1 ring-white/15 ${
                        isActive ? "shadow-[0_30px_80px_-20px_rgba(239,35,60,.75),0_0_0_2px_rgba(239,35,60,.5)]" : "shadow-2xl"
                      }`}
                    >
                      <img
                        src={b.image}
                        alt={`Afich Malice Store ${k + 1}`}
                        draggable="false"
                        className={`h-full w-full object-cover ${isActive ? "poster-zoom" : ""}`}
                      />
                      {isActive && <span className="poster-shine pointer-events-none absolute inset-0" />}
                      {isActive && (
                        <span className="absolute bottom-2 right-2 rounded-lg bg-black/60 p-1.5 text-white/90 backdrop-blur">
                          <Expand size={14} />
                        </span>
                      )}
                    </div>
                    {/* Refleksyon anba afich la */}
                    {isActive && (
                      <div className="poster-reflection pointer-events-none mt-1 hidden aspect-[4/1] overflow-hidden rounded-2xl sm:block">
                        <img src={b.image} alt="" className="h-[400%] w-full -scale-y-100 object-cover object-bottom" />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}

            {n > 1 && (
              <>
                <button
                  onClick={() => go(active - 1)}
                  className="absolute left-0 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75"
                  aria-label="Afich anvan"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={() => go(active + 1)}
                  className="absolute right-0 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75"
                  aria-label="Pwochen afich"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>

          {/* Pwen yo: sa ki aktif la ranpli pandan l ap tann pwochen afich la */}
          {n > 1 && (
            <div className="flex justify-center gap-2 lg:col-start-2">
              {items.map((b, k) => (
                <button
                  key={b.id}
                  onClick={() => go(k)}
                  aria-label={`Montre afich ${k + 1}`}
                  className={`relative h-1.5 overflow-hidden rounded-full bg-white/25 transition-all ${k === active ? "w-10" : "w-3"}`}
                >
                  {k === active && (
                    <span
                      key={`${active}-${paused}`}
                      className="hero-progress absolute inset-y-0 left-0 bg-red-500"
                      style={{ animationDuration: `${AUTOPLAY_MS}ms`, animationPlayState: paused || zoom ? "paused" : "running" }}
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Sou telefòn ak tablèt: logo ak bouton an anba afich yo */}
          <div className="mt-3 flex items-center justify-between gap-3 lg:hidden">
            <div className="flex items-center gap-2.5">
              <img src={LOGO_URL} alt="" className="h-10 w-10 rounded-full ring-2 ring-red-500/70" />
              <div className="text-sm font-black leading-tight">
                MALICE <span className="text-red-500">STORE</span>
                <div className="text-[11px] font-semibold text-white/60">Kont Free Fire verifye</div>
              </div>
            </div>
            <button onClick={() => navigate("/#kont")} className="btn !bg-red-600 !px-4 !py-2.5 text-white">
              Gade kont yo
            </button>
          </div>
        </div>
      </div>

      <Modal open={!!zoom} onClose={() => setZoom(null)} title="Pwomosyon" wide>
        {zoom && <img src={zoom} alt="Afich Malice Store" className="mx-auto max-h-[78vh] rounded-2xl" />}
      </Modal>
    </section>
  );
}
