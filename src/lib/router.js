// Ti routè: chemen yo se /, /kont/:id, /peye/:id, /komand, /wallet, /faq, /admin
import { useEffect, useState } from "react";

// Vèsyon apèsi a (npm run build:preview) mache nan yon kad ki pa kite l chanje adrès la:
// li kenbe paj aktyèl la an memwa olye l mete l nan adrès la.
const MEMORY = !!import.meta.env.VITE_DEMO;
let memory = { path: "/", search: "" };
// Paj kote nou te ye anvan yo (pou bouton "Tounen" an)
const trail = [];

function current() {
  return MEMORY ? memory : { path: location.pathname || "/", search: location.search };
}

export function navigate(to) {
  const [pathAndSearch, hash] = to.split("#");
  const [path, query] = pathAndSearch.split("?");
  const next = { path: path || "/", search: query ? `?${query}` : "" };
  const here = current();
  if (here.path === next.path && here.search === next.search && !hash) return;
  trail.push(`${here.path}${here.search}`);
  if (trail.length > 50) trail.shift();
  if (MEMORY) {
    memory = next;
  } else {
    history.pushState({ malice: true }, "", to);
  }
  window.dispatchEvent(new Event("popstate"));
  // Lyen tankou "/#kont" desann nan seksyon an; lòt yo remonte anlè paj la
  if (hash) setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }), 80);
  else window.scrollTo({ top: 0 });
}

// Retounen sou paj anvan an; si pa gen youn (lyen dirèk), ale sou paj akèy la
export function goBack() {
  if (!MEMORY && history.state?.malice) {
    trail.pop();
    history.back();
    return;
  }
  const prev = trail.pop();
  if (MEMORY) {
    const [path, query] = (prev || "/").split("?");
    memory = { path: path || "/", search: query ? `?${query}` : "" };
    window.dispatchEvent(new Event("popstate"));
    window.scrollTo({ top: 0 });
  } else {
    navigate(prev || "/");
    trail.pop();
  }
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
