import { useState } from "react";
import { Modal, Spinner } from "./ui.jsx";
import { api } from "../backend/index.js";

export default function AuthModal({ open, onClose, onDone, reason }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      if (mode === "reset") {
        await api.resetPassword(form.email);
        setInfo("Nou voye yon imel pou w chanje modpas ou.");
      } else {
        if (mode === "login") await api.signIn(form.email, form.password);
        else await api.signUp(form.name, form.email, form.password);
        onDone?.();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const titles = { login: "Konekte", signup: "Kreye yon kont", reset: "Bliye modpas" };
  return (
    <Modal open={open} onClose={onClose} title={titles[mode]}>
      {reason && <p className="mb-4 rounded-xl bg-brand/15 px-3 py-2 text-sm text-brand-400">{reason}</p>}
      <form onSubmit={submit} className="space-y-3">
        {mode === "signup" && (
          <div>
            <label className="label" htmlFor="auth-name">Non</label>
            <input id="auth-name" className="input" value={form.name} onChange={set("name")} autoComplete="name" />
          </div>
        )}
        <div>
          <label className="label" htmlFor="auth-email">Imel</label>
          <input id="auth-email" type="email" required className="input" value={form.email} onChange={set("email")} autoComplete="email" />
        </div>
        {mode !== "reset" && (
          <div>
            <label className="label" htmlFor="auth-pass">Modpas</label>
            <input
              id="auth-pass"
              type="password"
              required
              minLength={6}
              className="input"
              value={form.password}
              onChange={set("password")}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </div>
        )}
        {error && <p className="text-sm text-hot">{error}</p>}
        {info && <p className="text-sm text-emerald-300">{info}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy && <Spinner />} {titles[mode]}
        </button>
      </form>
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-white/60">
        {mode === "login" ? (
          <>
            <button onClick={() => setMode("signup")} className="font-semibold text-brand-400 hover:underline">Kreye yon kont</button>
            <button onClick={() => setMode("reset")} className="hover:underline">Bliye modpas?</button>
          </>
        ) : (
          <button onClick={() => setMode("login")} className="font-semibold text-brand-400 hover:underline">Mwen gen yon kont deja</button>
        )}
      </div>
    </Modal>
  );
}
