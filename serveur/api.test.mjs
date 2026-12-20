import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { creerServeur, stockage } from './api.mjs';

test('Comptes, persistance, sessions et droits', async t => {
  const dossier = mkdtempSync(join(tmpdir(), 'vb-test-'));
  const fichier = join(dossier, 'comptes.json');
  let serveur;
  async function demarrer() {
    serveur = creerServeur(dossier);
    await new Promise(resolve => serveur.listen(0, '127.0.0.1', resolve));
  }
  const arreter = () => new Promise(resolve => serveur.close(resolve));
  t.after(async () => {
    if (serveur.listening) await arreter();
    unlinkSync(fichier);
    rmdirSync(dossier);
  });
  const profil = { email: 'test@example.com', motDePasse: 'exemple temporaire 2027', role: 'admin' };
  let autorisation = '';
  async function requete(route, contenu = {}, code = 200, origin = 'http://localhost:4200') {
    const reponse = await fetch('http://127.0.0.1:' + serveur.address().port + '/api/' + route, {
      method: 'POST', headers: { origin, Authorization: autorisation, 'Content-Type': 'application/json' },
      body: JSON.stringify(contenu)
    });
    assert.equal(reponse.status, code, route);
    assert.equal(reponse.headers.has('set-cookie'), false);
    const resultat = await reponse.json();
    if (route === 'connexion' && reponse.ok) {
      assert.match(resultat.idSession, /^[a-f0-9]{64}$/);
      autorisation = 'Bearer ' + resultat.idSession;
    }
    return resultat;
  }

  await demarrer();
  await requete('inscription', profil, 403, 'https://example.org');
  await requete('inscription', { ...profil, motDePasse: 'court' }, 400);
  await requete('inscription', profil);
  await requete('inscription', { ...profil, motDePasse: 'autre mot de passe' });
  const texte = readFileSync(fichier, 'utf8');
  assert.ok(!texte.includes(profil.motDePasse));
  assert.equal(JSON.parse(texte).comptes.length, 1);
  await arreter();
  await demarrer();
  await requete('connexion', { ...profil, motDePasse: 'demo' }, 401);
  assert.equal((await requete('connexion', profil)).role, 'user');
  assert.equal((await requete('session')).role, 'user');
  const sauvegarde = autorisation;
  autorisation = '';
  await requete('session', {}, 401);
  autorisation = sauvegarde;
  await requete('titre', { titre: 'Test' }, 403);
  await requete('deconnexion');
  await requete('session', {}, 401);
  await arreter();
  const base = stockage(dossier);
  base.donnees.comptes[0].role = 'admin';
  base.sauvegarder(base.donnees);
  await demarrer();
  assert.equal((await requete('connexion', profil)).role, 'admin');
  await requete('titre', { titre: 'Test' });
  assert.equal(stockage(dossier).donnees.titre, 'Test');
});
import { creerGestionSessions } from './sessions.mjs';

test('Sessions indépendantes, fermeture et expiration après une heure sans contact', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const sessions = creerGestionSessions();
  const profil = { email: 'test@example.com', role: 'user' };
  const id = sessions.ouvrir(profil);
  const autre = sessions.ouvrir(profil);
  assert.notEqual(id, autre);
  assert.equal(sessions.lire(id).email, profil.email);
  sessions.fermer(id);
  assert.equal(sessions.lire(id), undefined);
  assert.equal(sessions.lire(autre).role, 'user');
  t.mock.timers.tick(3000000);
  assert.equal(sessions.lire(autre).role, 'user');
  t.mock.timers.tick(3000000);
  assert.equal(sessions.lire(autre).role, 'user');
  t.mock.timers.tick(3600000);
  assert.equal(sessions.lire(autre), undefined);
});
