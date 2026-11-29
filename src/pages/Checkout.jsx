import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Smartphone } from "lucide-react";
import { api } from "../backend/index.js";
import { useWatch } from "../lib/hooks.js";
import { linkProps, navigate } from "../lib/router.js";
import { money } from "../lib/format.js";
import { Cover, CopyButton, PageLoader, Spinner, useApp } from "../components/ui.jsx";

export default function Checkout({ id }) {
  const { user, openAuth, toast } = useApp();
  const [account] = useWatch((cb, onErr) => api.watchAccount(id, cb, onErr), [id]);
  const [payments] = useWatch((cb) => api.watchPayments(cb), []);
  const [methodId, setMethodId] = useState("");
  const [reference, setReference] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const methods = (payments || []).filter((m) => m.active !== false);
  const method = methods.find((m) => m.id === methodId);

  useEffect(() => {
    if (!methodId && methods.length) setMethodId(methods[0].id);
  }, [methods, methodId]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-4 text-white/70">Konekte pou w ka achte kont sa a.</p>
        <button className="btn-primary" onClick={() => openAuth("Konekte pou w ka achte.")}>Konekte</button>
      </div>
    );
  }
  if (account === undefined || payments === undefined) return <PageLoader />;
  if (!account) return <div className="py-24 text-center text-white/60">Kont sa a pa egziste.</div>;
  if (account.status !== "available") {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-4 text-white/70">
          {account.reservedBy === user.uid ? "Ou deja gen yon kòmand pou kont sa a." : "Kont sa a pa disponib ankò."}
        </p>
        <a {...linkProps(account.reservedBy === user.uid ? "/komand" : "/")} className="btn-primary">
          {account.reservedBy === user.uid ? "Gade kòmand mwen" : "Gade lòt kont"}
        </a>
      </div>
    );
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.placeOrder({ accountId: id, methodId, reference, senderPhone });
      toast("Kòmand ou anrejistre! Admin nan ap verifye peman an.");
      navigate("/komand");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <a {...linkProps(`/kont/${id}`)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white">
        <ArrowLeft size={16} /> Tounen nan kont lan
      </a>
      <h1 className="mb-5 text-2xl font-black">Peye kont lan</h1>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <form onSubmit={submit} className="card space-y-5 p-5">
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
              <div className="mb-2 font-bold">2. Voye {money(account.price)} sou {method.name}</div>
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
          </div>

          {error && <p className="rounded-xl bg-hot/10 px-3 py-2 text-sm text-hot">{error}</p>}
          <button className="btn-primary w-full !py-3 text-base" disabled={busy || !method}>
            {busy && <Spinner />} Mwen peye, voye kòmand lan
          </button>
          <p className="text-center text-xs text-white/45">
            Kont lan rezève pou ou touswit. Si peman an pa jwenn, admin nan ap rejte kòmand lan epi kont lan ap retounen sou sit la.
          </p>
        </form>

        <aside className="card h-fit overflow-hidden">
          <div className="aspect-video">
            <Cover account={account} />
          </div>
          <div className="space-y-2 p-4">
            <h2 className="font-bold">{account.title}</h2>
            <div className="flex justify-between text-sm text-white/60">
              <span>Nivo {account.level}</span>
              <span>{account.rank}</span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-sm text-white/60">Total</span>
              <span className="text-xl font-black">{money(account.price)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
