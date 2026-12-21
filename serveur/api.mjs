import { archiver, studio } from './studio.mjs';
import { creerGestionSessions } from './sessions.mjs';
import { createServer } from 'node:http';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const deriver = promisify(scrypt);
const aleatoire = () => randomBytes(32).toString('hex');
export const dossier = join(homedir(), '.visionboard');

function fichierTableau(repertoire, email) {
  const nom = createHash('sha256').update(email).digest('hex');
  return join(repertoire, 'tableau-' + nom + '.json');
}

function emplacementValide(photo) {
  return photo && (photo.url === undefined || (typeof photo.url === 'string'
      && /^data:image\/(jpeg|png|gif|webp|avif);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo.url)))
    && (photo.type === undefined || (photo.url && ['texte', 'sticker', 'forme'].includes(photo.type)))
    && typeof photo.nom === 'string' && photo.nom.length <= 512
    && Number.isFinite(photo.angle) && photo.angle >= 0 && photo.angle <= 360
    && (photo.taille === undefined || (Number.isFinite(photo.taille) && photo.taille >= 30 && photo.taille <= 200))
    && (photo.caseId === undefined || (Number.isSafeInteger(photo.caseId) && photo.caseId >= 0))
    && (photo.plan === undefined || (Number.isSafeInteger(photo.plan) && photo.plan >= 0))
    && [photo.x, photo.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100);
}

// La liste contient uniquement le résumé et une vue réduite du tableau.
function resume(tableau) {
  return { id: tableau.id, titre: tableau.titre, nombre: tableau.photos.filter(p => p.nom && !p.type).length, theme: tableau.theme, annee: tableau.annee, miniature: tableau.miniature };
}

