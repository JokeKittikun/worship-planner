// ทดสอบกฎสิทธิ์: cd tests && npm install && npm test (ต้องมี Java)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails as no, assertSucceeds as yes } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, writeBatch } from 'firebase/firestore';

let env;
const user = (m, verified = true) => env.authenticatedContext(m, { email: m, email_verified: verified }).firestore();
const C = 'camps/c1/';
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-worship', firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') } }); });
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async x => {
    const db = x.firestore(), put = (p, d) => setDoc(doc(db, p), d);
    await put('members/admin@x.test', { name: 'Admin', role: 'admin', rounds: [] });
    await put('members/lead@x.test', { name: 'Lead', role: 'lead', rounds: ['r1'] });
    await put('members/view@x.test', { name: 'View', role: 'view', rounds: ['r1'] });
    await put('meta/app', { camp: 'c1' }); await put('camps/c1', { name: 'c' }); await put('songs/s1', { n: 's' });
    await put(C + 'rounds/r1', { team: 'A' }); await put(C + 'rounds/r2', { team: 'B' });
    await put(C + 'ev/e1', { r: 'r1' }); await put(C + 'ev/e2', { r: 'r2' }); await put(C + 'ev/e3', { n: 'meeting' });
    await put(C + 'people/p1', { n: 'x', g: 'r1' }); await put(C + 'bud/b1', { n: 'x' });
  });
});
const paths = ['meta/app', 'camps/c1', 'songs/s1', C + 'rounds/r1', C + 'ev/e1', C + 'people/p1', C + 'bud/b1'];

test('anyone reads camp data, nobody outside edits or sees members', async () => {
  for (const db of [env.unauthenticatedContext().firestore(), user('stranger@x.test'), user('admin@x.test', false)]) {
    for (const p of paths) { await yes(getDoc(doc(db, p))); await no(updateDoc(doc(db, p), { z: 1, by: 'Admin' })); await no(deleteDoc(doc(db, p))); }
    for (const p of ['camps', 'songs', C + 'rounds', C + 'ev', C + 'people', C + 'bud']) { await yes(getDocs(collection(db, p))); await no(setDoc(doc(db, p + '/new'), { n: 'n', r: 'r1', g: 'r1', by: 'Admin' })); }
    await no(getDocs(collection(db, 'members')));
    await no(getDoc(doc(db, 'members/lead@x.test')));
    await no(setDoc(doc(db, 'members/new@x.test'), { name: 'N', role: 'admin', rounds: [], by: 'Admin' }));
    await no(getDoc(doc(db, 'other/x')));
  }
  await yes(getDoc(doc(user('stranger@x.test'), 'members/stranger@x.test')));
  await no(setDoc(doc(user('stranger@x.test'), 'members/stranger@x.test'), { name: 'S', role: 'admin', rounds: [], by: 'S' }));
});
test('members read camp data, only admins list members', async () => {
  for (const m of ['admin', 'lead', 'view']) for (const p of paths) await yes(getDoc(doc(user(m + '@x.test'), p)));
  await yes(getDocs(collection(user('admin@x.test'), 'members')));
  await no(getDocs(collection(user('lead@x.test'), 'members')));
  await no(getDoc(doc(user('view@x.test'), 'members/admin@x.test')));
});
test('viewers write nothing, even with a round listed', async () => {
  const db = user('view@x.test');
  for (const p of paths) { await no(updateDoc(doc(db, p), { z: 1, by: 'View' })); await no(deleteDoc(doc(db, p))); }
  await no(setDoc(doc(db, 'songs/new'), { n: 'n', by: 'View' }));
});
test('leads edit only their own round', async () => {
  const db = user('lead@x.test'), by = 'Lead';
  await yes(updateDoc(doc(db, C + 'rounds/r1'), { theme: 't', by }));
  await no(updateDoc(doc(db, C + 'rounds/r1'), { theme: 't', by: 'Admin' }));
  await no(updateDoc(doc(db, C + 'rounds/r2'), { theme: 't', by }));
  await no(deleteDoc(doc(db, C + 'rounds/r1')));
  await no(setDoc(doc(db, C + 'rounds/new'), { team: 'n', by }));
  await yes(setDoc(doc(db, C + 'ev/n1'), { r: 'r1', by }));
  await no(setDoc(doc(db, C + 'ev/n2'), { r: 'r2', by }));
  await no(setDoc(doc(db, C + 'ev/n3'), { n: 'x', by }));
  await yes(updateDoc(doc(db, C + 'ev/e1'), { d: 'x', by }));
  await no(updateDoc(doc(db, C + 'ev/e1'), { r: 'r2', by }));
  await no(updateDoc(doc(db, C + 'ev/e2'), { r: 'r1', by }));
  await no(deleteDoc(doc(db, C + 'ev/e3')));
  await yes(deleteDoc(doc(db, C + 'ev/e1')));
  await yes(setDoc(doc(db, C + 'people/n1'), { n: 'n', g: 'r1', by }));
  await no(setDoc(doc(db, C + 'people/n2'), { n: 'n', g: 'Choir', by }));
  await no(updateDoc(doc(db, C + 'people/p1'), { n: 'z', by }));
  await yes(setDoc(doc(db, 'songs/n1'), { n: 'n', by }));
  await no(updateDoc(doc(db, 'songs/s1'), { n: 'z', by }));
  for (const p of ['camps/c1', C + 'bud/b1', 'meta/app', 'members/lead@x.test']) await no(updateDoc(doc(db, p), { role: 'admin', by }));
});
test('admins manage everything except their own access', async () => {
  const db = user('admin@x.test'), by = 'Admin';
  for (const p of paths) await yes(updateDoc(doc(db, p), { z: 1, by }));
  await yes(setDoc(doc(db, 'members/new@x.test'), { name: 'N', role: 'lead', rounds: ['r2'], by }));
  await no(setDoc(doc(db, 'members/new2@x.test'), { name: 'N', role: 'boss', rounds: [], by }));
  await no(setDoc(doc(db, 'members/Upper@x.test'), { name: 'N', role: 'view', rounds: [], by }));
  await no(updateDoc(doc(db, 'members/admin@x.test'), { role: 'view', by }));
  await no(deleteDoc(doc(db, 'members/admin@x.test')));
  await yes(deleteDoc(doc(db, 'members/view@x.test')));
});
test('only admins delete a camp with everything in it', async () => {
  for (const m of ['lead', 'view']) await no(deleteDoc(doc(user(m + '@x.test'), 'camps/c1')));
  const db = user('admin@x.test'), b = writeBatch(db);
  for (const p of ['rounds/r1', 'rounds/r2', 'ev/e1', 'ev/e2', 'ev/e3', 'people/p1', 'bud/b1']) b.delete(doc(db, C + p));
  b.delete(doc(db, 'camps/c1'));
  await yes(b.commit());
});
test('a full import fits in one batch', async () => {
  const db = user('admin@x.test'), b = writeBatch(db);
  b.set(doc(db, 'camps/c2'), { name: 'n', by: 'Admin' }); b.set(doc(db, 'meta/app'), { camp: 'c2' });
  for (let i = 0; i < 200; i++) b.set(doc(db, `camps/c2/people/p${i}`), { n: 'n', g: 'Choir', by: 'Admin' });
  await yes(b.commit());
});
