import { MessageCircle, ShieldCheck } from "lucide-react";
import { Logo } from "./Header.jsx";
import { linkProps } from "../lib/router.js";
import { WHATSAPP_NUMBER } from "../config.js";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-white/[0.06] bg-ink-800/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1.4fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-white/55">
            Kont Free Fire verifye, peman lokal, epi chak kont vann yon sèl fwa. Lè ou fin achte, kont lan pa parèt sou sit la ankò.
          </p>
        </div>
        <div className="space-y-3 text-sm text-white/60">
          <p className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-300" /> Imel ak modpas kont lan rete kache jiskaske peman an verifye.
          </p>
          {WHATSAPP_NUMBER && (
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-white">
              <MessageCircle size={16} className="text-emerald-300" /> Sipò WhatsApp
            </a>
          )}
          <div className="flex gap-4">
            <a {...linkProps("/faq")} className="hover:text-white">FAQ</a>
            <a {...linkProps("/faq#kondisyon")} className="hover:text-white">Kondisyon</a>
          </div>
          <p className="text-xs text-white/35">© {new Date().getFullYear()} Store Cuenta FF. Free Fire se yon mak Garena; nou pa afilye avèk yo.</p>
        </div>
      </div>
    </footer>
  );
}
