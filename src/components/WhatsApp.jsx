import { MessageCircle } from "lucide-react";
import { WHATSAPP_NUMBER } from "../config.js";

export const whatsappLink = (text) =>
  WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ""}` : "";

// Bouton sipò ki rete nan kwen paj la
export function WhatsAppButton() {
  if (!WHATSAPP_NUMBER) return null;
  return (
    <a
      href={whatsappLink("Bonjou Malice Store, mwen bezwen èd.")}
      target="_blank"
      rel="noreferrer"
      aria-label="Sipò WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-xl transition hover:scale-105"
    >
      <MessageCircle size={28} fill="currentColor" />
    </a>
  );
}
