# Anvan w mete Malice Store an liy

Lis sa a se pou anyen pa bliye jou w ap poste sit la.

## Firebase
- [ ] **Pibliye règ sekirite yo**: Firestore → Règles → efase sa ki la → kole tout fichye `firebase/firestore.rules` → Publier.
      (Règ yo chanje plizyè fwa: foto kont yo, Wallet, peman ak prèv. San sa, anpil bagay pa p mache.)
- [ ] **Aktive Google**: Authentication → Mode de connexion → Google → aktive → Enregistrer.
- [ ] **Ajoute domèn sit la**: Authentication → Paramètres → Domaines autorisés → ajoute adrès Vercel la (ak non domèn ou lè w achte l).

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
