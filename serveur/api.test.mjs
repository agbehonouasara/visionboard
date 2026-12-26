import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, writeFileSync, mkdtempSync, readdirSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { creerServeur, stockage } from './api.mjs';
import { creerInscriptions } from './inscription.mjs';

test('Inscription par mail, expiration, essais et renvoi', async t => {
  const minute = 60000;
  t.mock.timers.enable({ apis: ['Date'], now: 1000000 });
  const email = 'test@example.org';
  const codes = [];
  const service = creerInscriptions((adresse, code) => codes.push(code));
  const premier = await service.demander(email, false);
  assert.deepEqual(Object.keys(premier), ['statut', 'demande']);
  assert.equal((await service.demander(email, false)).statut, 429);
  t.mock.timers.tick(minute);
  const second = await service.demander(email, false);
  assert.notEqual(codes[0], codes[1]);
  assert.equal(service.verifier(email, premier.demande, codes[0]), null);
  for (let i = 0; i < 3; i++) {
    assert.equal(service.verifier(email, second.demande, codes[0]), null);
  }
  assert.equal(service.verifier(email, second.demande, codes[1]), null);
  t.mock.timers.tick(minute);
  const troisieme = await service.demander(email, false);
  t.mock.timers.tick(20 * minute);
  assert.equal(service.verifier(email, troisieme.demande, codes[2]), null);
  const dernier = await service.demander(email, false);
  t.mock.timers.tick(20 * minute - 1);
  const preuve = service.verifier(email, dernier.demande, codes[3]);
  assert.ok(service.autorise(email, preuve));
  t.mock.timers.tick(10 * minute);
  assert.equal(service.autorise(email, preuve), false);
  const existant = await service.demander(email, true);
  assert.equal(service.verifier(email, existant.demande, null), null);
  assert.equal((await creerInscriptions(null).demander(email, false)).statut, 502);
  const panne = creerInscriptions(async () => { throw Error('SMTP'); });
  assert.equal((await panne.demander(email, false)).statut, 502);
});

