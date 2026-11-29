// Tès règ sekirite yo (npm run test:rules). Yo eseye vòlè modpas, achte yon kont 2 fwa, elatriye.
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, writeBatch, serverTimestamp } from "firebase/firestore";

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "malice-rules-test",
    firestore: { rules: readFileSync("firebase/firestore.rules", "utf8"), host: "127.0.0.1", port: 8086 },
  });
});
after(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "admins/boss"), {});
    await setDoc(doc(db, "accounts/a1"), { title: "Kont 1", price: 5000, status: "available", reservedBy: null, orderId: null, reservedAt: null });
    await setDoc(doc(db, "accountSecrets/a1"), { login: "x@y.com", password: "secret" });
  });
});

const user = (uid) => env.authenticatedContext(uid, { email: `${uid}@t.com` }).firestore();

function order(db, uid, { id = "o1", price = 5000, extra = {}, reserve = true } = {}) {
  const b = writeBatch(db);
  b.set(doc(db, `orders/${id}`), {
    uid, email: `${uid}@t.com`, accountId: "a1", accountTitle: "Kont 1", accountImage: "", price,
    methodId: "moncash", methodName: "MonCash", reference: "TX123", senderPhone: "37000000",
    status: "pending", createdAt: serverTimestamp(), ...extra,
  });
  if (reserve) b.update(doc(db, "accounts/a1"), { status: "reserved", reservedBy: uid, orderId: id, reservedAt: serverTimestamp() });
  return b.commit();
}

test("kliyan pa ka li imel/modpas kont yo", async () => {
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "accountSecrets/a1")));
  await assertFails(getDoc(doc(user("jan"), "accountSecrets/a1")));
  await assertSucceeds(getDoc(doc(user("boss"), "accountSecrets/a1")));
});

test("kliyan ka achte yon kont disponib", async () => {
  await assertSucceeds(order(user("jan"), "jan"));
});

test("yon kont pa ka vann 2 fwa", async () => {
  await assertSucceeds(order(user("jan"), "jan"));
  await assertFails(order(user("pol"), "pol", { id: "o2" }));
});

test("kliyan pa ka kreye kòmand san l pa rezève kont lan", async () => {
  await assertFails(order(user("jan"), "jan", { reserve: false }));
});

test("kliyan pa ka chanje pri a", async () => {
  await assertFails(order(user("jan"), "jan", { price: 1 }));
});

test("kliyan pa ka mete kòmand li valide oswa ajoute credentials", async () => {
  await assertFails(order(user("jan"), "jan", { extra: { status: "validated" } }));
  await assertFails(order(user("jan"), "jan", { extra: { credentials: { login: "a", password: "b" } } }));
  await order(user("jan"), "jan");
  await assertFails(updateDoc(doc(user("jan"), "orders/o1"), { status: "validated" }));
});

test("kliyan pa ka make kont lan vandi ni retire rezèvasyon yon lòt moun", async () => {
  await assertFails(updateDoc(doc(user("jan"), "accounts/a1"), { status: "sold" }));
  await order(user("jan"), "jan");
  const pol = user("pol");
  const b = writeBatch(pol);
  b.update(doc(pol, "accounts/a1"), { status: "available", reservedBy: null, orderId: null, reservedAt: null });
  await assertFails(b.commit());
});

test("kliyan pa ka li kòmand yon lòt moun", async () => {
  await order(user("jan"), "jan");
  await assertSucceeds(getDoc(doc(user("jan"), "orders/o1")));
  await assertFails(getDoc(doc(user("pol"), "orders/o1")));
});

test("kliyan ka anile kòmand li, kont lan retounen disponib", async () => {
  await order(user("jan"), "jan");
  const db = user("jan");
  const b = writeBatch(db);
  b.update(doc(db, "orders/o1"), { status: "cancelled", cancelledAt: serverTimestamp() });
  b.update(doc(db, "accounts/a1"), { status: "available", reservedBy: null, orderId: null, reservedAt: null });
  await assertSucceeds(b.commit());
  await assertSucceeds(order(user("pol"), "pol", { id: "o2" }));
});

test("admin valide: kont lan vandi, kliyan an wè credentials yo", async () => {
  await order(user("jan"), "jan");
  const db = user("boss");
  const b = writeBatch(db);
  b.update(doc(db, "orders/o1"), { status: "validated", credentials: { login: "x@y.com", password: "secret" } });
  b.update(doc(db, "accounts/a1"), { status: "sold" });
  await assertSucceeds(b.commit());
  const snap = await getDoc(doc(user("jan"), "orders/o1"));
  if (snap.data().credentials.password !== "secret") throw new Error("credentials pa la");
  await assertFails(order(user("pol"), "pol", { id: "o2" }));
});

test("kliyan pa ka modifye mwayen peman yo", async () => {
  await assertFails(setDoc(doc(user("jan"), "config/payments"), { methods: [] }));
  await assertSucceeds(setDoc(doc(user("boss"), "config/payments"), { methods: [] }));
});
