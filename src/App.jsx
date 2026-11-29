import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./backend/index.js";
import { useLocation } from "./lib/router.js";
import { AppCtx, PageLoader, Toasts, useToasts } from "./components/ui.jsx";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import AuthModal from "./components/AuthModal.jsx";
import Home from "./pages/Home.jsx";
import AccountPage from "./pages/AccountPage.jsx";
import PayPage from "./pages/PayPage.jsx";
import WalletPage from "./pages/WalletPage.jsx";
import Faq from "./pages/Faq.jsx";
import SupportFab from "./components/Assistant.jsx";
import Orders from "./pages/Orders.jsx";
import Admin from "./pages/Admin.jsx";
import PageNav from "./components/PageNav.jsx";

function NotFound() {
  return <div className="py-24 text-center text-white/60">Paj sa a pa egziste.</div>;
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [auth, setAuth] = useState(null); // { reason, then }
  const [toasts, toast] = useToasts();
  const { path } = useLocation();

  const [profile, setProfile] = useState(null);

  useEffect(() => api.onUser(setUser), []);
  // Balans Wallet kliyan an, an tan reyèl
  useEffect(() => (user ? api.watchProfile(user.uid, setProfile, () => setProfile(null)) : setProfile(null)), [user]);

  const openAuth = useCallback((reason, then) => setAuth({ reason, then }), []);
  const ctx = useMemo(() => ({ user, profile, openAuth, toast }), [user, profile, openAuth, toast]);

  // Si adrès la gen yon ancre (#kont, #hot), desann ladan l
  useEffect(() => {
    if (location.hash) setTimeout(() => document.querySelector(location.hash)?.scrollIntoView({ behavior: "smooth" }), 80);
  }, [path]);

  let page;
  let m;
  if (path === "/") page = <Home />;
  else if ((m = path.match(/^\/kont\/([\w-]+)$/))) page = <AccountPage id={m[1]} />;
  else if ((m = path.match(/^\/peye\/([\w-]+)$/))) page = <PayPage orderId={m[1]} />;
  else if (path === "/wallet") page = <WalletPage />;
  else if (path === "/faq") page = <Faq />;
  else if (path === "/komand") page = <Orders />;
  else if (path === "/admin") page = <Admin />;
  else page = <NotFound />;

  return (
    <AppCtx.Provider value={ctx}>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">
          {path !== "/" && <PageNav />}
          {user === undefined ? <PageLoader /> : page}
        </main>
        <Footer />
      </div>
      <AuthModal
        key={auth ? "open" : "closed"}
        open={!!auth}
        reason={auth?.reason}
        onClose={() => setAuth(null)}
        onDone={() => {
          const then = auth?.then;
          setAuth(null);
          then?.();
        }}
      />
      <SupportFab />
      <Toasts toasts={toasts} />
    </AppCtx.Provider>
  );
}
