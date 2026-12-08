import { useEffect, useRef, useState } from "react";
import { Flame, HelpCircle, LogOut, Package, Search, Shield, User, Wallet } from "lucide-react";
import { currentSearch, linkProps, navigate } from "../lib/router.js";
import { useApp } from "./ui.jsx";
import { api } from "../backend/index.js";
import { LOGO_URL } from "../lib/logo.js";
import { money } from "../lib/format.js";

export function Logo() {
  return (
    <a {...linkProps("/")} className="flex shrink-0 items-center gap-2" aria-label="Store Cuenta FF, paj akèy">
      {LOGO_URL ? (
        <img src={LOGO_URL} alt="" className="h-10 w-10 rounded-full object-cover ring-2 ring-red-500/60" />
      ) : (
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand shadow-[0_6px_20px_-6px_rgba(123,77,255,.9)]">
          <Flame size={20} fill="currentColor" />
        </span>
      )}
      <span className="text-lg font-black leading-none tracking-tight">
        STORE <span className="text-brand-400">CUENTA FF</span>
      </span>
    </a>
  );
}

function SearchBox({ className = "" }) {
  const [q, setQ] = useState(() => new URLSearchParams(currentSearch()).get("q") || "");
  return (
    <form
      role="search"
      className={`relative ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        navigate(q.trim() ? `/?q=${encodeURIComponent(q.trim())}#kont` : "/#kont");
        setTimeout(() => document.getElementById("kont")?.scrollIntoView({ behavior: "smooth" }), 50);
      }}
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Chèche yon kont (rang, skin, nivo…)"
        aria-label="Chèche yon kont"
        className="input !rounded-lg !bg-ink-700 !py-2 pr-10"
      />
      <button className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-white/60 hover:text-white" aria-label="Chèche">
        <Search size={16} />
      </button>
    </form>
  );
}

function UserMenu() {
  const { user, profile, openAuth } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (!user) {
    return (
      <button onClick={() => openAuth()} className="btn-primary !py-2" aria-label="Konekte">
        <User size={16} /> <span className="hidden sm:inline">Konekte</span>
      </button>
    );
  }
  const go = (to) => {
    setOpen(false);
    navigate(to);
  };
  return (
    <div className="relative flex items-center gap-2" ref={ref}>
      <button
        onClick={() => navigate("/wallet")}
        className="flex items-center gap-1.5 rounded-lg bg-black/25 px-2.5 py-1.5 text-xs font-bold hover:bg-black/40"
        aria-label="Wallet ou"
      >
        <Wallet size={14} /> {money(profile?.balance || 0)}
      </button>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-bold uppercase"
        aria-label="Meni kont ou"
        aria-expanded={open}
      >
        {user.name?.[0] || "?"}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-40 w-56 overflow-hidden rounded-xl border border-white/10 bg-ink-700 py-1 shadow-2xl">
          <div className="border-b border-white/10 px-3 py-2">
            <div className="truncate text-sm font-semibold">{user.name}</div>
            <div className="truncate text-xs text-white/50">{user.email}</div>
          </div>
          <button onClick={() => go("/komand")} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-white/5">
            <Package size={16} /> Kòmand mwen
          </button>
          <button onClick={() => go("/wallet")} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-white/5">
            <Wallet size={16} /> Wallet
          </button>
          <button onClick={() => go("/faq")} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-white/5">
            <HelpCircle size={16} /> Kesyon & kondisyon
          </button>
          {user.isAdmin && (
            <button onClick={() => go("/admin")} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-white/5">
              <Shield size={16} /> Panèl admin
            </button>
          )}
          <button
            onClick={() => {
              setOpen(false);
              api.signOut();
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-hot hover:bg-white/5"
          >
            <LogOut size={16} /> Dekonekte
          </button>
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const { user } = useApp();
  return (
    <header className="sticky top-0 z-30 bg-brand-700/95 backdrop-blur">
      {import.meta.env.VITE_DEMO && (
        <div className="bg-amber-400 px-4 py-1 text-center text-[11px] font-bold text-ink-900">
          APÈSI: kont yo se egzanp, pa gen vrè peman. Pou wè panèl admin lan: admin@storecuenta.ff / admin123
        </div>
      )}
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:gap-5">
        <Logo />
        <nav className="hidden items-center gap-5 text-sm font-semibold lg:flex">
          <a {...linkProps("/#kont")} className="text-white/85 hover:text-white">Kont Free Fire</a>
          <a {...linkProps("/#hot")} className="flex items-center gap-1 text-white/85 hover:text-white">
            <Flame size={14} className="text-hot" fill="currentColor" /> Hot Deals
          </a>
          {user && <a {...linkProps("/komand")} className="text-white/85 hover:text-white">Kòmand mwen</a>}
          <a {...linkProps("/faq")} className="text-white/85 hover:text-white">FAQ</a>
          {user?.isAdmin && <a {...linkProps("/admin")} className="text-white/85 hover:text-white">Admin</a>}
        </nav>
        <SearchBox className="ml-auto hidden w-full max-w-xs lg:block" />
        <div className="ml-auto lg:ml-0">
          <UserMenu />
        </div>
      </div>
      <div className="px-4 pb-2.5 lg:hidden">
        <SearchBox />
      </div>
    </header>
  );
}
