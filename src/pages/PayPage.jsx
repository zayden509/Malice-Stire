import { useEffect, useState } from "react";
import { CheckCircle2, Clock, MessageCircle, Smartphone, Wallet } from "lucide-react";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { linkProps, navigate } from "../lib/router.js";
import { money } from "../lib/format.js";
import { realImages, reservationEnds } from "../lib/shared.js";
import { Cover, CopyButton, PageLoader, ProofPicker, Spinner, useApp, useCountdown } from "../components/ui.jsx";
import { whatsappLink } from "../components/WhatsApp.jsx";

function Center({ children }) {
  return <div className="mx-auto max-w-md px-4 py-20 text-center">{children}</div>;
}

// Ekran apre peman an: kliyan an ka avèti admin nan sou WhatsApp
function Paid({ order }) {
  const wa = whatsappLink(
    `Bonjou Store Cuenta FF! Mwen fenk peye yon kont.\n` +
      `Kont: ${order.accountTitle}\nPri: ${money(order.price)}\nPeman: ${order.methodName}` +
      `${order.reference ? `\nID tranzaksyon: ${order.reference}` : ""}\nKòmand: ${order.id}`,
  );
  return (
    <Center>
      <CheckCircle2 className="mx-auto text-emerald-300" size={56} />
      <h1 className="mt-4 text-2xl font-black">Peman an voye!</h1>
      <p className="mt-2 text-white/65">
        Admin nan ap verifye peman ou. Lè l valide, imel ak modpas kont lan ap parèt nan "Kòmand mwen".
      </p>
      <div className="mt-6 flex flex-col gap-2">
        {wa && (
          <a href={wa} target="_blank" rel="noreferrer" className="btn w-full bg-[#25d366] !py-3 text-white hover:brightness-110">
            <MessageCircle size={18} /> Avèti admin nan sou WhatsApp
          </a>
        )}
        <a {...linkProps("/komand")} className="btn-ghost w-full !py-3">Gade kòmand mwen</a>
      </div>
    </Center>
  );
}

