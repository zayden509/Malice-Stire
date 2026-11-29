import { ArrowLeft, X } from "lucide-react";
import { goBack, navigate } from "../lib/router.js";

// Ba anlè chak paj (eksepte paj akèy la): flèch pou tounen, ak X pou fèmen epi ale sou paj akèy la
export default function PageNav() {
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-between px-4 pt-4">
      <button
        onClick={goBack}
        className="flex items-center gap-1.5 rounded-full bg-white/[0.06] py-2 pl-2.5 pr-4 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
        aria-label="Tounen sou paj anvan an"
      >
        <ArrowLeft size={18} /> Tounen
      </button>
      <button
        onClick={() => navigate("/")}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-white/70 transition hover:bg-white/10 hover:text-white"
        aria-label="Fèmen epi ale sou paj akèy la"
        title="Fèmen"
      >
        <X size={18} />
      </button>
    </div>
  );
}
