import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";

// Gade foto yo an gran: flèch, klavye, oswa glise ak dwèt
export function Lightbox({ photos, index, onClose, onIndex }) {
  const start = useRef(null);
  const n = photos.length;
  const go = (k) => onIndex(((k % n) + n) % n);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  });
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Foto kont lan"
      className="fixed inset-0 z-[70] flex flex-col bg-black"
      onPointerDown={(e) => (start.current = e.clientX)}
      onPointerUp={(e) => {
        if (start.current === null) return;
        const dx = e.clientX - start.current;
        start.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="flex items-center justify-between p-4 text-sm font-semibold text-white/80">
        <span>
          {index + 1} / {n}
        </span>
        <button onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/20" aria-label="Fèmen">
          <X size={20} />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
        <img key={index} src={photos[index]} alt={`Foto ${index + 1}`} draggable="false" className="lightbox-in max-h-full max-w-full select-none rounded-xl object-contain" />
        {n > 1 && (
          <>
            <button onClick={() => go(index - 1)} className="absolute left-2 rounded-full bg-white/10 p-3 hover:bg-white/20" aria-label="Foto anvan">
              <ChevronLeft size={22} />
            </button>
            <button onClick={() => go(index + 1)} className="absolute right-2 rounded-full bg-white/10 p-3 hover:bg-white/20" aria-label="Pwochen foto">
              <ChevronRight size={22} />
            </button>
          </>
        )}
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto p-3">
        {photos.map((src, k) => (
          <button
            key={k}
            onClick={() => onIndex(k)}
            className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${k === index ? "border-red-500" : "border-transparent opacity-50"}`}
            aria-label={`Foto ${k + 1}`}
          >
            <img src={src} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

// Tout foto yo an griy ("Wè tout")
export function PhotoGrid({ photos, title, onClose, onOpen }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Tout foto yo" className="fixed inset-0 z-[60] overflow-y-auto bg-ink-900">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-ink-900 px-4 py-3">
        <div className="min-w-0">
          <div className="truncate font-bold">{title}</div>
          <div className="flex items-center gap-1.5 text-xs text-white/55">
            <Images size={13} /> {photos.length} foto
          </div>
        </div>
        <button onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/20" aria-label="Fèmen">
          <X size={20} />
        </button>
      </div>
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-2 p-3 sm:grid-cols-3 sm:gap-3 sm:p-5 lg:grid-cols-4">
        {photos.map((src, k) => (
          <button
            key={k}
            onClick={() => onOpen(k)}
            className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10"
            aria-label={`Wè foto ${k + 1} an gran`}
          >
            <img src={src} alt={`Foto ${k + 1}`} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
            <span className="absolute left-1.5 top-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold">{k + 1}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Ti kontwòl pou paj kont lan: gwo foto + 4 ti foto + "Wè tout"
export function useGallery() {
  const [grid, setGrid] = useState(false);
  const [viewer, setViewer] = useState(null);
  return { grid, setGrid, viewer, setViewer };
}