test('Comptes, persistance, sessions et droits', async t => {
  const dossier = mkdtempSync(join(tmpdir(), 'vb-test-'));
  const fichier = join(dossier, 'comptes.json');
  const boite = new Map();
  async function verifier(email) {
    const { demande } = await requete('inscription/code', { email });
    const code = boite.get(email);
    assert.match(code, /^[0-9]{3}$/);
    const verification = { email, demande, code };
    const { preuve } = await requete('inscription/verifier', verification);
    await requete('inscription/verifier', verification, 403);
    return preuve;
  }
  let serveur;
  async function demarrer() {
    serveur = creerServeur(dossier, { initialiserComptes: true, envoyerMail: (email, code) => boite.set(email, code) });
    await new Promise(resolve => serveur.listen(0, '127.0.0.1', resolve));
  }
  const arreter = () => new Promise(resolve => serveur.close(resolve));
  t.after(async () => {
    if (serveur.listening) await arreter();
    for (const nom of readdirSync(dossier)) {
      if (/^tableau-[a-f0-9]{64}\.json(\.versions\.json)?$/.test(nom) || ['activation-admin.txt', 'messages.json', 'medias.json'].includes(nom)) unlinkSync(join(dossier, nom));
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
    if (['connexion', 'activation'].includes(route) && reponse.ok) {
      assert.match(resultat.idSession, /^[a-f0-9]{64}$/);
      autorisation = 'Bearer ' + resultat.idSession;
    }
    return resultat;
  }

  await demarrer();
  assert.deepEqual(JSON.parse(readFileSync(fichier, 'utf8')).comptes, []);
  await requete('tableau', {}, 401);
  await requete('tableau/ouvrir', {}, 401);
  await requete('tableau/enregistrer', { photos: [] }, 401);
  await requete('inscription', profil, 403, 'https://example.org');
  await requete('inscription', profil, 403);
  const preuve = await verifier(profil.email);
  await requete('inscription', { ...profil, preuve, motDePasse: 'abcd' }, 400);
  await requete('inscription', { ...profil, preuve, email: 'tiers@example.com' }, 403);
  await requete('inscription', { ...profil, preuve });
  await requete('inscription', { ...profil, preuve, motDePasse: 'autre mot de passe' }, 403);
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
  const preferences = { nom: 'Sara', discret: true, notifications: false,
    objectifs: [{ texte: 'Voyager', fait: true }] };
  await requete('profil', {}, 200);
  await requete('profil/enregistrer', { ...preferences, discret: 'non' }, 400);
  await requete('profil/enregistrer', { ...preferences, email: 'autre@example.com' });
  const premier = await requete('tableau/enregistrer', { titre: 'Voyage', photos: [photo], miniature });
  assert.deepEqual(premier, { id: premier.id, titre: 'Voyage', nombre: 1, miniature });
  const second = await requete('tableau/enregistrer', { titre: 'Maison', photos: [] });
  assert.notEqual(premier.id, second.id);
  const tableau = { tableaux: [second, premier] };
  const nom = readdirSync(dossier).find(n => n.startsWith('tableau-') && !n.endsWith('.versions.json'));
  assert.deepEqual(JSON.parse(readFileSync(join(dossier, nom), 'utf8')).tableaux[1].photos, [photo]);
  await requete('tableau/enregistrer', { titre: 'Test', photos: [{ ...photo, url: 'https://example.com' }] }, 400);
  await requete('tableau/enregistrer', { titre: 'Test', photos: [{ ...photo, x: -1 }] }, 400);
  await arreter();
  await demarrer();
  await requete('connexion', profil);
  assert.deepEqual(await requete('tableau'), tableau);
  assert.deepEqual((await requete('tableau/ouvrir', { id: premier.id })).photos, [photo]);
  assert.deepEqual(await requete('profil'), { ...preferences, email: profil.email });
  const but = { id: 'fc837ca2-c929-41e1-9af7-4445e8225b49', texte: 'Courir 10 km', fait: false, annee: '2031' };
  await requete('profil/objectifs', { objectifs: [but, { ...but, texte: '  ' }] }, 400);
  await requete('profil/objectifs', { objectifs: [{ ...but, annee: '31' }] }, 400);
  assert.deepEqual((await requete('profil')).objectifs, preferences.objectifs);
  const objectifs = [...preferences.objectifs, but];
  for (let i = 0; i < 2; i++) {
    assert.deepEqual(await requete('profil/objectifs', { objectifs: [but] }),
      { ...preferences, email: profil.email, objectifs });
  }
  await requete('profil/enregistrer', { ...preferences, objectifs });
  assert.deepEqual((await requete('profil')).objectifs, objectifs);
  const termine = { ...but, fait: true, faitLe: '2031-02-28' };
  await requete('profil/enregistrer', { ...preferences, objectifs: [{ ...termine, faitLe: '2031-02-29' }] }, 400);
  await requete('profil/enregistrer', { ...preferences, objectifs: [termine] });
  assert.deepEqual((await requete('profil')).objectifs, [termine]);
  const liee = { ...photo, objectifId: but.id };
  await requete('tableau/enregistrer', { ...premier, photos: [liee], miniature });
  assert.deepEqual((await requete('tableau/ouvrir', { id: premier.id })).photos, [liee]);
  await requete('tableau/enregistrer', { ...premier, photos: [photo], miniature });
  await requete('tableau/enregistrer', { ...second, photos: [] });
  const sauvegarde = autorisation;
  autorisation = '';
  const autre = { ...profil, email: 'autre@example.com' };
  await requete('inscription', { ...autre, preuve: await verifier(autre.email) });
  await requete('connexion', autre);
  assert.deepEqual((await requete('profil')).objectifs, []);
  const aide = await requete('messages/envoyer', { sujet: 'Tableau perdu', texte: 'Mon tableau', email: profil.email });
  const perdu = await requete('tableau/enregistrer', { titre: 'Souvenirs', photos: [photo] });
  for (let i = 0; i < 3; i++) {
    await requete('tableau/enregistrer', { id: perdu.id, titre: 'Modifié', photos: [] });
  }
  await requete('admin/vue', {}, 403);
  await requete('admin/restaurer', {}, 403);
  await requete('messages/statut', { id: aide.id, resolu: true }, 403);
  assert.equal((await requete('tableau', { email: profil.email })).tableaux[0].id, perdu.id);
  await requete('tableau/ouvrir', { id: premier.id }, 404);
  await requete('tableau/enregistrer', { ...premier, photos: [] }, 404);
  autorisation = sauvegarde;
  assert.deepEqual(await requete('messages'), []);
  await requete('messages/envoyer', { id: aide.id, texte: 'Privé' }, 404);
  assert.deepEqual(await requete('tableau'), tableau);
  const modifie = await requete('tableau/enregistrer', { ...premier, titre: 'Vacances', photos: [], miniature: undefined });
  assert.equal(modifie.id, premier.id);
  assert.deepEqual(await requete('tableau'), { tableaux: [modifie, second] });
  const calques = ['texte', 'sticker', 'forme'].map(type => ({ ...photo, type }));
  Object.assign(calques[0], { police: 'signature', couleurTexte: '#790e25' });
  const essai = await requete('tableau/enregistrer', { titre: 'Création', photos: calques });
  assert.equal(essai.nombre, 0);
  assert.deepEqual((await requete('tableau/ouvrir', { id: essai.id })).photos, calques);
  for (const [theme, nombre] of [['libre', 0], ['mosaique', 22], ['carnet', 12], ['coeur', 20], ['souvenir', 5], ['chrome', 22], ['boite', 7], ['dreamer', 36],
    ['victory', 23], ['pink', 29], ['myyear', 30], ['balance', 20], ['pop', 31], ['manifest', 34], ['hopes', 38],
    ['golden', 23], ['nocturne', 38], ['lucky', 50], ['cacao', 32], ['blush', 25]]) {
    const photos = Array.from({ length: nombre }, () => ({ nom: '', angle: 0, x: 0, y: 0 }));
    const decor = { nom: theme === 'souvenir' ? 'Mon voyage à Rome' : '', angle: 17, taille: 125, x: 52, y: 47 };
    if (nombre) Object.assign(photos[0], { angle: 37, taille: 144, plan: 3, x: 15, y: 25 });
    const modele = { titre: 'Test', theme, annee: '2031', photos, decor };
    await requete('tableau/enregistrer', { ...modele, decor: { ...decor, taille: 500 } }, 400);
    await requete('tableau/enregistrer', { ...modele, annee: 'abc' }, 400);
    const cree = await requete('tableau/enregistrer', modele);
    const ouvert = await requete('tableau/ouvrir', { id: cree.id });
    assert.equal(ouvert.theme, theme);
    assert.equal(ouvert.annee, '2031');
    assert.deepEqual(ouvert.photos, photos);
    assert.deepEqual(ouvert.decor, decor);
    if (theme === 'dreamer') {
      const liste = { cle: 'envies', nom: 'Wish list', police: 'courier', couleur: '#ffffff', x: 89, y: 10, angle: 0,
        texte: Array(13).fill('MORE MUSIC').join('\n') };
      await requete('tableau/enregistrer', { ...modele, id: cree.id, motifs: [liste] });
      assert.deepEqual((await requete('tableau/ouvrir', { id: cree.id })).motifs, [liste]);
    }
    if (theme === 'carnet') {
      const motif = { cle: 'etoile0', nom: 'Étoile 1', couleur: '#97072c', x: 45, y: 30, angle: 12, taille: 75, plan: 1 };
      for (const motifs of [[motif], []]) {
        await requete('tableau/enregistrer', { ...modele, id: cree.id, motifs });
        assert.deepEqual((await requete('tableau/ouvrir', { id: cree.id })).motifs, motifs);
      }
      for (const motifs of [[motif, motif], [{ ...motif, couleur: 'url(#test)' }], [{ ...motif, taille: 350 }]]) {
        await requete('tableau/enregistrer', { ...modele, id: cree.id, motifs }, 400);
      }
    }
    if (theme !== 'libre') {
      const cases = photos.map((p, caseId) => ({ ...p, caseId }));
      cases.push({ ...photo, caseId: nombre });
      for (const liste of [cases, cases.slice(-1), []]) {
        await requete('tableau/enregistrer', { ...modele, id: cree.id, photos: liste });
        const relu = await requete('tableau/ouvrir', { id: cree.id });
        assert.deepEqual(relu.photos, liste);
      }
    }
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
  await requete('connexion', profil, 401);
  const invitation = join(dossier, 'activation-admin.txt');
  const activation = { code: 'A_9-z' };
  await requete('activation', activation, 403);
  writeFileSync(invitation, activation.code);
  await requete('activation', { code: 'bbbbb' }, 403);
  assert.equal((await requete('activation', activation)).role, 'admin');
  await requete('titre', { titre: 'Test' });
  assert.equal(stockage(dossier).donnees.titre, 'Test');
  await requete('profil', {}, 403);
  const admin = autorisation;
  const vue = await requete('admin/vue');
  assert.equal(vue.demandes, 1);
  assert.equal(vue.utilisateurs.length, 1);
  assert.ok(!JSON.stringify(vue).includes('empreinte'));
  assert.equal((await requete('messages'))[0].email, autre.email);
  const historique = await requete('admin/versions', { email: autre.email });
  assert.equal(historique.length, 4);
  const version = historique.find(v => v.titre === 'Souvenirs');
  await requete('admin/restaurer', { email: autre.email, id: version.id });
  await requete('messages/envoyer', { id: aide.id, texte: 'Tableau restauré.' });
  await requete('messages/statut', { id: aide.id, resolu: true });
  assert.equal((await requete('admin/vue')).demandes, 0);
  await requete('admin/modele', { theme: 'coeur', masquer: true });
  await requete('admin/media', { nom: 'partage.png', url: photo.url });
  autorisation = ''; // Deuxième navigateur indépendant du compte administrateur.
  await requete('connexion', autre);
  const utilisateur = autorisation;
  const contenu = await requete('bibliotheque');
  assert.deepEqual(contenu.masques, ['coeur']);
  assert.equal(contenu.medias[0].url, photo.url);
  await requete('tableau/enregistrer', { titre: 'Test', theme: 'coeur', annee: '2031', photos: [] }, 403);
  const echanges = await requete('messages');
  assert.equal(echanges[0].messages[1].texte, 'Tableau restauré.');
  assert.equal(echanges[0].resolu, true);
  const liste = (await requete('tableau')).tableaux;
  assert.equal(liste.length, 2);
  assert.equal(liste[1].id, perdu.id);
  assert.deepEqual((await requete('tableau/ouvrir', { id: liste[0].id })).photos, [photo]);
  autorisation = admin;
  await requete('admin/utilisateur', { email: autre.email, nom: 'Test', suspendu: true });
  autorisation = utilisateur;
  await requete('session', {}, 401);
  await requete('connexion', autre, 403);
  autorisation = admin;
  await requete('admin/utilisateur', { email: autre.email, nom: 'Test', suspendu: false });
  await requete('connexion', autre);
  await requete('connexion', { ...autre, studio: true }, 403);
  const ancien = { email: 'admin@visionboard.local', motDePasse: 'mot de passe de test unique' };
  await requete('inscription', ancien, 403);
  await requete('connexion', ancien, 403);
  assert.equal((await requete('activation', activation)).role, 'admin');
  await requete('admin/vue');
  await requete('deconnexion');
  writeFileSync(invitation, 'AB_1234');
  await requete('activation', activation, 403);
  await requete('activation', { code: 'AB_1234' });
  await requete('admin/vue');
  assert.equal((await requete('connexion', autre)).role, 'user');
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

import { creerCode, invitationValide, suivreInvitation, dureeCode } from './code-admin.mjs';
import { statSync } from 'node:fs';

test('Code admin de 5 à 7 octets et rotation après 24 h', t => {
  const dossier = mkdtempSync(join(tmpdir(), 'vb-code-'));
  const fichier = join(dossier, 'activation-admin.txt');
  t.after(() => {
    if (existsSync(fichier)) unlinkSync(fichier);
    rmdirSync(dossier);
  });
  for (const code of ['1234', '12345', 'Ab_123', 'Ab-1234', '12345678']) {
    writeFileSync(fichier, code);
    assert.equal(invitationValide(fichier, code), code.length >= 5 && code.length <= 7);
  }
  creerCode(fichier, true);
  const premier = readFileSync(fichier, 'utf8');
  assert.equal(Buffer.byteLength(premier), 7);
  const debut = Math.ceil(statSync(fichier).mtimeMs);
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: debut });
  const arreter = suivreInvitation(fichier);
  try {
    t.mock.timers.tick(dureeCode - 2);
    assert.equal(invitationValide(fichier, premier), true);
    t.mock.timers.tick(2);
    assert.notEqual(readFileSync(fichier, 'utf8'), premier);
  } finally {
    arreter();
  }
});
