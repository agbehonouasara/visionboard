import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { creerServeurLocal } from './local.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { creerProduction } from './production.mjs';

test('Les quatre codes locaux restent utilisables après des demandes simultanées', async t => {
  const dossier = mkdtempSync(join(tmpdir(), 'vb-local-'));
  const serveur = creerServeurLocal(dossier);
  t.after(async () => {
    await new Promise(resolve => serveur.close(resolve));
    rmSync(dossier, { recursive: true, force: true });
  });
  await new Promise(resolve => serveur.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + serveur.address().port;
  async function appeler(route, corps) {
    const reponse = await fetch(url + '/api/inscription/' + route, {
      method: 'POST', headers: { origin: 'http://127.0.0.1:4200', 'Content-Type': 'application/json' },
      body: JSON.stringify(corps)
    });
    assert.equal(reponse.status, 200);
    return reponse.json();
  }
  const adresses = [1, 2, 3, 4].map(i => 'test' + i + '@example.org');
  const demandes = await Promise.all(adresses.map(email => appeler('code', { email })));
  const codes = JSON.parse(readFileSync(join(dossier, 'codes.json'), 'utf8'));
  assert.equal((await fetch(url + '/codes.json')).status, 404);
  await Promise.all(adresses.map(async (email, i) => {
    assert.equal(demandes[i].codesLocaux, true);
    const { preuve } = await appeler('verifier', { email, demande: demandes[i].demande, code: codes[email] });
    assert.ok(preuve);
  }));
});

test('Express en production avec quatre utilisateurs simultanés', async t => {
  const racine = mkdtempSync(join(tmpdir(), 'vb-multi-'));
  const site = join(racine, 'public');
  const env = { VISIONBOARD_ORIGIN: 'https://vision.example', VISIONBOARD_DATA: join(racine, 'prive') };
  mkdirSync(site);
  writeFileSync(join(site, 'index.html'), 'Vision Board');
  let serveur;
  const boite = new Map();
  t.after(async () => {
    if (serveur?.listening) await new Promise(resolve => serveur.close(resolve));
    rmSync(racine, { recursive: true, force: true });
  });
  assert.throws(() => creerProduction({ ...env, VISIONBOARD_DATA: site }, site));
  assert.throws(() => creerProduction({ ...env, VISIONBOARD_ORIGIN: 'http://vision.example' }, site));
  async function demarrer() {
    serveur = creerProduction(env, site, (email, code) => boite.set(email, code));
    await new Promise(resolve => serveur.listen(0, '127.0.0.1', resolve));
  }
  await demarrer();
  const url = () => 'http://127.0.0.1:' + serveur.address().port;
  assert.equal(await (await fetch(url())).text(), 'Vision Board');
  assert.equal((await fetch(url() + '/healthz')).status, 200);
  for (const origin of [env.VISIONBOARD_ORIGIN, 'https://autre.example']) {
    const prevol = await fetch(url() + '/api/session', { method: 'OPTIONS', headers: { origin } });
    const accepte = origin === env.VISIONBOARD_ORIGIN;
    assert.equal(prevol.status, accepte ? 204 : 403);
    assert.equal(prevol.headers.get('access-control-allow-origin'), accepte ? origin : null);
  }
  const comptes = [1, 2, 3, 4].map(n => ({
    email: 'personne' + n + '@example.org', motDePasse: 'exemple temporaire ' + n
  }));
  const sessions = [];
  const tous = action => Promise.all(comptes.map(action));
  async function appel(i, route, corps = {}, attendu = 200, origin = env.VISIONBOARD_ORIGIN) {
    const reponse = await fetch(url() + '/api/' + route, {
      method: 'POST', headers: { origin, 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessions[i] },
      body: JSON.stringify(corps)
    });
    assert.equal(reponse.status, attendu, route);
    return reponse.json();
  }
  const connecter = async (c, i) => { sessions[i] = (await appel(i, 'connexion', c)).idSession; };
  await appel(0, 'inscription', comptes[0], 403, 'http://localhost:4200');
  comptes[0].motDePasse = 'abcde';
  await tous(async (c, i) => {
    const email = c.email;
    const { demande } = await appel(i, 'inscription/code', { email });
    const { preuve } = await appel(i, 'inscription/verifier', { email, demande, code: boite.get(email) });
    await appel(i, 'inscription', { ...c, preuve });
  });
  await tous(connecter);
  assert.equal(new Set(sessions).size, comptes.length);
  const tableau = { titre: 'Mes rêves', photos: [] };
  const projets = await tous((c, i) => appel(i, 'tableau/enregistrer', tableau));
  await tous((c, i) => appel(i, 'messages/envoyer', { sujet: 'Question', texte: 'Question ' + i }));
  await tous(async (c, i) => {
    const id = projets[(i + 1) % comptes.length].id;
    await appel(i, 'tableau/ouvrir', { id }, 404);
    await appel(i, 'tableau/enregistrer', { ...tableau, id }, 404);
    await appel(i, 'admin/vue', {}, 403);
    assert.deepEqual((await appel(i, 'messages')).map(f => f.email), [c.email]);
  });
  assert.equal((await fetch(url() + '/comptes.json')).status, 404);
  await appel(0, 'deconnexion');
  await appel(0, 'session', {}, 401);
  await appel(1, 'session');
  await new Promise(resolve => serveur.close(resolve));
  await demarrer();
  await appel(1, 'session', {}, 401);
  await tous(connecter);
  await tous(async (c, i) => {
    assert.deepEqual((await appel(i, 'tableau')).tableaux.map(p => p.id), [projets[i].id]);
  });
});
