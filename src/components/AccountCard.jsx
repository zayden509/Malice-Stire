import { Crown, Gem, Images } from "lucide-react";
import { Cover } from "./ui.jsx";
import { discount, money } from "../lib/format.js";
import { linkProps } from "../lib/router.js";

export function PriceTag({ price, oldPrice, large }) {
  const off = discount(price, oldPrice);
  return (
    <div className="flex items-center gap-2">
      {off > 0 && <span className="chip bg-hot text-white">-{off}%</span>}
      <div className="whitespace-nowrap text-right leading-tight">
        {off > 0 && <div className={`text-white/40 line-through ${large ? "text-sm" : "text-[11px]"}`}>{money(oldPrice)}</div>}
        <div className={`font-extrabold ${large ? "text-2xl" : "text-sm"}`}>{money(price)}</div>
      </div>
    </div>
  );
}

// Koulè badj nivo a: 70+ lò, 60+ vyolèt, 40+ ble
export const levelBadge = (level) =>
  level >= 70 ? "bg-amber-400 text-ink-900" : level >= 60 ? "bg-brand text-white" : level >= 40 ? "bg-sky-500 text-white" : "bg-black/70 text-white backdrop-blur";

export default function AccountCard({ account, wide }) {
  return (
    <a
      {...linkProps(`/kont/${account.id}`)}
      className={`card group block overflow-hidden transition hover:-translate-y-0.5 hover:border-brand/50 ${wide ? "w-[78vw] shrink-0 sm:w-[340px]" : ""}`}
    >
      <div className="relative aspect-[16/9] overflow-hidden">
        <Cover account={account} className="transition duration-500 group-hover:scale-105" />
        <div className="absolute left-2 top-2 flex gap-1.5">
          <span className={`chip ${levelBadge(account.level)}`}>LV {account.level}</span>
          {account.hot && <span className="chip bg-hot text-white">HOT</span>}
        </div>
        {account.photoCount > 1 && (
          <span className="chip absolute right-2 top-2 bg-black/70 text-white backdrop-blur">
            <Images size={11} /> {account.photoCount}
          </span>
        )}
      </div>
      <div className="p-3">
        <h3 className="line-clamp-1 text-sm font-semibold">{account.title}</h3>
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-white/55">
            {account.rank && (
              <span className="flex items-center gap-1">
                <Crown size={12} className="text-amber-300" /> {account.rank}
              </span>
            )}
            {account.diamonds > 0 && (
              <span className="flex items-center gap-1">
                <Gem size={12} className="text-sky-300" /> {account.diamonds}
              </span>
            )}
          </div>
          <PriceTag price={account.price} oldPrice={account.oldPrice} />
        </div>
      </div>
    </a>
  );
}
