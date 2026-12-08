import { useEffect, useState } from "react";
import { CheckCircle2, MessageCircle, Plus, Smartphone, Wallet } from "lucide-react";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { ago, money } from "../lib/format.js";
import { DEPOSIT_MAX, DEPOSIT_MIN } from "../config.js";
import { CopyButton, PageLoader, ProofPicker, Spinner, StatusBadge, useApp } from "../components/ui.jsx";
import { whatsappLink } from "../components/WhatsApp.jsx";

const QUICK = [500, 1000, 2500, 5000];

function DepositForm({ onDone }) {
  const { toast } = useApp();
  const [payments] = useWatch((cb) => api.watchPayments(cb), []);
  const [amount, setAmount] = useState("");
  const [methodId, setMethodId] = useState("");
  const [reference, setReference] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [proof, setProof] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const methods = (payments || []).filter((m) => m.active !== false);
  const method = methods.find((m) => m.id === methodId);
  useEffect(() => {
    if (!methodId && methods.length) setMethodId(methods[0].id);
  }, [methods, methodId]);

  if (!payments) return <PageLoader />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.requestDeposit({ amount, methodId, reference, senderPhone, proof });
      toast("Depo a voye! Admin nan ap verifye l.");
      onDone({ amount: Number(amount), methodName: method?.name, reference });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="label" htmlFor="amount">Montan (HTG)</label>
        <input
          id="amount"
          type="number"
          min={DEPOSIT_MIN}
          max={DEPOSIT_MAX}
          required
          className="input text-lg font-bold"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button key={q} type="button" onClick={() => setAmount(String(q))} className="btn-ghost !px-3 !py-1.5 text-xs">
              {q.toLocaleString("fr-FR")}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="label">Mwayen peman</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {methods.map((m) => (
            <button
              type="button"
              key={m.id}
              onClick={() => setMethodId(m.id)}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left ${m.id === methodId ? "border-brand bg-brand/10" : "border-white/10"}`}
            >
              <Smartphone size={18} /> <span className="flex-1 font-semibold">{m.name}</span>
              {m.id === methodId && <CheckCircle2 size={18} className="text-brand-400" />}
            </button>
          ))}
        </div>
      </div>
      {method && (
        <div className="rounded-xl border border-brand/30 bg-brand/10 p-4 text-sm">
          <div className="mb-1 font-bold">Voye {amount ? money(amount) : "kòb la"} sou {method.name}</div>
          {method.number && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-black">{method.number}</span>
              <CopyButton value={method.number.replace(/\s/g, "")} />
            </div>
          )}
          {method.holder && <div className="text-white/70">Non: {method.holder}</div>}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="dref">ID tranzaksyon an</label>
          <input id="dref" className="input" required value={reference} onChange={(e) => setReference(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="dphone">Nimewo ki voye kòb la</label>
          <input id="dphone" className="input" required inputMode="tel" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} />
        </div>
      </div>
      <div>
        <span className="label">Foto ekran peman an</span>
        <ProofPicker value={proof} onChange={setProof} />
      </div>
      {error && <p className="rounded-xl bg-hot/10 px-3 py-2 text-sm text-hot">{error}</p>}
      <button className="btn-primary w-full !py-3" disabled={busy || !method}>
        {busy && <Spinner />} Voye depo a
      </button>
    </form>
  );
}

export default function WalletPage() {
  const { user, profile, openAuth } = useApp();
  const [deposits, error] = useWatch(user ? (cb, e) => api.watchMyDeposits(user.uid, cb, e) : null, [user?.uid]);
  const [adding, setAdding] = useState(false);
  const [sent, setSent] = useState(null);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-4 text-white/70">Konekte pou w wè Wallet ou.</p>
        <button className="btn-primary" onClick={() => openAuth()}>Konekte</button>
      </div>
    );
  }
  if (error) return <div className="py-20 text-center text-hot">{error.message}</div>;

  const wa =
    sent &&
    whatsappLink(`Bonjou Store Cuenta FF! Mwen fenk voye yon depo Wallet.\nMontan: ${money(sent.amount)}\nPeman: ${sent.methodName}\nID tranzaksyon: ${sent.reference}\nImel: ${user.email}`);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="card relative overflow-hidden p-6">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand/30 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-white/60">
              <Wallet size={16} /> Balans ou
            </div>
            <div className="mt-1 text-4xl font-black">{money(profile?.balance || 0)}</div>
          </div>
          {!adding && (
            <button
              onClick={() => {
                setAdding(true);
                setSent(null);
              }}
              className="btn-primary"
            >
              <Plus size={16} /> Mete kòb
            </button>
          )}
        </div>
        <p className="relative mt-3 text-sm text-white/55">
          Mete kòb sou Wallet ou pou w achte kont pi vit, san w pa bezwen voye prèv chak fwa.
        </p>
      </div>

      {sent && (
        <div className="card mt-4 border-emerald-400/30 p-5 text-sm">
          <p className="font-semibold text-emerald-300">Depo a voye! Lè admin nan apwouve l, kòb la ap parèt sou balans ou.</p>
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="btn mt-3 bg-[#25d366] text-white">
              <MessageCircle size={16} /> Avèti admin nan sou WhatsApp
            </a>
          )}
        </div>
      )}

      {adding && (
        <div className="card mt-4 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Mete kòb sou Wallet</h2>
            <button onClick={() => setAdding(false)} className="text-sm text-white/50 hover:text-white">Anile</button>
          </div>
          <DepositForm
            onDone={(info) => {
              setAdding(false);
              setSent(info);
            }}
          />
        </div>
      )}

      <h2 className="mb-3 mt-8 font-bold">Istorik depo yo</h2>
      {!deposits ? (
        <PageLoader />
      ) : deposits.length === 0 ? (
        <div className="card py-10 text-center text-sm text-white/50">Ou poko fè okenn depo.</div>
      ) : (
        <div className="space-y-2">
          {deposits.map((d) => (
            <div key={d.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <div className="font-bold">{money(d.amount)}</div>
                <div className="text-white/50">
                  {d.methodName} · ID {d.reference} · {ago(d.createdAt)}
                </div>
                {d.reason && <div className="mt-1 text-xs text-hot">{d.reason}</div>}
              </div>
              <StatusBadge status={d.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
