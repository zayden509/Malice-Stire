import { useState } from "react";
import { ChevronDown, FileText, HelpCircle } from "lucide-react";
import { RESERVATION_MINUTES } from "../config.js";

const FAQ = [
  {
    q: "Kijan pou m achte yon kont?",
    a: `Chwazi kont lan, klike "Achte kounye a". Kont lan rezève pou ou pandan ${RESERVATION_MINUTES} minit. Voye kòb la sou MonCash oswa NatCash, mete ID tranzaksyon an ak foto ekran peman an, oswa peye ak balans Wallet ou.`,
  },
  {
    q: "Kilè m ap resevwa kont lan?",
    a: "Depi admin nan verifye peman ou, imel ak modpas kont lan parèt nan \"Kòmand mwen\". Sa konn pran kèk minit, maksimòm kèk èdtan.",
  },
  {
    q: `Kisa k ap pase si m pa peye nan ${RESERVATION_MINUTES} minit?`,
    a: "Kont lan retounen sou sit la, e yon lòt moun ka achte l. Si kont lan toujou la, ou ka rezève l ankò.",
  },
  {
    q: "Èske yon lòt moun ka achte menm kont lan?",
    a: "Non. Chak kont vann yon sèl fwa. Depi ou rezève l, li disparèt sou sit la pou tout lòt kliyan yo.",
  },
  {
    q: "Kijan Wallet la mache?",
    a: "Ou voye kòb sou MonCash/NatCash, ou mete ID tranzaksyon an ak yon foto prèv. Lè admin nan apwouve depo a, kòb la parèt sou balans ou, e ou ka achte nenpòt kont ak li an yon klik.",
  },
  {
    q: "Kisa pou m fè lè m resevwa kont lan?",
    a: "Konekte sou Free Fire ak enfòmasyon yo touswit. Chanje modpas la, mete pwòp imel ou ak nimewo telefòn ou sou kont lan (Facebook, Google…), pou kont lan rete pou ou sèl.",
  },
  {
    q: "E si peman mwen rejte?",
    a: "Admin nan rejte yon peman lè li pa jwenn kòb la. Si ou te peye ak Wallet, kòb la retounen sou balans ou otomatikman. Si ou te voye kòb dirèkteman, kontakte sipò a ak foto prèv ou.",
  },
];

const TERMS = [
  "Store Cuenta FF vann kont Free Fire. Free Fire se yon mak Garena; Store Cuenta FF pa afilye avèk yo.",
  "Chak kont vann yon sèl fwa. Lè admin nan valide kòmand ou, kont lan pou ou.",
  "Ou dwe chanje modpas la ak enfòmasyon koneksyon yo touswit apre w resevwa kont lan. Store Cuenta FF pa responsab si kont lan pèdi apre livrezon an paske enfòmasyon yo pa t chanje.",
  "Garanti: si kont lan pa mache lè w resevwa l (modpas pa bon, kont bloke), kontakte sipò a nan 24 èdtan. N ap ba ou yon lòt kont oswa ranbouse w sou Wallet ou.",
  "Pa gen ranbousman apre 24 èdtan, ni si ou chanje lide apre w fin resevwa kont lan.",
  "Yon peman fo oswa yon ID tranzaksyon ki pa egziste ap fè kòmand lan rejte, e nou ka bloke kont kliyan an.",
  "Kòb ki sou Wallet la sèvi pou achte sou Store Cuenta FF sèlman; li pa ka retire an lajan kach.",
];

function Item({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 p-4 text-left font-semibold" aria-expanded={open}>
        {q}
        <ChevronDown size={18} className={`shrink-0 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <p className="px-4 pb-4 text-sm leading-relaxed text-white/65">{a}</p>}
    </div>
  );
}

export default function Faq() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-5 flex items-center gap-2 text-2xl font-black">
        <HelpCircle size={24} className="text-brand-400" /> Kesyon kliyan yo poze souvan
      </h1>
      <div className="space-y-2">
        {FAQ.map((f) => (
          <Item key={f.q} {...f} />
        ))}
      </div>
      <h2 id="kondisyon" className="mb-4 mt-10 flex scroll-mt-28 items-center gap-2 text-xl font-black">
        <FileText size={22} className="text-brand-400" /> Kondisyon itilizasyon
      </h2>
      <ol className="card list-decimal space-y-3 p-5 pl-10 text-sm leading-relaxed text-white/70">
        {TERMS.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
    </div>
  );
}
