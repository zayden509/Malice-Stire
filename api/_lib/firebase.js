// Zouti pataje pou fonksyon sèvè yo: Firestore (REST) ak verifikasyon jeton Firebase.
import { createRemoteJWKSet, jwtVerify } from "jose";
import { FIREBASE_CONFIG } from "../../src/config.js";

// FIRESTORE_EMULATOR_HOST: pou tès lokal yo sèlman
export const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST ? `http://${process.env.FIRESTORE_EMULATOR_HOST}` : "https://firestore.googleapis.com";
export const FIRESTORE = `${FIRESTORE_HOST}/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`;

export function value(v) {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return Date.parse(v.timestampValue);
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(value);
  if ("mapValue" in v) return fields(v.mapValue.fields);
  return null;
}
export const fields = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, x]) => [k, value(x)]));
export const docOf = (d) => ({ id: d.name.split("/").pop(), ...fields(d.fields) });
export const day = (ms) => (ms ? new Date(ms).toISOString().slice(0, 16).replace("T", " ") : "");

// Verifye jeton Firebase kliyan an ak kle piblik Google yo (siyati, pwojè, dat ekspirasyon).
// Yon jeton ki fo oswa ki ekspire pa bay aksè a anyen.
const GOOGLE_KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));
export async function verifyIdToken(token) {
  if (!token) return null;
  try {
    if (process.env.FIRESTORE_EMULATOR_HOST) {
      // Emilatè lokal la (tès sèlman): jeton yo pa siyen
      const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
      return typeof payload.sub === "string" ? payload.sub : null;
    }
    const { payload } = await jwtVerify(token, GOOGLE_KEYS, {
      issuer: `https://securetoken.google.com/${FIREBASE_CONFIG.projectId}`,
      audience: FIREBASE_CONFIG.projectId,
      algorithms: ["RS256"],
    });
    return typeof payload.sub === "string" && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

// Èske moun sa a se yon admin? (dokiman admins/{uid}, li ak pwòp jeton li)
export async function isAdmin(uid, token) {
  if (!uid || !token) return false;
  const res = await fetch(`${FIRESTORE}/admins/${uid}`, { headers: { authorization: `Bearer ${token}` } });
  return res.ok;
}
