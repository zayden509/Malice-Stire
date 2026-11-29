# Malice Store

Sit pou vann kont Free Fire. React + Vite + Tailwind + Firebase.

## Kijan sa mache

1. **Admin nan ajoute yon kont** (Panèl admin → Kont yo → Ajoute yon kont): foto, nivo, rang, skin, pri,
   epi **imel ak modpas kont lan**. Imel/modpas la sere apa (`accountSecrets`), se admin sèlman ki ka li l.
2. **Kliyan an chwazi yon kont epi peye** (MonCash, NatCash, oswa lòt mwayen admin nan mete). Li antre ID
   tranzaksyon an ak nimewo ki voye kòb la.
3. Depi kòmand lan voye, **kont lan rezève pou kliyan sa a epi li disparèt sou sit la**. Pèsonn pa ka achte l ankò.
4. **Admin nan wè kòmand lan** (Panèl admin → Kòmand), verifye peman an, epi:
   - **Valide** → kont lan vin "Vandi", kliyan an wè imel ak modpas la nan "Kòmand mwen".
   - **Rejte** → kont lan retounen disponib sou sit la.
5. Kliyan an ka anile kòmand li tank admin nan poko valide l.

Règ sekirite Firestore yo (`firebase/firestore.rules`) garanti sa sou sèvè a. Menm si yon moun modifye
sit la, li pa ka li modpas yo, achte yon kont 2 fwa, chanje pri a, ni valide pwòp kòmand li.
Tès yo: `npm run test:rules` (bezwen Java).

## Mòd demo

Si `FIREBASE_CONFIG.apiKey` vid nan `src/config.js`, sit la mache an **mòd demo**: done yo sere nan
navigatè a sèlman (pa pataje). Admin demo: `admin@malice.store` / `admin123`.

## Mete sit la an liy

1. Kreye yon pwojè sou https://console.firebase.google.com
2. **Authentication → Sign-in method → Email/Password**: aktive l.
3. **Firestore Database → Create database** (mòd production).
4. **Firestore → Rules**: kopye tout sa ki nan `firebase/firestore.rules`, epi klike **Publish**.
5. **Project settings → Your apps → Web app**: kopye config la nan `FIREBASE_CONFIG` nan `src/config.js`.
6. Deplwaye sou Vercel (enpòte depo a, Vercel detekte Vite poukont li).
7. **Vin admin**: kreye yon kont sou sit la, ale nan Firebase → Authentication, kopye **User UID** ou.
   Nan Firestore, kreye koleksyon `admins`, ak yon dokiman ki gen ID = UID ou (san okenn chan).
   Rekonekte sou sit la: "Panèl admin" ap parèt nan meni an.
8. Nan Panèl admin → **Mwayen peman**, mete nimewo MonCash/NatCash ou yo.

## Devlopman

```bash
npm install
npm run dev
npm run build
```
