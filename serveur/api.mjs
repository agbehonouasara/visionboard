import { invitationValide, suivreInvitation } from './code-admin.mjs';
import { creerEnvoi, creerInscriptions } from './inscription.mjs';
import { archiver, studio, themes } from './studio.mjs';
import { creerGestionSessions } from './sessions.mjs';
import { createServer } from 'node:http';
import express from 'express';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const deriver = promisify(scrypt);
const aleatoire = () => randomBytes(32).toString('hex');
export const dossier = process.env.VISIONBOARD_DATA || join(homedir(), '.visionboard');

function fichierTableau(repertoire, email) {
  const nom = createHash('sha256').update(email).digest('hex');
  return join(repertoire, 'tableau-' + nom + '.json');
}

const polices = ['georgia', 'arial', 'manuscrite', 'signature', 'impact', 'courier', 'times', 'verdana'];
const idObjectifValide = id => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);
function objectifValide(o) {
  return o && typeof o.texte === 'string' && o.texte.trim() && o.texte.length <= 160
    && (o.faitLe === undefined || (o.fait && typeof o.faitLe === 'string'
      && /^\d{4}-\d{2}-\d{2}$/.test(o.faitLe) && Number.isFinite(Date.parse(o.faitLe))
      && new Date(o.faitLe).toISOString().slice(0, 10) === o.faitLe))
    && typeof o.fait === 'boolean' && ((o.id === undefined && o.annee === undefined)
      || (idObjectifValide(o.id) && typeof o.annee === 'string' && /^[1-9][0-9]{3}$/.test(o.annee)));
}

function emplacementValide(photo) {
  return photo && (photo.url === undefined || (typeof photo.url === 'string'
      && /^data:image\/(jpeg|png|gif|webp|avif);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo.url)))
    && (photo.type === undefined || (photo.url && ['texte', 'sticker', 'forme'].includes(photo.type)))
    && (photo.police === undefined || polices.includes(photo.police))
    && (photo.couleurTexte === undefined || (photo.type === 'texte' && typeof photo.couleurTexte === 'string' && /^#[a-f0-9]{6}$/i.test(photo.couleurTexte)))
    && (photo.objectifId === undefined || idObjectifValide(photo.objectifId))
    && typeof photo.nom === 'string' && photo.nom.length <= 512
    && Number.isFinite(photo.angle) && photo.angle >= 0 && photo.angle <= 360
    && (photo.taille === undefined || (Number.isFinite(photo.taille) && photo.taille >= 30 && photo.taille <= 200))
    && (photo.caseId === undefined || (Number.isSafeInteger(photo.caseId) && photo.caseId >= 0))
    && (photo.plan === undefined || (Number.isSafeInteger(photo.plan) && photo.plan >= 0))
    && [photo.x, photo.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100);
}

function motifsValides(motifs, theme) {
  const collage = theme === 'dreamer';
  return Array.isArray(motifs) && motifs.length <= 40 &&
    motifs.every(m => emplacementValide(m) && !m.url && !m.type &&
      typeof m.cle === 'string' && /^[a-z0-9-]{1,32}$/.test(m.cle) &&
      typeof m.couleur === 'string' && /^#[a-f0-9]{6}$/i.test(m.couleur) &&
      (m.texte === undefined || (typeof m.texte === 'string' && m.texte.length <= (collage ? 240 : 60) && m.texte.split('\n').length <= (collage ? 16 : 3)))) &&
    new Set(motifs.map(m => m.cle)).size === motifs.length;
}

// La liste contient uniquement le résumé et une vue réduite du tableau.
function resume(tableau) {
  return { id: tableau.id, titre: tableau.titre, nombre: tableau.photos.filter(p => p.nom && !p.type).length, theme: tableau.theme, annee: tableau.annee, miniature: tableau.miniature };
}

function emplacements(photos) {
  return photos.map(({ nom, angle, x, y, url, taille, plan, caseId, type, police, couleurTexte, objectifId }) => ({ nom, angle, x, y, url, taille, plan, caseId, type, police, couleurTexte, objectifId }));
}

export function lireTableaux(fichier, titre) {
  if (!existsSync(fichier)) return [];
  const ancien = JSON.parse(readFileSync(fichier, 'utf8'));
  if (Array.isArray(ancien.tableaux)) return ancien.tableaux;
  if (!ancien.photos.every(emplacementValide)) throw new Error('Ancien format invalide');
  return [{ id: 'initial', titre, photos: emplacements(ancien.photos) }];
}

export function ecrireTableaux(fichier, tableaux) {
  const temporaire = fichier + '.' + aleatoire();
  writeFileSync(temporaire, JSON.stringify({ tableaux }), { mode: 0o600, flag: 'wx' });
  renameSync(temporaire, fichier);
}

export function stockage(repertoire, initialiser = false) {
  const fichier = join(repertoire, 'comptes.json');
  const vide = { titre: 'Mon vision board', comptes: [] };
  if (initialiser && !existsSync(fichier)) {
    mkdirSync(repertoire, { recursive: true, mode: 0o700 });
    writeFileSync(fichier, JSON.stringify(vide, null, 2), { mode: 0o600, flag: 'wx' });
  }
  const donnees = existsSync(fichier) ? JSON.parse(readFileSync(fichier, 'utf8')) : vide;

  function sauvegarder(nouveau) {
    mkdirSync(repertoire, { recursive: true, mode: 0o700 });
    const temporaire = fichier + '.' + aleatoire();
    writeFileSync(temporaire, JSON.stringify(nouveau, null, 2), { mode: 0o600, flag: 'wx' });
    renameSync(temporaire, fichier);
    Object.assign(donnees, nouveau);
  }

  return { donnees, sauvegarder };
}

async function empreinte(motDePasse, sel) {
  return deriver(motDePasse, sel, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 });
}

