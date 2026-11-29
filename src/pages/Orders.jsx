import { useState } from "react";
import { AlertTriangle, Clock, KeyRound, Package, Wallet } from "lucide-react";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { linkProps } from "../lib/router.js";
import { ago, money } from "../lib/format.js";
import { CopyButton, PageLoader, StatusBadge, useApp } from "../components/ui.jsx";

function Credentials({ c }) {
  return (
    <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-4">
      <div className="mb-3 flex items-center gap-2 font-bold text-emerald-300">
        <KeyRound size={18} /> Aksè kont ou
      </div>
      {c.loginType && <div className="mb-2 text-sm text-white/60">Konekte ak: <b className="text-white">{c.loginType}</b></div>}
      <div className="space-y-2">
        {[["Imel / Idantifyan", c.login], ["Modpas", c.password]].map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ink-900 px-3 py-2">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wide text-white/45">{label}</div>
              <div className="break-all font-mono text-sm">{value}</div>
            </div>
            <CopyButton value={value} />
          </div>
        ))}
      </div>
      {c.notes && <p className="mt-3 whitespace-pre-line text-sm text-white/70">{c.notes}</p>}
      <p className="mt-3 flex gap-2 text-xs text-amber-200/80">
        <AlertTriangle size={14} className="mt-0.5 shrink-0" />
        Chanje modpas la epi mete pwòp imel ou sou kont lan touswit, pou kont lan rete pou ou sèl.
      </p>
    </div>
  );
}

// Yon kòmand ki poko peye: li ekspire si kont lan pa rezève pou li ankò
function AwaitingPayment({ order }) {
  const [account] = useWatch((cb, e) => api.watchAccount(order.accountId, cb, e), [order.accountId]);
  const mine = account?.orderId === order.id && account?.status === "reserved";
  if (account === undefined) return null;
  return mine ? (
    <a {...linkProps(`/peye/${order.id}`)} className="btn-primary mt-3 w-full">Kontinye peman an</a>
  ) : (
    <p className="mt-3 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-white/60">
      <Clock size={16} /> Tan rezèvasyon an fini. Kont lan pa rezève pou ou ankò.
    </p>
  );
}

function OrderCard({ order }) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    if (!confirm("Anile kòmand sa a? Kont lan ap retounen sou sit la.")) return;
    setBusy(true);
    try {
      await api.cancelOrder(order.id);
      toast("Kòmand lan anile.");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            <span className="text-xs text-white/40">{ago(order.createdAt)}</span>
          </div>
          <h3 className="mt-1.5 font-bold">{order.accountTitle}</h3>
          <div className="mt-0.5 text-sm text-white/55">
            {money(order.price)}
            {order.methodName ? ` · ${order.methodName}` : ""}
            {order.reference ? ` · ID ${order.reference}` : ""}
          </div>
        </div>
        {order.status === "awaiting_payment" && (
          <button onClick={cancel} disabled={busy} className="btn-ghost !px-3 !py-1.5 text-xs">Anile</button>
        )}
      </div>
      {order.status === "awaiting_payment" && <AwaitingPayment order={order} />}
      {order.status === "pending" && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
          <Clock size={16} /> Admin nan ap verifye peman ou. Aksè kont lan ap parèt isit la.
        </p>
      )}
      {order.status === "rejected" && (
        <p className="mt-3 rounded-xl bg-hot/10 px-3 py-2 text-sm text-hot">
          Peman an pa t verifye{order.reason ? `: ${order.reason}` : "."}{" "}
          {order.refunded ? "" : "Kontakte sipò a si ou te peye."}
        </p>
      )}
      {order.status === "rejected" && order.refunded && (
        <p className="mt-2 flex items-center gap-2 text-sm text-emerald-300">
          <Wallet size={16} /> {money(order.price)} retounen sou balans Wallet ou.
        </p>
      )}
      {order.status === "validated" && order.credentials && <Credentials c={order.credentials} />}
    </div>
  );
}

export default function Orders() {
  const { user, openAuth } = useApp();
  const [orders, error] = useWatch(user ? (cb, onErr) => api.watchMyOrders(user.uid, cb, onErr) : null, [user?.uid]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-4 text-white/70">Konekte pou w wè kòmand ou yo.</p>
        <button className="btn-primary" onClick={() => openAuth()}>Konekte</button>
      </div>
    );
  }
  if (error) return <div className="py-20 text-center text-hot">{error.message}</div>;
  if (!orders) return <PageLoader />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-5 flex items-center gap-2 text-2xl font-black">
        <Package size={24} className="text-brand-400" /> Kòmand mwen
      </h1>
      {orders.length === 0 ? (
        <div className="card px-6 py-14 text-center text-white/55">
          Ou poko achte okenn kont.{" "}
          <a {...linkProps("/")} className="font-semibold text-brand-400 hover:underline">Gade kont yo</a>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      )}
    </div>
  );
}
