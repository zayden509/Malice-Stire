# Anvan w mete Store Cuenta FF an liy

Lis sa a se pou anyen pa bliye jou w ap poste sit la.

## Firebase
- [ ] **Pibliye règ sekirite yo**: Firestore → Règles → efase sa ki la → kole tout fichye `firebase/firestore.rules` → Publier.
      (Règ yo chanje plizyè fwa: foto kont yo, Wallet, peman ak prèv. San sa, anpil bagay pa p mache.)
- [ ] **Aktive Google**: Authentication → Mode de connexion → Google → aktive → Enregistrer.
- [ ] **Ajoute domèn sit la**: Authentication → Paramètres → Domaines autorisés → ajoute adrès Vercel la (ak non domèn ou lè w achte l).

## Asistan AI
- [ ] Kreye yon kle API sou https://console.anthropic.com (Settings → API Keys), epi mete yon kat pou peye.
      Mete yon limit depans (Settings → Limits) pou bòdwo a pa depase sa w vle.
- [ ] Nan Vercel → pwojè a → Settings → Environment Variables: ajoute `ANTHROPIC_API_KEY` = kle a, epi redeplwaye.
      San kle a, bouton Asistan an parèt men li di "Asistan an poko aktive".

## Vercel
- [ ] Enpòte depo GitHub `Malice-Stire` la sou https://vercel.com → Deploy.

## Sou sit la
- [ ] Kreye kont ou, epi mete UID ou nan koleksyon `admins` nan Firestore (chan `role` = `admin`).
- [ ] Panèl admin → **Peman**: mete nimewo MonCash / NatCash yo.
- [ ] Panèl admin → **Bànyè**: tcheke afich yo.
- [ ] Panèl admin → **Kont yo**: ajoute premye kont yo ak tout foto yo.
- [ ] Li paj **FAQ ak kondisyon** yo (src/pages/Faq.jsx): garanti 24 è, ranbousman.
- [ ] Nimewo **WhatsApp** nan `src/config.js` (WHATSAPP_NUMBER).

## Tès final
- [ ] Achte yon kont tès ak yon lòt kont kliyan, valide l kòm admin, epi tcheke imel/modpas la parèt.
- [ ] Efase kont tès la apre.
