import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs';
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
    for (const nom of readdirSync(dossier)) {
      if (/^tableau-[a-f0-9]{64}\.json$/.test(nom)) unlinkSync(join(dossier, nom));
    }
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
  await requete('tableau', {}, 401);
  await requete('tableau/ouvrir', {}, 401);
  await requete('tableau/enregistrer', { photos: [] }, 401);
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
  const photo = {
    nom: 'image.png', x: 14.5, y: 80, angle: 90,
    url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='
  };
  const miniature = 'data:image/jpeg;base64,/9j/2Q==';
  await requete('tableau/enregistrer', { titre: 'Test', photos: [], miniature: 'https://example.com' }, 400);
  const premier = await requete('tableau/enregistrer', { titre: 'Voyage', photos: [photo], miniature });
  assert.deepEqual(premier, { id: premier.id, titre: 'Voyage', nombre: 1, miniature });
  const second = await requete('tableau/enregistrer', { titre: 'Maison', photos: [] });
  assert.notEqual(premier.id, second.id);
  const tableau = { tableaux: [second, premier] };
  const nom = readdirSync(dossier).find(n => n.startsWith('tableau-'));
  assert.deepEqual(JSON.parse(readFileSync(join(dossier, nom), 'utf8')).tableaux[1].photos, [photo]);
  await requete('tableau/enregistrer', { titre: 'Test', photos: [{ ...photo, url: 'https://example.com' }] }, 400);
  await requete('tableau/enregistrer', { titre: 'Test', photos: [{ ...photo, x: -1 }] }, 400);
  await arreter();
  await demarrer();
  await requete('connexion', profil);
  assert.deepEqual(await requete('tableau'), tableau);
  assert.deepEqual((await requete('tableau/ouvrir', { id: premier.id })).photos, [photo]);
  const sauvegarde = autorisation;
  autorisation = '';
  const autre = { ...profil, email: 'autre@example.com' };
  await requete('inscription', autre);
  await requete('connexion', autre);
  assert.deepEqual(await requete('tableau', { email: profil.email }), { tableaux: [] });
  await requete('tableau/ouvrir', { id: premier.id }, 404);
  await requete('tableau/enregistrer', { ...premier, photos: [] }, 404);
  autorisation = sauvegarde;
  assert.deepEqual(await requete('tableau'), tableau);
  const modifie = await requete('tableau/enregistrer', { ...premier, titre: 'Vacances', photos: [], miniature: undefined });
  assert.equal(modifie.id, premier.id);
  assert.deepEqual(await requete('tableau'), { tableaux: [modifie, second] });
  for (const [theme, nombre] of [['libre', 0], ['mosaique', 22], ['carnet', 12], ['coeur', 20]]) {
    const photos = Array.from({ length: nombre }, () => ({ nom: '', angle: 0, x: 0, y: 0 }));
    const modele = { titre: 'Test', theme, annee: '2031', photos };
    await requete('tableau/enregistrer', { ...modele, annee: 'abc' }, 400);
    const cree = await requete('tableau/enregistrer', modele);
    const ouvert = await requete('tableau/ouvrir', { id: cree.id });
    assert.equal(ouvert.theme, theme);
    assert.equal(ouvert.annee, '2031');
    assert.equal(ouvert.photos.length, nombre);
  }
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
