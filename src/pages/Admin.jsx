import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Bell, Check, Eye, EyeOff, Image as ImageIcon, ImagePlus, Lock, Pencil, Plus, RotateCcw, Shield, Trash2, X } from "lucide-react";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { compressImage } from "../lib/image.js";
import { ago, money } from "../lib/format.js";
import { AUTO_COVER_ID, LOGIN_TYPES, MAX_PHOTOS, RANKS, isReservationOver } from "../lib/shared.js";
import { makeCover } from "../lib/coverMaker.js";
import { CURRENCY } from "../config.js";

// Kouvèti sit la fè otomatikman a pati ekran pwofil kont lan
const AUTO_ID = AUTO_COVER_ID;
import { DEFAULT_BANNERS, MAX_BANNERS } from "../lib/banners.js";
import { Cover, Modal, PageLoader, Spinner, StatusBadge, useApp } from "../components/ui.jsx";

/* ---------------- Prèv peman ---------------- */

function ProofButton({ kind, id }) {
  const { toast } = useApp();
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const open = async () => {
    setBusy(true);
    try {
      const img = await api.getProof(kind, id);
      if (!img) toast("Pa gen foto prèv.", "error");
      else setImage(img);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button onClick={open} disabled={busy} className="btn-ghost !px-3 !py-1.5 text-xs">
        {busy ? <Spinner size={14} /> : <ImageIcon size={14} />} Wè prèv la
      </button>
      <Modal open={!!image} onClose={() => setImage(null)} title="Prèv peman" wide>
        {image && <img src={image} alt="Prèv peman" className="mx-auto max-h-[75vh] rounded-xl" />}
      </Modal>
    </>
  );
}

/* ---------------- Kòmand ---------------- */

function OrderRow({ order, account }) {
  const { toast } = useApp();
  const [busy, setBusy] = useState("");
  const act = async (kind) => {
    let reason = "";
    const wallet = order.methodId === "wallet";
    const what = wallet ? `Kliyan an peye ak balans Wallet li (${money(order.price)}).` : `Ou verifye ou resevwa ${money(order.price)} sou ${order.methodName} (ID ${order.reference})?`;
    if (kind === "validate" && !confirm(`${what}\nKliyan an ap wè imel ak modpas kont lan.`)) return;
    if (kind === "reject") {
      reason = prompt(
        `Poukisa w ap rejte kòmand sa a? (kliyan an ap wè l)${wallet ? "\nKòb la ap retounen sou Wallet li." : ""}`,
        wallet ? "Kont lan pa disponib ankò." : "Nou pa jwenn peman an.",
      );
      if (reason === null) return;
    }
    setBusy(kind);
    try {
      if (kind === "validate") await api.validateOrder(order.id);
      else await api.rejectOrder(order.id, reason);
      toast(kind === "validate" ? "Kòmand lan valide. Kliyan an resevwa aksè a." : "Kòmand lan rejte. Kont lan retounen sou sit la.");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy("");
    }
  };
  return (
    <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg">
        <Cover account={account || { id: order.accountId, images: order.accountImage ? [order.accountImage] : [] }} />
      </div>
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <span className="text-xs text-white/40">{ago(order.createdAt)}</span>
        </div>
        <div className="mt-1 font-bold">{order.accountTitle}</div>
        <div className="mt-0.5 grid gap-x-4 text-white/60 sm:grid-cols-2">
          <span>Kliyan: {order.email}</span>
          <span>{money(order.price)}{order.methodName ? ` · ${order.methodName}` : ""}</span>
          {order.reference && <span>ID tranzaksyon: <b className="text-white">{order.reference}</b></span>}
          {order.senderPhone && <span>Telefòn: <b className="text-white">{order.senderPhone}</b></span>}
        </div>
        {order.reason && <div className="mt-1 text-xs text-hot">Rezon: {order.reason}{order.refunded ? " (ranbouse sou Wallet)" : ""}</div>}
      </div>
      {order.status === "pending" && (
        <div className="flex shrink-0 flex-wrap gap-2">
          {order.methodId !== "wallet" && <ProofButton kind="order" id={order.id} />}
          <button onClick={() => act("validate")} disabled={!!busy} className="btn-primary !bg-emerald-500 hover:!bg-emerald-600">
            {busy === "validate" ? <Spinner /> : <Check size={16} />} Valide
          </button>
          <button onClick={() => act("reject")} disabled={!!busy} className="btn-danger">
            {busy === "reject" ? <Spinner /> : <X size={16} />} Rejte
          </button>
        </div>
      )}
    </div>
  );
}

function OrdersTab({ orders, accounts }) {
  const [filter, setFilter] = useState("pending");
  const byId = useMemo(() => Object.fromEntries(accounts.map((a) => [a.id, a])), [accounts]);
  const list = filter === "all" ? orders : orders.filter((o) => o.status === filter);
  const tabs = [["pending", "Pou verifye"], ["awaiting_payment", "Ap tann peman"], ["validated", "Valide"], ["rejected", "Rejte"], ["all", "Tout"]];
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setFilter(k)} className={`btn !px-3 !py-1.5 text-xs ${filter === k ? "bg-white text-ink-900" : "bg-white/[0.06]"}`}>
            {label} ({k === "all" ? orders.length : orders.filter((o) => o.status === k).length})
          </button>
        ))}
      </div>
      {filter === "awaiting_payment" && (
        <p className="mb-3 text-xs text-white/45">Kliyan sa yo klike "Achte" men yo poko voye peman. Kont lan libere poukont li apre 30 minit.</p>
      )}
      {list.length === 0 ? (
        <div className="card py-12 text-center text-white/50">Pa gen kòmand isit la.</div>
      ) : (
        <div className="space-y-3">
          {list.map((o) => (
            <OrderRow key={o.id} order={o} account={byId[o.accountId]} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Depo Wallet ---------------- */

function DepositsTab({ deposits }) {
  const { toast } = useApp();
  const [filter, setFilter] = useState("pending");
  const [busy, setBusy] = useState("");
  const list = filter === "all" ? deposits : deposits.filter((d) => d.status === filter);
  const act = async (d, kind) => {
    let reason = "";
    if (kind === "approve" && !confirm(`Ou verifye ou resevwa ${money(d.amount)} sou ${d.methodName} (ID ${d.reference})?\nKòb la ap ajoute sou balans ${d.email}.`)) return;
    if (kind === "reject") {
      reason = prompt("Poukisa w ap rejte depo sa a? (kliyan an ap wè l)", "Nou pa jwenn peman an.");
      if (reason === null) return;
    }
    setBusy(d.id + kind);
    try {
      if (kind === "approve") await api.approveDeposit(d.id);
      else await api.rejectDeposit(d.id, reason);
      toast(kind === "approve" ? "Depo a apwouve. Balans kliyan an ajou." : "Depo a rejte.");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy("");
    }
  };
  const tabs = [["pending", "Pou verifye"], ["approved", "Apwouve"], ["rejected", "Rejte"], ["all", "Tout"]];
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setFilter(k)} className={`btn !px-3 !py-1.5 text-xs ${filter === k ? "bg-white text-ink-900" : "bg-white/[0.06]"}`}>
            {label} ({k === "all" ? deposits.length : deposits.filter((d) => d.status === k).length})
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="card py-12 text-center text-white/50">Pa gen depo isit la.</div>
      ) : (
        <div className="space-y-3">
          {list.map((d) => (
            <div key={d.id} className="card flex flex-col gap-3 p-4 text-sm sm:flex-row sm:items-center">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <StatusBadge status={d.status} />
                  <span className="text-xs text-white/40">{ago(d.createdAt)}</span>
                </div>
                <div className="mt-1 text-lg font-black">{money(d.amount)}</div>
                <div className="grid gap-x-4 text-white/60 sm:grid-cols-2">
                  <span>Kliyan: {d.email}</span>
                  <span>{d.methodName}</span>
                  <span>ID tranzaksyon: <b className="text-white">{d.reference}</b></span>
                  <span>Telefòn: <b className="text-white">{d.senderPhone}</b></span>
                </div>
                {d.reason && <div className="mt-1 text-xs text-hot">Rezon: {d.reason}</div>}
              </div>
              <div className="flex flex-wrap gap-2">
                <ProofButton kind="deposit" id={d.id} />
                {d.status === "pending" && (
                  <>
                    <button onClick={() => act(d, "approve")} disabled={!!busy} className="btn-primary !bg-emerald-500 hover:!bg-emerald-600">
                      {busy === d.id + "approve" ? <Spinner /> : <Check size={16} />} Apwouve
                    </button>
                    <button onClick={() => act(d, "reject")} disabled={!!busy} className="btn-danger">
                      {busy === d.id + "reject" ? <Spinner /> : <X size={16} />} Rejte
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Kont ---------------- */

const EMPTY = {
  title: "", description: "", level: "", rank: "Heroic", region: "Ameriken", diamonds: "", skins: "",
  loginType: LOGIN_TYPES[0], price: "", oldPrice: "", featured: false, hot: false, images: [],
};

function AccountForm({ initial, onClose }) {
  const { toast } = useApp();
  const [data, setData] = useState(initial?.data || EMPTY);
  const [secret, setSecret] = useState(initial?.secret || { login: "", password: "", notes: "" });
  const [photos, setPhotos] = useState(initial?.photos || []);
  const [progress, setProgress] = useState("");
  const [autoCover, setAutoCover] = useState(!initial || initial.photos?.[0]?.id === AUTO_ID);
  const [reading, setReading] = useState(null); // rezilta lekti AI a
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setData((d) => ({ ...d, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const setS = (k) => (e) => setSecret((s) => ({ ...s, [k]: e.target.value }));

  // Fè (oswa refè) kouvèti otomatik la ak premye foto kont lan (ekran pwofil la)
  async function withCover(list, values = data) {
    const own = list.filter((p) => p.id !== AUTO_ID);
    if (!own.length) return own;
    const image = await makeCover({ screenshot: own[0].image, rank: values.rank, level: values.level, price: values.price, currency: CURRENCY });
    return [{ id: AUTO_ID, image }, ...own].slice(0, MAX_PHOTOS);
  }
  // AI a li premye foto a (ekran pwofil la) epi li ranpli nivo, rang ak diamond
  async function readPhoto(list = photos) {
    const own = list.filter((p) => p.id !== AUTO_ID);
    if (!own.length) return data;
    setProgress("AI a ap li foto a…");
    try {
      const r = await api.analyzeAccountPhoto(own[0].image);
      setReading(r);
      const next = {
        ...data,
        level: r.level ?? data.level,
        rank: r.rank ?? data.rank,
        diamonds: r.diamonds ?? data.diamonds,
        title: data.title || (r.rank || r.level ? `${r.rank ? `Kont ${r.rank}` : "Kont"}${r.level ? ` · Nv.${r.level}` : ""}` : ""),
      };
      setData(next);
      return next;
    } catch (err) {
      setReading({ error: err.message });
      return data;
    } finally {
      setProgress("");
    }
  }

  async function rebuildCover(list = photos, values = data) {
    setProgress("Ap fè kouvèti a…");
    try {
      setPhotos(await withCover(list, values));
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress("");
    }
  }

  // Foto yo prepare youn apre lòt pou telefòn nan pa bloke ak anpil foto
  async function addImages(e) {
    const files = [...e.target.files].slice(0, MAX_PHOTOS - photos.length - (autoCover ? 1 : 0));
    e.target.value = "";
    setError("");
    let list = photos;
    for (let k = 0; k < files.length; k++) {
      setProgress(`Ap prepare foto ${k + 1}/${files.length}…`);
      try {
        const image = await compressImage(files[k], 1080);
        list = [...list, { id: `p${Date.now().toString(36)}${k}`, image }].slice(0, MAX_PHOTOS);
        setPhotos(list);
      } catch (err) {
        setError(err.message);
      }
    }
    // Premye foto a: AI a li l, epi kouvèti a fèt ak sa l li
    const firstOwn = list.find((p) => p.id !== AUTO_ID);
    const isNewSource = firstOwn && !photos.some((p) => p.id === firstOwn.id);
    const values = isNewSource ? await readPhoto(list) : data;
    if (autoCover && list.length && list[0].id !== AUTO_ID) await rebuildCover(list, values);
    setProgress("");
  }
  // Mete yon foto premye nan foto kont lan (li vin sous kouvèti otomatik la)
  const useForCover = (k) => {
    const own = photos.filter((p) => p.id !== AUTO_ID);
    const chosen = photos[k];
    rebuildCover([chosen, ...own.filter((p) => p.id !== chosen.id)]);
  };
  const movePhoto = (k, to) =>
    setPhotos((list) => {
      const next = [...list];
      const [p] = next.splice(k, 1);
      next.splice(to, 0, p);
      return next;
    });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      let list = photos;
      if (autoCover) {
        setProgress("Ap fè kouvèti a…");
        list = await withCover(photos);
        setProgress("");
      } else {
        list = photos.filter((p) => p.id !== AUTO_ID);
      }
      await api.saveAccount({ id: initial?.id, data, secret, photos: list });
      toast(initial?.id ? "Kont lan modifye." : "Kont lan ajoute sou sit la.");
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="label !mb-0">Foto kont lan ({photos.length}/{MAX_PHOTOS})</span>
          {progress && <span className="flex items-center gap-1.5 text-xs text-white/60"><Spinner size={12} /> {progress}</span>}
        </div>
        <p className="mb-2 text-xs text-white/45">
          Mete foto tout sa ki nan kont lan: skin, bundle, zam, pèsonaj, emote… Kliyan an wè tout yo ak bouton "Wè tout".
          Pa mete foto ki montre imel, modpas oswa nimewo telefòn.
        </p>
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-amber-400/25 bg-gradient-to-r from-red-600/15 to-amber-400/10 p-3">
          <label className="flex flex-1 items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={autoCover}
              onChange={(e) => {
                setAutoCover(e.target.checked);
                if (e.target.checked) rebuildCover();
                else setPhotos((list) => list.filter((p) => p.id !== AUTO_ID));
              }}
              className="mt-0.5 h-4 w-4 accent-brand"
            />
            <span>
              <b>✨ Kouvèti otomatik Store Cuenta FF</b>
              <span className="block text-xs text-white/55">
                Sit la fè kouvèti a poukont li ak premye foto ou mete a (ekran pwofil la), rang lan, nivo a ak pri a.
              </span>
            </span>
          </label>
          {autoCover && photos.some((p) => p.id !== AUTO_ID) && (
            <button type="button" onClick={() => rebuildCover()} disabled={!!progress} className="btn-ghost !px-3 !py-1.5 text-xs">
              Refè kouvèti a
            </button>
          )}
          {photos.some((p) => p.id !== AUTO_ID) && (
            <button
              type="button"
              disabled={!!progress}
              onClick={async () => {
                const values = await readPhoto();
                if (autoCover) await rebuildCover(photos, values);
              }}
              className="btn-ghost !px-3 !py-1.5 text-xs"
            >
              🔍 Li foto a ak AI
            </button>
          )}
        </div>
        {reading && (
          <div className={`mb-3 rounded-xl border p-3 text-sm ${reading.error ? "border-hot/40 bg-hot/10 text-hot" : "border-emerald-400/30 bg-emerald-400/5"}`}>
            {reading.error ? (
              reading.error
            ) : (
              <>
                <div className="font-semibold text-emerald-300">
                  🤖 AI a li foto a{reading.demo ? " (egzanp nan apèsi a)" : ""}:
                </div>
                <div className="mt-1 text-white/80">
                  {[reading.level && `Nivo ${reading.level}`, reading.rank, reading.diamonds != null && `${reading.diamonds} diamond`, reading.likes != null && `${reading.likes.toLocaleString("fr-FR")} like`, reading.nickname]
                    .filter(Boolean)
                    .join(" · ") || "Li pa jwenn enfòmasyon klè."}
                </div>
                {!reading.isProfile && <div className="mt-1 text-amber-200">⚠️ Sa pa sanble yon ekran pwofil Free Fire.</div>}
                {reading.contact && (
                  <div className="mt-2 rounded-lg bg-hot/15 px-3 py-2 text-hot">
                    ⚠️ Foto a gen yon kontak sou li: « {reading.contact} ». Koupe oswa kache l anvan w pibliye, pou kliyan pa ale achte dirèk nan men vandè a.
                  </div>
                )}
                <div className="mt-1 text-xs text-white/45">Tcheke nivo a ak rang lan anba a: ou ka korije yo.</div>
              </>
            )}
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos.map((p, k) => (
            <div key={p.id} className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-white/10">
              <img src={p.image} alt={`Foto ${k + 1}`} className="h-full w-full object-cover" />
              {p.id === AUTO_ID ? (
                <span className="chip absolute bottom-1 left-1 bg-gradient-to-r from-red-600 to-amber-500 text-white">✨ Kouvèti otomatik</span>
              ) : autoCover ? (
                k === 1 ? (
                  <span className="chip absolute bottom-1 left-1 bg-black/70 text-white">Sous kouvèti a</span>
                ) : (
                  <button type="button" onClick={() => useForCover(k)} className="chip absolute bottom-1 left-1 bg-black/70 text-white hover:bg-red-600">
                    Sèvi pou kouvèti
                  </button>
                )
              ) : k === 0 ? (
                <span className="chip absolute bottom-1 left-1 bg-red-600 text-white">Kouvèti</span>
              ) : (
                <button type="button" onClick={() => movePhoto(k, 0)} className="chip absolute bottom-1 left-1 bg-black/70 text-white hover:bg-red-600">
                  Fè l kouvèti
                </button>
              )}
              <div className="absolute right-1 top-1 flex gap-1">
                {k > (autoCover ? 2 : 0) && (
                  <button type="button" onClick={() => movePhoto(k, k - 1)} className="rounded-md bg-black/70 p-1" aria-label="Mete l anvan">
                    <ArrowUp size={12} className="-rotate-90" />
                  </button>
                )}
                <button type="button" onClick={() => setPhotos((list) => list.filter((_, j) => j !== k))} className="rounded-md bg-black/70 p-1" aria-label="Retire foto">
                  <X size={12} />
                </button>
              </div>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/20 text-center text-xs text-white/55 hover:border-brand hover:text-white">
              <ImagePlus size={20} /> Ajoute foto
              <span className="text-[10px] text-white/35">ou ka chwazi plizyè</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={addImages} />
            </label>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="f-title">Tit</label>
          <input id="f-title" className="input" required value={data.title} onChange={set("title")} placeholder="Egz: Heroic · Evo Gun M1014" />
        </div>
        <div>
          <label className="label" htmlFor="f-level">Nivo</label>
          <input id="f-level" type="number" min="0" className="input" value={data.level} onChange={set("level")} />
        </div>
        <div>
          <label className="label" htmlFor="f-rank">Rang</label>
          <select id="f-rank" className="input" value={data.rank} onChange={set("rank")}>
            <option value="">—</option>
            {RANKS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-dia">Diamond</label>
          <input id="f-dia" type="number" min="0" className="input" value={data.diamonds} onChange={set("diamonds")} />
        </div>
        <div>
          <label className="label" htmlFor="f-region">Rejyon</label>
          <input id="f-region" className="input" value={data.region} onChange={set("region")} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="f-skins">Skin & bundle</label>
          <input id="f-skins" className="input" value={data.skins} onChange={set("skins")} placeholder="Egz: M1014 Evo Max, Bundle Cobra…" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="f-desc">Deskripsyon</label>
          <textarea id="f-desc" rows={3} className="input" value={data.description} onChange={set("description")} />
        </div>
        <div>
          <label className="label" htmlFor="f-price">Pri (HTG)</label>
          <input id="f-price" type="number" min="1" required className="input" value={data.price} onChange={set("price")} />
        </div>
        <div>
          <label className="label" htmlFor="f-old">Ansyen pri (pou montre rabè)</label>
          <input id="f-old" type="number" min="0" className="input" value={data.oldPrice} onChange={set("oldPrice")} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={data.hot} onChange={set("hot")} className="h-4 w-4 accent-brand" /> Hot Deal
        </label>
      </div>

      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-200">
          <Lock size={16} /> Aksè kont lan (kache: kliyan an wè l sèlman lè w valide kòmand li)
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="f-type">Koneksyon pa</label>
            <select id="f-type" className="input" value={data.loginType} onChange={set("loginType")}>
              {LOGIN_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="f-login">Imel / idantifyan</label>
            <input id="f-login" className="input" required autoComplete="off" value={secret.login} onChange={setS("login")} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="f-pass">Modpas</label>
            <div className="relative">
              <input
                id="f-pass"
                type={show ? "text" : "password"}
                className="input pr-10"
                required
                autoComplete="new-password"
                value={secret.password}
                onChange={setS("password")}
              />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-white/50" aria-label="Montre modpas la">
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="f-notes">Nòt pou achtè a (opsyonèl)</label>
            <textarea id="f-notes" rows={2} className="input" value={secret.notes} onChange={setS("notes")} placeholder="Egz: kòd rekiperasyon, enstriksyon koneksyon…" />
          </div>
        </div>
      </div>

      {error && <p className="text-sm text-hot">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="btn-ghost">Anile</button>
        <button className="btn-primary" disabled={busy || !!progress}>
          {busy && <Spinner />} {initial?.id ? "Anrejistre" : "Pibliye kont lan"}
        </button>
      </div>
    </form>
  );
}

function AccountsTab({ accounts }) {
  const { toast } = useApp();
  const [editing, setEditing] = useState(null); // null | "new" | { id, data, secret }
  const [filter, setFilter] = useState("available");
  // Yon rezèvasyon ki ekspire konte kòm disponib
  const statusOf = (a) => (isReservationOver(a) ? "available" : a.status);
  const list = filter === "all" ? accounts : accounts.filter((a) => statusOf(a) === filter);

  const edit = async (a) => {
    try {
      const [secret, saved] = await Promise.all([api.getSecret(a.id), api.getAccountPhotos(a.id)]);
      // Kont ki te kreye anvan "Wè tout" la: foto yo nan a.images
      const photos = saved.length
        ? saved
        : (a.images || []).map((image, k) => ({ id: a.autoCover && k === 0 ? AUTO_COVER_ID : `old${k}`, image }));
      setEditing({ id: a.id, data: { ...EMPTY, ...a, oldPrice: a.oldPrice || "" }, secret, photos });
    } catch (err) {
      toast(err.message, "error");
    }
  };
  const remove = async (a) => {
    if (!confirm(`Efase "${a.title}" nèt?`)) return;
    try {
      await api.deleteAccount(a.id);
      toast("Kont lan efase.");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const tabs = [["available", "Disponib"], ["reserved", "Rezève"], ["pending", "Peye (pou verifye)"], ["sold", "Vandi"], ["all", "Tout"]];
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setFilter(k)} className={`btn !px-3 !py-1.5 text-xs ${filter === k ? "bg-white text-ink-900" : "bg-white/[0.06]"}`}>
            {label} ({k === "all" ? accounts.length : accounts.filter((a) => statusOf(a) === k).length})
          </button>
        ))}
        <button onClick={() => setEditing("new")} className="btn-primary ml-auto">
          <Plus size={16} /> Ajoute yon kont
        </button>
      </div>
      {list.length === 0 ? (
        <div className="card py-12 text-center text-white/50">Pa gen kont isit la.</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => (
            <div key={a.id} className="card overflow-hidden">
              <div className="relative aspect-video">
                <Cover account={a} />
                <div className="absolute left-2 top-2"><StatusBadge status={statusOf(a) === "pending" ? "paid" : statusOf(a)} /></div>
              </div>
              <div className="p-3">
                <div className="line-clamp-1 text-sm font-semibold">{a.title}</div>
                <div className="mt-0.5 text-xs text-white/50">LV {a.level} · {a.rank} · {money(a.price)}</div>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => edit(a)} className="btn-ghost flex-1 !py-1.5 text-xs"><Pencil size={14} /> Modifye</button>
                  <button onClick={() => remove(a)} className="btn-danger !px-3 !py-1.5 text-xs" aria-label="Efase"><Trash2 size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "Nouvo kont" : "Modifye kont lan"} wide>
        {editing && <AccountForm key={editing.id || "new"} initial={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

/* ---------------- Mwayen peman ---------------- */

/* ---------------- Bànyè (afich paj akèy la) ---------------- */

function BannersTab() {
  const { toast } = useApp();
  const [saved] = useWatch((cb) => api.watchBanners(cb), []);
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(false);
  const usingDefaults = !saved || saved.length === 0;
  const items = list ?? (usingDefaults ? DEFAULT_BANNERS : saved);
  const dirty = list !== null;

  const move = (k, dir) => {
    const next = [...items];
    [next[k], next[k + dir]] = [next[k + dir], next[k]];
    setList(next);
  };
  const add = async (e) => {
    const files = [...e.target.files].slice(0, MAX_BANNERS - items.length);
    e.target.value = "";
    try {
      const imgs = await Promise.all(files.map((f) => compressImage(f, 720)));
      setList([...items, ...imgs.map((image, i) => ({ id: `b${Date.now()}${i}`, image }))]);
    } catch (err) {
      toast(err.message, "error");
    }
  };
  const save = async (next) => {
    setBusy(true);
    try {
      await api.saveBanners(next);
      setList(null);
      toast(next.length ? "Bànyè yo anrejistre. Yo parèt sou paj akèy la." : "Afich orijinal yo retounen.");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (saved === undefined) return <PageLoader />;
  return (
    <div>
      <p className="mb-4 text-sm text-white/55">
        Afich sa yo vire nan gwo bànyè paj akèy la, nan lòd sa a. Sèvi ak imaj vètikal (4:5, egz: 1080 × 1350). Maksimòm {MAX_BANNERS}.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((b, k) => (
          <div key={b.id} className="card overflow-hidden">
            <img src={b.image} alt={`Afich ${k + 1}`} className="aspect-[4/5] w-full object-cover" />
            <div className="flex items-center justify-between gap-1 p-2">
              <span className="text-xs font-bold text-white/50">#{k + 1}</span>
              <div className="flex gap-1">
                <button disabled={k === 0} onClick={() => move(k, -1)} className="btn-ghost !p-1.5" aria-label="Monte l"><ArrowUp size={14} /></button>
                <button disabled={k === items.length - 1} onClick={() => move(k, 1)} className="btn-ghost !p-1.5" aria-label="Desann li"><ArrowDown size={14} /></button>
                <button onClick={() => setList(items.filter((_, j) => j !== k))} className="btn-danger !p-1.5" aria-label="Retire afich la"><Trash2 size={14} /></button>
              </div>
            </div>
          </div>
        ))}
        {items.length < MAX_BANNERS && (
          <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 text-sm text-white/55 hover:border-brand hover:text-white">
            <ImagePlus size={26} /> Ajoute afich
            <input type="file" accept="image/*" multiple className="hidden" onChange={add} />
          </label>
        )}
      </div>
      <div className="mt-5 flex flex-wrap justify-between gap-2">
        {!usingDefaults ? (
          <button onClick={() => save([])} disabled={busy} className="btn-ghost text-xs">
            <RotateCcw size={14} /> Remete afich orijinal yo
          </button>
        ) : <span />}
        <div className="flex gap-2">
          {dirty && <button onClick={() => setList(null)} className="btn-ghost">Anile</button>}
          <button onClick={() => save(items)} disabled={busy || !dirty || items.length === 0} className="btn-primary">
            {busy && <Spinner />} Anrejistre
          </button>
        </div>
      </div>
    </div>
  );
}

function PaymentsTab({ payments }) {
  const { toast } = useApp();
  const [list, setList] = useState(payments);
  const [busy, setBusy] = useState(false);
  const upd = (i, k, v) => setList((l) => l.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  const save = async () => {
    setBusy(true);
    try {
      await api.savePayments(list);
      toast("Mwayen peman yo anrejistre.");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      {list.map((m, i) => (
        <div key={m.id} className="card grid gap-3 p-4 sm:grid-cols-3">
          <div>
            <label className="label">Non</label>
            <input className="input" value={m.name} onChange={(e) => upd(i, "name", e.target.value)} placeholder="MonCash" />
          </div>
          <div>
            <label className="label">Nimewo / kont</label>
            <input className="input" value={m.number} onChange={(e) => upd(i, "number", e.target.value)} placeholder="+509 …" />
          </div>
          <div>
            <label className="label">Non mèt kont lan</label>
            <input className="input" value={m.holder} onChange={(e) => upd(i, "holder", e.target.value)} />
          </div>
          <div className="sm:col-span-3">
            <label className="label">Enstriksyon pou kliyan an</label>
            <textarea rows={2} className="input" value={m.instructions} onChange={(e) => upd(i, "instructions", e.target.value)} />
          </div>
          <div className="flex items-center justify-between sm:col-span-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={m.active !== false} onChange={(e) => upd(i, "active", e.target.checked)} className="h-4 w-4 accent-brand" /> Aktif
            </label>
            <button onClick={() => setList((l) => l.filter((_, j) => j !== i))} className="btn-danger !px-3 !py-1.5 text-xs">
              <Trash2 size={14} /> Retire
            </button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap justify-between gap-2">
        <button
          onClick={() => setList((l) => [...l, { id: `m${Date.now()}`, name: "", number: "", holder: "", instructions: "", active: true }])}
          className="btn-ghost"
        >
          <Plus size={16} /> Ajoute yon mwayen peman
        </button>
        <button onClick={save} disabled={busy} className="btn-primary">{busy && <Spinner />} Anrejistre</button>
      </div>
    </div>
  );
}

/* ---------------- Avi: son + notifikasyon lè gen nouvo travay ---------------- */

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.15);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.16);
    });
  } catch {
    /* navigatè a pa sipòte son */
  }
}

function useNewWorkAlert(count) {
  const last = useRef(null);
  useEffect(() => {
    if (count === null) return;
    document.title = count ? `(${count}) Admin · Store Cuenta FF` : "Store Cuenta FF";
    if (last.current !== null && count > last.current) {
      beep();
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Store Cuenta FF", { body: "Gen yon nouvo kòmand oswa depo pou verifye.", icon: "/favicon.svg" });
      }
    }
    last.current = count;
  }, [count]);
  useEffect(() => () => (document.title = "Store Cuenta FF"), []);
}

function NotifyButton() {
  const supported = typeof window !== "undefined" && "Notification" in window;
  const [perm, setPerm] = useState(supported ? Notification.permission : "denied");
  if (!supported || perm === "granted") return null;
  return (
    <button
      onClick={async () => setPerm(await Notification.requestPermission())}
      className="btn-ghost text-xs"
      disabled={perm === "denied"}
    >
      <Bell size={14} /> {perm === "denied" ? "Notifikasyon bloke" : "Aktive notifikasyon"}
    </button>
  );
}

/* ---------------- Paj admin lan ---------------- */

export default function Admin() {
  const { user } = useApp();
  const isAdmin = !!user?.isAdmin;
  const [accounts, accErr] = useWatch(isAdmin ? (cb, e) => api.watchAllAccounts(cb, e) : null, [isAdmin]);
  const [orders, ordErr] = useWatch(isAdmin ? (cb, e) => api.watchAllOrders(cb, e) : null, [isAdmin]);
  const [deposits, depErr] = useWatch(isAdmin ? (cb, e) => api.watchAllDeposits(cb, e) : null, [isAdmin]);
  const [payments] = useWatch(isAdmin ? (cb) => api.watchPayments(cb) : null, [isAdmin]);
  const [tab, setTab] = useState("orders");
  const pending = orders ? orders.filter((o) => o.status === "pending").length : 0;
  const pendingDeposits = deposits ? deposits.filter((d) => d.status === "pending").length : 0;
  useNewWorkAlert(orders && deposits ? pending + pendingDeposits : null);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-white/60">
        <Shield className="mx-auto mb-3 text-white/30" size={40} />
        Paj sa a se pou admin sèlman.
      </div>
    );
  }
  const err = accErr || ordErr || depErr;
  if (err) return <div className="py-20 text-center text-hot">{err.message}</div>;
  if (!accounts || !orders || !deposits || !payments) return <PageLoader />;

  const revenue = orders.filter((o) => o.status === "validated").reduce((s, o) => s + (o.price || 0), 0);
  const stats = [
    ["Kont disponib", accounts.filter((a) => a.status === "available").length],
    ["Pou verifye", pending + pendingDeposits],
    ["Kont vandi", accounts.filter((a) => a.status === "sold").length],
    ["Lavant total", money(revenue)],
  ];
  const tabs = [
    ["orders", `Kòmand${pending ? ` (${pending})` : ""}`],
    ["deposits", `Depo${pendingDeposits ? ` (${pendingDeposits})` : ""}`],
    ["accounts", "Kont yo"],
    ["banners", "Bànyè"],
    ["payments", "Peman"],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black">
          <Shield size={24} className="text-brand-400" /> Panèl admin
        </h1>
        <NotifyButton />
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card p-4">
            <div className="text-xs text-white/50">{label}</div>
            <div className="mt-1 text-xl font-black">{value}</div>
          </div>
        ))}
      </div>
      <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto rounded-xl bg-ink-800 p-1">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === k ? "bg-brand text-white" : "text-white/60 hover:text-white"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "orders" && <OrdersTab orders={orders} accounts={accounts} />}
      {tab === "deposits" && <DepositsTab deposits={deposits} />}
      {tab === "accounts" && <AccountsTab accounts={accounts} />}
      {tab === "banners" && <BannersTab />}
      {tab === "payments" && <PaymentsTab key={JSON.stringify(payments)} payments={payments} />}
    </div>
  );
}