export default function PayPage({ orderId }) {
  const { user, profile, openAuth, toast } = useApp();
  const [order, orderErr] = useWatch(user ? (cb, e) => api.watchOrder(orderId, cb, e) : null, [orderId, user?.uid]);
  const accountId = order?.accountId;
  const [account] = useWatch(accountId ? (cb, e) => api.watchAccount(accountId, cb, e) : null, [accountId]);
  const [payments] = useWatch((cb) => api.watchPayments(cb), []);
  const [methodId, setMethodId] = useState("");
  const [reference, setReference] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [proof, setProof] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left, label } = useCountdown(account ? reservationEnds(account) : 0);

  const methods = (payments || []).filter((m) => m.active !== false);
  const method = methods.find((m) => m.id === methodId);
  useEffect(() => {
    if (!methodId && methods.length) setMethodId(methods[0].id);
  }, [methods, methodId]);

  if (!user) {
    return (
      <Center>
        <p className="mb-4 text-white/70">Konekte pou w ka peye.</p>
        <button className="btn-primary" onClick={() => openAuth()}>Konekte</button>
      </Center>
    );
  }
  if (orderErr) return <Center><p className="text-hot">{orderErr.message}</p></Center>;
  if (order === undefined || payments === undefined || (order && account === undefined)) return <PageLoader />;
  if (!order) return <Center><p className="text-white/60">Kòmand sa a pa egziste.</p></Center>;
  if (order.status === "pending") return <Paid order={order} />;
  if (order.status !== "awaiting_payment") {
    return (
      <Center>
        <p className="mb-4 text-white/70">Kòmand sa a pa bezwen peman ankò.</p>
        <a {...linkProps("/komand")} className="btn-primary">Gade kòmand mwen</a>
      </Center>
    );
  }
  const stillMine = account?.orderId === orderId && account?.status === "reserved";
  if (!stillMine) {
    return (
      <Center>
        <Clock className="mx-auto text-white/40" size={48} />
        <h1 className="mt-4 text-xl font-black">Tan rezèvasyon an fini</h1>
        <p className="mt-2 text-white/65">Yon lòt kliyan pran kont sa a pandan ou pa t ko peye.</p>
        <a {...linkProps("/")} className="btn-primary mt-6">Gade lòt kont</a>
      </Center>
    );
  }

  const balance = profile?.balance || 0;
  const run = async (fn, okText) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      toast(okText);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const payExternal = (e) => {
    e.preventDefault();
    run(() => api.payOrder({ orderId, methodId, reference, senderPhone, proof }), "Peman an voye! Admin nan ap verifye l.");
  };
  const payWallet = () => {
    if (!confirm(`Peye ${money(order.price)} ak balans Wallet ou?`)) return;
    run(() => api.payWithWallet(orderId), "Peman an fèt ak balans ou!");
  };
  const cancel = () => {
    if (!confirm("Anile kòmand sa a? Kont lan ap retounen sou sit la.")) return;
    run(async () => {
      await api.cancelOrder(orderId);
      navigate("/");
    }, "Kòmand lan anile.");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">Peye kont lan</h1>
        <div className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold ${left ? "bg-sky-400/15 text-sky-200" : "bg-amber-400/15 text-amber-200"}`}>
          <Clock size={16} />
          {left ? <>Kont lan rezève pou ou: {label}</> : "Tan an fini: peye vit anvan yon lòt moun pran l"}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {/* Peye ak balans Wallet la */}
          <div className="card flex flex-wrap items-center gap-4 p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/20 text-brand-400">
              <Wallet size={22} />
            </span>
            <div className="flex-1">
              <div className="font-bold">Peye ak balans Wallet ou</div>
              <div className="text-sm text-white/55">Balans ou: {money(balance)}</div>
            </div>
            {balance >= order.price ? (
              <button onClick={payWallet} disabled={busy} className="btn-primary">
                {busy && <Spinner />} Peye {money(order.price)}
              </button>
            ) : (
              <a {...linkProps("/wallet")} className="btn-ghost text-xs">Mete kòb sou Wallet</a>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-white/35">
            <span className="h-px flex-1 bg-white/10" /> oswa voye kòb la dirèkteman <span className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={payExternal} className="card space-y-5 p-5">
            <div>
              <span className="label">1. Chwazi mwayen peman</span>
              {methods.length === 0 ? (
                <p className="text-sm text-hot">Pa gen mwayen peman aktif kounye a. Kontakte sipò a.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {methods.map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setMethodId(m.id)}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                        m.id === methodId ? "border-brand bg-brand/10" : "border-white/10 hover:border-white/25"
                      }`}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10">
                        <Smartphone size={18} />
                      </span>
                      <span className="flex-1 font-semibold">{m.name}</span>
                      {m.id === methodId && <CheckCircle2 size={18} className="text-brand-400" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {method && (
              <div className="rounded-xl border border-brand/30 bg-brand/10 p-4 text-sm">
                <div className="mb-2 font-bold">2. Voye {money(order.price)} sou {method.name}</div>
                {method.number && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-black tracking-wide">{method.number}</span>
                    <CopyButton value={method.number.replace(/\s/g, "")} />
                  </div>
                )}
                {method.holder && <div className="mt-1 text-white/70">Non: {method.holder}</div>}
                {method.instructions && <p className="mt-2 whitespace-pre-line text-white/70">{method.instructions}</p>}
              </div>
            )}

            <div className="space-y-3">
              <span className="label">3. Konfime peman an</span>
              <div>
                <label className="mb-1 block text-sm text-white/70" htmlFor="ref">ID tranzaksyon an</label>
                <input id="ref" className="input" required value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Egz: 1234567890" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-white/70" htmlFor="phone">Nimewo ki voye kòb la</label>
                <input id="phone" className="input" required inputMode="tel" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="Egz: 3700 0000" />
              </div>
              <div>
                <span className="mb-1 block text-sm text-white/70">Foto ekran peman an</span>
                <ProofPicker value={proof} onChange={setProof} />
              </div>
            </div>

            {error && <p className="rounded-xl bg-hot/10 px-3 py-2 text-sm text-hot">{error}</p>}
            <button className="btn-primary w-full !py-3 text-base" disabled={busy || !method}>
              {busy && <Spinner />} Mwen peye, voye prèv la
            </button>
          </form>
          <button onClick={cancel} disabled={busy} className="w-full text-center text-sm text-white/45 hover:text-white">
            Anile kòmand lan
          </button>
        </div>

        <aside className="card h-fit overflow-hidden">
          <div className="aspect-video">
            <Cover account={{ ...account, images: realImages(account) }} />
          </div>
          <div className="space-y-2 p-4">
            <h2 className="font-bold">{order.accountTitle}</h2>
            <div className="flex justify-between text-sm text-white/60">
              <span>Nivo {account.level}</span>
              <span>{account.rank}</span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-sm text-white/60">Total</span>
              <span className="text-xl font-black">{money(order.price)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