export function creerServeur(repertoire = dossier, options = {}) {
  const app = options.app ?? express();
  app.disable('x-powered-by');
  const origines = options.origine ? [options.origine] : ['http://localhost:4200', 'http://127.0.0.1:4200'];
  const { donnees, sauvegarder } = stockage(repertoire, options.initialiserComptes);
  const sessions = creerGestionSessions();
  const inscriptions = creerInscriptions(options.envoyerMail ?? creerEnvoi(process.env));
  const tentatives = new Map();
  const selFictif = aleatoire();
  let calculs = 0;
  const attente = [];
  const chemin = email => fichierTableau(repertoire, email);
  const contexte = {
    repertoire, donnees, sauvegarder, sessions, chemin,
    tableaux: email => lireTableaux(chemin(email), donnees.titre),
    enregistrer: ecrireTableaux
  };

  const invitation = join(repertoire, 'activation-admin.txt');
  const adresseAdmin = 'admin@visionboard.local';
  app.all(/^\/api\//, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const envoyer = (code, contenu = {}) => {
      res.writeHead(code);
      res.end(JSON.stringify(contenu));
    };

    if (!origines.includes(req.headers.origin)) return envoyer(403);
    if (options.origine) {
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Origin', options.origine);
      if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Methods', 'POST');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        return res.status(204).end();
      }
    }
    if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
      return envoyer(403);
    }
    const id = req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    const sauvegarde = req.url === '/api/tableau/enregistrer';
    if (sauvegarde && !sessions.lire(id)) return envoyer(401);
    const ajoutMedia = req.url === '/api/admin/media';
    if (ajoutMedia && sessions.lire(id)?.role !== 'admin') return envoyer(403);
    const limiteCorps = sauvegarde ? 32 * 1024 * 1024 : ajoutMedia ? 3 * 1024 * 1024
      : req.url.startsWith('/api/profil/') ? 65536 : 4096;
    let corps;
    try {
      let texte = '';
      req.setEncoding('utf8');
      for await (const bloc of req) {
        texte += bloc;
        if (texte.length > limiteCorps) return envoyer(413);
      }
      corps = JSON.parse(texte);
      if (!corps || typeof corps !== 'object') return envoyer(400);
    } catch { return envoyer(400); }

    try {
      const maintenant = Date.now();
      const session = sessions.lire(id);

      if (['/api/profil', '/api/profil/enregistrer', '/api/profil/objectifs'].includes(req.url)) {
        if (!session) return envoyer(401);
        if (session.role !== 'user') return envoyer(403);
        const compte = donnees.comptes.find(c => c.email === session.email);
        const actuel = { nom: '', objectifs: [], notifications: true, discret: false, ...compte.profil };
        if (req.url === '/api/profil') return envoyer(200, { email: session.email, ...actuel });
        if (req.url === '/api/profil/objectifs') {
          // Ajouter au profil courant sans écraser les autres préférences ou doubler un envoi relancé.
          const ajouts = corps.objectifs;
          if (!Array.isArray(ajouts) || !ajouts.length || !ajouts.every(o => objectifValide(o) && o.id && !o.fait)) return envoyer(400);
          const ids = new Set(actuel.objectifs.map(o => o.id));
          actuel.objectifs = [...actuel.objectifs];
          for (const o of ajouts) {
            if (ids.has(o.id)) continue;
            ids.add(o.id);
            actuel.objectifs.push(o);
            if (actuel.objectifs.length > 100) return envoyer(409);
          }
          corps = actuel;
        }
        const { nom, objectifs, notifications, discret } = corps;
        if (typeof nom !== 'string' || nom.length > 60 || typeof notifications !== 'boolean'
            || typeof discret !== 'boolean' || !Array.isArray(objectifs) || objectifs.length > 100
            || !objectifs.every(objectifValide)) return envoyer(400);
        const profil = { nom: nom.trim(), notifications, discret,
          objectifs: objectifs.map(o => ({ texte: o.texte.trim(), fait: o.fait, id: o.id, annee: o.annee, faitLe: o.faitLe })) };
        const comptes = donnees.comptes.map(c => c === compte ? { ...c, profil } : c);
        sauvegarder({ ...donnees, comptes });
        return envoyer(200, { email: session.email, ...profil });
      }
      if (req.url.startsWith('/api/admin/') || req.url.startsWith('/api/messages') || req.url === '/api/bibliotheque') {
        return studio(contexte, req.url, session, corps, envoyer);
      }

      if (req.url === '/api/deconnexion') {
        sessions.fermer(id);
        return envoyer(200);
      }
      if (req.url === '/api/session') {
        if (!session) return envoyer(401);
        return envoyer(200, { role: session.role, titre: donnees.titre });
      }
      if (sauvegarde || req.url === '/api/tableau' || req.url === '/api/tableau/ouvrir') {
        if (!session) return envoyer(401);
        if (session.role !== 'user') return envoyer(403);
        const fichier = fichierTableau(repertoire, session.email);
        const tableaux = lireTableaux(fichier, donnees.titre);
        if (req.url === '/api/tableau') return envoyer(200, { tableaux: tableaux.map(resume) });
        if (req.url === '/api/tableau/ouvrir') {
          const tableau = tableaux.find(t => t.id === corps.id);
          return tableau ? envoyer(200, tableau) : envoyer(404);
        }

        const { id, titre, photos, miniature, theme, annee, decor, motifs } = corps;
        if (motifs !== undefined && !motifsValides(motifs, theme)) return envoyer(400);
        if (decor !== undefined && (!emplacementValide(decor) || decor.url || (theme === 'souvenir' ? decor.nom.length > 120 : decor.nom))) return envoyer(400);

        if (annee !== undefined && (typeof annee !== 'string' || !/^[1-9][0-9]{3}$/.test(annee))) return envoyer(400);
        if (theme !== undefined && theme !== 'libre' &&
            (!annee || !themes.includes(theme))) return envoyer(400);
        if (miniature !== undefined && (typeof miniature !== 'string' || miniature.length > 700000 ||
            !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(miniature))) return envoyer(400);
        if (typeof titre !== 'string' || !titre.trim() || titre.length > 60 ||
            !Array.isArray(photos) || !photos.every(emplacementValide)) return envoyer(400);
        if (id != null && !tableaux.some(t => t.id === id)) return envoyer(404);

        if (id == null && donnees.masques?.includes(theme)) return envoyer(403);
        const tableau = { id: id ?? aleatoire(), titre: titre.trim(), theme, annee, miniature, decor: decor && emplacements([decor])[0], photos: emplacements(photos) };
        if (motifs) tableau.motifs = motifs.map(({ cle, nom, couleur, texte, x, y, angle, taille, plan, police }) =>
          ({ cle, nom, couleur, texte, x, y, angle, taille, plan, police }));
        const autres = tableaux.filter(t => t.id !== tableau.id);
        archiver(fichier, tableau, tableaux.find(t => t.id === tableau.id));
        ecrireTableaux(fichier, [tableau, ...autres]);
        return envoyer(200, resume(tableau));
      }
      if (req.url === '/api/titre') {
        if (session?.role !== 'admin') return envoyer(403);
        if (typeof corps.titre !== 'string' || !corps.titre.trim() || corps.titre.length > 60) return envoyer(400);
        sauvegarder({ ...donnees, titre: corps.titre.trim() });
        return envoyer(200, { titre: donnees.titre });
      }
      const demanderCode = req.url === '/api/inscription/code';
      const verifierCode = req.url === '/api/inscription/verifier';
      if (!demanderCode && !verifierCode && !['/api/inscription', '/api/connexion', '/api/activation'].includes(req.url)) return envoyer(404);
      const activation = req.url === '/api/activation';
      const inscription = req.url === '/api/inscription';
      const { email, motDePasse } = corps;
      let adresse = adresseAdmin;
      if (!activation) {
        if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return envoyer(400);
        adresse = email.toLowerCase();
        if (adresse === adresseAdmin || corps.studio === true) return envoyer(403);
        if (demanderCode) {
          if (!/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(adresse)) return envoyer(400);
          const existe = donnees.comptes.some(c => c.email === adresse);
          const { statut, demande } = await inscriptions.demander(adresse, existe);
          return envoyer(statut, { demande, codesLocaux: options.codesLocaux });
        }
        if (verifierCode) {
          const preuve = inscriptions.verifier(adresse, corps.demande, corps.code);
          return preuve ? envoyer(200, { preuve }) : envoyer(403);
        }
        if (typeof motDePasse !== 'string' || motDePasse.length > 128) return envoyer(400);
        if (inscription && [...motDePasse].length < 5) return envoyer(400);
        if (inscription && !inscriptions.autorise(adresse, corps.preuve)) return envoyer(403);
      }

      for (const [cle, limite] of tentatives) {
        if (limite.fin <= maintenant) tentatives.delete(cle);
      }
      const limite = tentatives.get(adresse) ?? { nombre: 0, fin: maintenant + 60000 };
      if (limite.nombre >= 8) return envoyer(429);
      if (!activation && attente.length >= 16) return envoyer(503);
      // Compter aussi les codes incorrects avant de les vérifier.
      limite.nombre++;
      tentatives.set(adresse, limite);

      const compte = donnees.comptes.find(c => c.email === adresse);
      if (activation) {
        if (!invitationValide(invitation, corps.code)) return envoyer(403);
        if (compte && (compte.role !== 'admin' || compte.suspendu)) return envoyer(403);
        const admin = compte ?? { email: adresseAdmin, role: 'admin' };
        if (!compte) sauvegarder({ ...donnees, comptes: [...donnees.comptes, admin] });
        tentatives.delete(adresse);
        sessions.fermer(id);
        const idSession = sessions.ouvrir(admin);
        return envoyer(200, { idSession, role: 'admin', titre: donnees.titre });
      }

      const sel = inscription ? aleatoire() : compte?.sel ?? selFictif;
      let hash;
      // Sur les petits serveurs, chaque calcul scrypt réserve déjà 128 Mio.
      if (calculs < (options.calculsMax ?? 2)) calculs++;
      else await new Promise(resolve => attente.push(resolve));
      try {
        if (res.destroyed) return;
        hash = await empreinte(motDePasse, sel);
      } finally {
        const suivant = attente.shift();
        if (suivant) suivant();
        else calculs--;
      }

      if (inscription) {
        // Une seule inscription peut consommer la preuve, même après une attente.
        if (!inscriptions.autorise(adresse, corps.preuve)) return envoyer(403);
        inscriptions.terminer(adresse);
        if (!donnees.comptes.some(c => c.email === adresse)) {
          const profil = { email: adresse, role: 'user', sel, empreinte: hash.toString('hex') };
          sauvegarder({ ...donnees, comptes: [...donnees.comptes, profil] });
        }
        return envoyer(200);
      }
      if (compte?.role !== 'user' || !timingSafeEqual(hash, Buffer.from(compte.empreinte, 'hex'))) return envoyer(401);
      const actuel = donnees.comptes.find(c => c.email === adresse);
      if (actuel.suspendu || actuel.role !== 'user') return envoyer(403);
      tentatives.delete(adresse);
      sessions.fermer(id);
      const idSession = sessions.ouvrir(compte);
      return envoyer(200, { idSession, role: compte.role, titre: donnees.titre });
    } catch { envoyer(500); }
  });
  const serveur = createServer(app);
  serveur.on('listening', () => {
    const arreter = suivreInvitation(invitation);
    serveur.once('close', arreter);
  });
  return serveur;
}
