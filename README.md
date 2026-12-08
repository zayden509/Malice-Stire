# Store Cuenta FF

Sit pou vann kont Free Fire. React + Vite + Tailwind + Firebase.

## Kijan sa mache

1. **Admin nan ajoute yon kont** (Panèl admin → Kont yo → Ajoute yon kont): foto, nivo, rang, skin, pri,
   epi **imel ak modpas kont lan**. Imel/modpas la sere apa (`accountSecrets`), se admin sèlman ki ka li l.
2. **Kliyan an klike "Achte"**: kont lan rezève pou li pandan **30 minit** epi li disparèt sou sit la.
   Si l pa peye nan 30 minit, kont lan retounen sou sit la poukont li.
3. **Kliyan an peye**:
   - ak MonCash/NatCash (oswa lòt mwayen admin nan mete): ID tranzaksyon + nimewo + **foto prèv** obligatwa.
     Menm ID tranzaksyon an pa ka sèvi 2 fwa.
   - oswa ak **balans Wallet** li.
   Apre sa, yon bouton WhatsApp pèmèt li avèti admin nan.
4. **Admin nan verifye** (Panèl admin → Kòmand, ak "Wè prèv la"). Panèl la sonnen lè gen nouvo travay.
   - **Valide** → kont lan vin "Vandi", kliyan an wè imel ak modpas la nan "Kòmand mwen".
   - **Rejte** → kont lan retounen disponib sou sit la; si kliyan an te peye ak Wallet, kòb la retounen sou balans li.
5. **Wallet**: kliyan an mete kòb (ID tranzaksyon + foto prèv), admin nan apwouve l nan Panèl admin → Depo.

Règ sekirite Firestore yo (`firebase/firestore.rules`) garanti sa sou sèvè a. Menm si yon moun modifye
sit la, li pa ka li modpas yo, achte yon kont 2 fwa, chanje pri a, ni valide pwòp kòmand li.
Tès yo: `npm run test:rules` (bezwen Java).

## Asistan AI (Cuenta AI)

Bouton **Èd** la (anba adwat) ouvri **Cuenta AI** (ak WhatsApp lè `WHATSAPP_NUMBER` mete).
Sèvè a: `api/assistant.js` (fonksyon Vercel) pale ak Claude, ak zouti pou:
- chèche kont ki disponib yo epi montre yo kòm kat ak bouton "💳 Achte l";
- li kòmand, depo ak balans **kliyan ki konekte a sèlman** (jeton Firebase li verifye ak kle Google yo; imel/modpas kont yo pa janm voye bay AI a);
- li foto resi MonCash/NatCash (ID tranzaksyon, montan, nimewo);
- montre bouton pou yon paj, oswa pase konvèsasyon an bay ekip la sou WhatsApp.
Chat la: repons lèt pa lèt, bouton rapid, mikwo, 👍/👎, avi an dirèk lè yon kòmand oswa yon depo chanje.
Mete `ANTHROPIC_API_KEY` nan Vercel → Settings → Environment Variables. Pou kache l: `ASSISTANT_ENABLED = false`.
Limit: 20 mesaj chak 10 minit pou chak moun, 1000 karaktè pa mesaj, 1 foto (~1 MB).

## Kouvèti otomatik ak lekti AI foto yo

Nan Panèl admin → Kont yo, lè w mete ekran pwofil kont lan:
- `api/analyze-account.js` (admin sèlman) li foto a ak Claude: **nivo, rang, diamond, like, non**, epi li ranpli fòm nan.
  Li avèti si foto a gen yon nimewo telefòn oswa yon mesaj vann.
- `src/lib/coverMaker.js` fè kouvèti a (dife, foto Malice bra kwaze, rang, nivo, pri, logo).
  Kouvèti a parèt **sèlman sou kat kont lan** (paj akèy); paj kont lan ak peman an montre vrè foto yo sèlman.
- Kont yo klase pa rang ak pa nivo (LV 40+, 60+, 70+) sou paj akèy la.

## Paramèt (src/config.js)

- `WHATSAPP_NUMBER`: nimewo sipò a (bouton WhatsApp + avi apre peman).
- `LOGO_URL`: logo ou (mete fichye a nan `public/`).
- `GOOGLE_LOGIN`: bouton "Kontinye ak Google" (aktive Google nan Firebase → Authentication).
- `RESERVATION_MINUTES`: tan pou peye (chanje l tou nan `firebase/firestore.rules`).

## Mete sit la an liy

1. Kreye yon pwojè sou https://console.firebase.google.com
2. **Authentication → Sign-in method → Email/Password**: aktive l.
3. **Firestore Database → Create database** (mòd production).
4. **Firestore → Rules**: kopye tout sa ki nan `firebase/firestore.rules`, epi klike **Publish**.
5. **Project settings → Your apps → Web app**: kopye config la nan `FIREBASE_CONFIG` nan `src/config.js`.
6. Deplwaye sou Vercel (enpòte depo a, Vercel detekte Vite poukont li).
7. **Vin admin**: kreye yon kont sou sit la, ale nan Firebase → Authentication, kopye **User UID** ou.
   Nan Firestore, kreye koleksyon `admins`, ak yon dokiman ki gen ID = UID ou (chan `role` = `admin`).
   Rekonekte sou sit la: "Panèl admin" ap parèt nan meni an.
8. Nan Panèl admin → **Mwayen peman**, mete nimewo MonCash/NatCash ou yo.

## Devlopman

```bash
npm install
npm run dev                 # konekte ak Firebase an liy lan
npm run build
npm run test:rules          # tès sekirite yo (bezwen Java)
# Tès lokal san touche vrè done yo:
npx firebase-tools emulators:start --only auth,firestore
VITE_EMULATOR=1 npm run dev
```