function emplacements(photos) {
  return photos.map(({ nom, angle, x, y, url, taille, plan, caseId, type }) => ({ nom, angle, x, y, url, taille, plan, caseId, type }));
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

export function stockage(repertoire) {
  const fichier = join(repertoire, 'comptes.json');
  const donnees = existsSync(fichier)
    ? JSON.parse(readFileSync(fichier, 'utf8'))
    : { titre: 'Mon vision board', comptes: [] };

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

function invitationValide(fichier, code) {
  if (typeof code !== 'string' || !/^[0-9a-f]{48}$/.test(code) || !existsSync(fichier)) return false;
  if (Date.now() - statSync(fichier).mtimeMs >= 24 * 60 * 60 * 1000) return false;
  const attendu = readFileSync(fichier);
  return attendu.length === 48 && timingSafeEqual(attendu, Buffer.from(code));
}

export function creerServeur(repertoire = dossier) {
  const { donnees, sauvegarder } = stockage(repertoire);
  const sessions = creerGestionSessions();
  const tentatives = new Map();
  const selFictif = aleatoire();
  let calculs = 0;
  const chemin = email => fichierTableau(repertoire, email);
  const contexte = {
    repertoire, donnees, sauvegarder, sessions, chemin,
    tableaux: email => lireTableaux(chemin(email), donnees.titre),
    enregistrer: ecrireTableaux
  };

  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const envoyer = (code, contenu = {}) => {
      res.writeHead(code);
      res.end(JSON.stringify(contenu));
    };

    // Seule l’application locale peut envoyer des requêtes depuis un navigateur.
    if (!['http://localhost:4200', 'http://127.0.0.1:4200'].includes(req.headers.origin)
        || req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
      return envoyer(403);
    }
    const id = req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    const sauvegarde = req.url === '/api/tableau/enregistrer';
    if (sauvegarde && !sessions.lire(id)) return envoyer(401);
    const ajoutMedia = req.url === '/api/admin/media';
    if (ajoutMedia && sessions.lire(id)?.role !== 'admin') return envoyer(403);
    const limiteCorps = sauvegarde ? 32 * 1024 * 1024 : ajoutMedia ? 3 * 1024 * 1024
      : req.url === '/api/profil/enregistrer' ? 65536 : 4096;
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

      if (req.url === '/api/profil' || req.url === '/api/profil/enregistrer') {
        if (!session) return envoyer(401);
        if (session.role !== 'user') return envoyer(403);
        const compte = donnees.comptes.find(c => c.email === session.email);
        if (req.url === '/api/profil') {
          return envoyer(200, {
            email: session.email, nom: '', objectifs: [], notifications: true, discret: false,
            ...compte.profil
          });
        }
        const { nom, objectifs, notifications, discret } = corps;
        if (typeof nom !== 'string' || nom.length > 60 || typeof notifications !== 'boolean'
            || typeof discret !== 'boolean' || !Array.isArray(objectifs) || objectifs.length > 100
            || !objectifs.every(o => o && typeof o.texte === 'string' && o.texte.trim()
              && o.texte.length <= 160 && typeof o.fait === 'boolean')) return envoyer(400);
        const profil = { nom: nom.trim(), notifications, discret,
          objectifs: objectifs.map(o => ({ texte: o.texte.trim(), fait: o.fait })) };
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

        const { id, titre, photos, miniature, theme, annee, decor } = corps;
        if (decor !== undefined && (!emplacementValide(decor) || decor.url || decor.nom)) return envoyer(400);

        if (annee !== undefined && (typeof annee !== 'string' || !/^[1-9][0-9]{3}$/.test(annee))) return envoyer(400);
        if (theme !== undefined && theme !== 'libre' &&
            (!annee || !['mosaique', 'carnet', 'coeur'].includes(theme))) return envoyer(400);
        if (miniature !== undefined && (typeof miniature !== 'string' || miniature.length > 700000 ||
            !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(miniature))) return envoyer(400);
        if (typeof titre !== 'string' || !titre.trim() || titre.length > 60 ||
            !Array.isArray(photos) || !photos.every(emplacementValide)) return envoyer(400);
        if (id != null && !tableaux.some(t => t.id === id)) return envoyer(404);

        if (id == null && donnees.masques?.includes(theme)) return envoyer(403);
        const tableau = { id: id ?? aleatoire(), titre: titre.trim(), theme, annee, miniature, decor: decor && emplacements([decor])[0], photos: emplacements(photos) };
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
      if (!['/api/inscription', '/api/connexion', '/api/activation'].includes(req.url)) return envoyer(404);
      const { email, motDePasse } = corps;
      if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          || typeof motDePasse !== 'string' || motDePasse.length > 128) return envoyer(400);
      const adresse = email.toLowerCase();
      const inscription = req.url === '/api/inscription';
      const activation = req.url === '/api/activation';
      const invitation = join(repertoire, 'activation-admin.txt');
      const adresseAdmin = 'admin@visionboard.local';
      if ((inscription || activation) && [...motDePasse].length < 15) return envoyer(400);
      if (inscription && adresse === adresseAdmin) return envoyer(403);
      if (activation && (adresse !== adresseAdmin || !invitationValide(invitation, corps.code))) return envoyer(403);

      for (const [cle, limite] of tentatives) {
        if (limite.fin <= maintenant) tentatives.delete(cle);
      }
      const limite = tentatives.get(adresse) ?? { nombre: 0, fin: maintenant + 60000 };
      if (limite.nombre >= 8 || calculs >= 2) return envoyer(429);
      limite.nombre++;
      tentatives.set(adresse, limite);

      const compte = donnees.comptes.find(c => c.email === adresse);
      const sel = inscription || activation ? aleatoire() : compte?.sel ?? selFictif;
      let hash;
      calculs++;
      try { hash = await empreinte(motDePasse, sel); }
      finally { calculs--; }

      if (activation) {
        // Vérifier à nouveau après le calcul du mot de passe, avant toute écriture.
        if (donnees.comptes.some(c => c.email === adresse) || !invitationValide(invitation, corps.code)) {
          return envoyer(403);
        }
        const admin = { email: adresse, role: 'admin', sel, empreinte: hash.toString('hex') };
        sauvegarder({ ...donnees, comptes: [...donnees.comptes, admin] });
        unlinkSync(invitation);
        sessions.fermer(id);
        const idSession = sessions.ouvrir(admin);
        return envoyer(200, { idSession, role: 'admin', titre: donnees.titre });
      }

      if (inscription) {
        // Même réponse si l’adresse existe déjà. Aucun compte n’est écrasé.
        if (!donnees.comptes.some(c => c.email === adresse)) {
          const profil = { email: adresse, role: 'user', sel, empreinte: hash.toString('hex') };
          sauvegarder({ ...donnees, comptes: [...donnees.comptes, profil] });
        }
        return envoyer(200);
      }
      if (!compte || !timingSafeEqual(hash, Buffer.from(compte.empreinte, 'hex'))) return envoyer(401);
      const actuel = donnees.comptes.find(c => c.email === adresse);
      if (actuel.suspendu || (corps.studio === true && actuel.role !== 'admin')) return envoyer(403);
      tentatives.delete(adresse);
      sessions.fermer(id);
      const idSession = sessions.ouvrir(compte);
      return envoyer(200, { idSession, role: compte.role, titre: donnees.titre });
    } catch { envoyer(500); }
  });
}
