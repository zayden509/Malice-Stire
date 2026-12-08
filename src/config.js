/* ============ KONFIGIRASYON STORE CUENTA FF ============ */

export const SITE_NAME = "Store Cuenta FF";

// Lajan pri yo afiche ak li (HTG, USD…)
export const CURRENCY = "HTG";

// Nimewo WhatsApp sipò a ak kòd peyi a, san "+" ni espas (egzanp: "50937000000").
// Bouton WhatsApp la parèt sou sit la, e kliyan yo ka avèti w apre yo fin peye.
// Kite l vid si ou pa vle bouton WhatsApp la parèt.
export const WHATSAPP_NUMBER = "50939395736";

// Logo a: pou chanje l, ranplase fichye src/assets/logo.jpg (yon imaj kare).
// (Fichye sa a pa enpòte imaj la paske sèvè asistan an li l tou.)

// Bouton "Kontinye ak Google". Li mache sèlman lè Google aktive nan Firebase
// (Authentication → Mode de connexion → Google) e domèn sit la otorize.
export const GOOGLE_LOGIN = true;

// Konbyen minit kliyan an genyen pou l peye apre l klike "Achte".
// ⚠ Si w chanje l, chanje l tou nan firebase/firestore.rules (duration.value(30, 'm')).
export const RESERVATION_MINUTES = 30;

// Asistan AI a (bouton chat). Li bezwen ANTHROPIC_API_KEY nan Vercel → Settings → Environment Variables.
export const ASSISTANT_ENABLED = true;

// Depo Wallet minimòm ak maksimòm (menm valè ak règ yo)
export const DEPOSIT_MIN = 50;
export const DEPOSIT_MAX = 500000;

// Baz done Firebase: Firebase console → ⚙️ Project settings → General → Your apps →
// SDK setup and configuration → Config. Kopye valè yo isit la.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDlW1yQK4zad2bX9vIOW6zR9HK5FwDQll0",
  authDomain: "malice-store-46cec.firebaseapp.com",
  projectId: "malice-store-46cec",
  storageBucket: "malice-store-46cec.firebasestorage.app",
  messagingSenderId: "994161095563",
  appId: "1:994161095563:web:fd15a43ec2d6b29d2d358e",
};
