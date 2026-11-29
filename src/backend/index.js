// Chwazi baz done a: Firebase si li konfigire, sinon mòd demo (navigatè a sèlman).
// Tou de egzekite menm fonksyon yo (gade demo.js pou lis la).
import { FIREBASE_CONFIG } from "../config.js";

export const DEMO = !FIREBASE_CONFIG.apiKey;

// eslint-disable-next-line import/no-mutable-exports
export let api = null;

export async function initBackend() {
  api = DEMO ? await import("./demo.js") : await import("./firebase.js");
  return api;
}
