// Ti routè: chemen yo se /, /kont/:id, /peye/:id, /komand, /wallet, /faq, /admin
import { useEffect, useState } from "react";

// Vèsyon apèsi a (npm run build:preview) mache nan yon kad ki pa kite l chanje adrès la:
// li kenbe paj aktyèl la an memwa olye l mete l nan adrès la.
const MEMORY = !!import.meta.env.VITE_DEMO;
let memory = { path: "/", search: "" };

function current() {
  return MEMORY ? memory : { path: location.pathname || "/", search: location.search };
}

export function navigate(to) {
  const [pathAndSearch, hash] = to.split("#");
  const [path, query] = pathAndSearch.split("?");
  const next = { path: path || "/", search: query ? `?${query}` : "" };
  if (MEMORY) {
    memory = next;
  } else {
    if (to === location.pathname + location.search) return;
    history.pushState(null, "", to);
  }
  window.dispatchEvent(new Event("popstate"));
  // Lyen tankou "/#kont" desann nan seksyon an; lòt yo remonte anlè paj la
  if (hash) setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }), 80);
  else window.scrollTo({ top: 0 });
}

export function useLocation() {
  const [loc, setLoc] = useState(current);
  useEffect(() => {
    const on = () => setLoc(current());
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return loc;
}

// Paramèt rechèch yo (?q=…&rang=…) pou paj aktyèl la
export const currentSearch = () => current().search;

// Lyen ki pa rechaje paj la
export function linkProps(to) {
  return {
    href: MEMORY ? "#" : to,
    onClick: (e) => {
      if (!MEMORY && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return;
      e.preventDefault();
      navigate(to);
    },
  };
}
