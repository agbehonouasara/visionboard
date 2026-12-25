// Simulation scolaire uniquement. Le navigateur et ses données sont sous le contrôle du visiteur.
import type { Photo } from './user/miniature';
import type { Motif } from './user/decors';

interface Profil {
  email: string; nom: string; notifications: boolean; discret: boolean;
  objectifs: { texte: string; fait: boolean; id?: string; annee?: string; faitLe?: string }[];
}
interface Compte {
  profil: Profil; sel: Uint8Array<ArrayBuffer>; empreinte: string; suspendu: boolean; revision: number;
}
interface Projet {
  motifs?: Motif[];
  id: string; titre: string; theme: string; photos: Photo[]; decor: Photo; miniature?: string; annee?: string;
}
interface Version { id: string; date: number; projet: Projet }
interface Fil {
  id: string; email: string; resolu: boolean; sujet: string;
  messages: { auteur: string; texte: string; date: number }[];
}
interface Bibliotheque { masques: string[]; medias: { id: string; nom: string; url: string }[] }

let ouverture: Promise<IDBDatabase> | undefined;
function ouvrir() {
  return ouverture ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('visionboard.demo', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('donnees');
    req.onerror = () => { ouverture = undefined; reject(req.error); };
    req.onsuccess = () => {
      req.result.onversionchange = () => { req.result.close(); ouverture = undefined; };
      resolve(req.result);
    };
  });
}

function lire<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Les clés composées séparent les comptes, les projets et leurs historiques.
class Donnees {
  constructor(private store: IDBObjectStore) {}
  get<T>(...cle: string[]) { return lire<T | undefined>(this.store.get(cle)); }
  liste<T>(...prefixe: string[]) {
    return lire<T[]>(this.store.getAll(IDBKeyRange.bound(prefixe, [...prefixe, []])));
  }
  put(valeur: unknown, ...cle: string[]) { this.store.put(valeur, cle); }
}

async function transaction<T>(operation: (db: Donnees) => Promise<T>) {
  const base = await ouvrir();
  const tx = base.transaction('donnees', 'readwrite');
  const fin = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
  try {
    const resultat = await operation(new Donnees(tx.objectStore('donnees')));
    await fin;
    return resultat;
  } catch (erreur) {
    try { tx.abort(); } catch { /* transaction déjà terminée */ }
    await fin.catch(() => {});
    throw erreur;
  }
}

async function derive(mot: string, sel: Uint8Array<ArrayBuffer>) {
  const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(mot), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: 600000 }, cle, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

function resume({ id, titre, theme, annee, miniature, photos }: Projet) {
  return { id, titre, theme, annee, miniature, nombre: photos.filter(p => p.url && !p.type).length };
}
type Resume = ReturnType<typeof resume>;

async function enregistrer(db: Donnees, email: string, projet: Projet) {
  const id = projet.id || crypto.randomUUID();
  if (projet.id && !await db.get('resume', email, id)) throw 404;
  const courant = { ...projet, id, titre: projet.titre.trim() };
  const versions = await db.get<Version[]>('versions', email, id) ?? [];
  const date = Date.now();
  db.put([{ id: crypto.randomUUID(), date, projet: courant }, ...versions.slice(0, 4)], 'versions', email, id);
  const fiche = { ...resume(courant), date };
  db.put(fiche, 'resume', email, id);
  return fiche;
}

// Même contrat que les formulaires et les routes Express.
export async function apiDemo(action: string, data: Record<string, any>, session: string): Promise<any> {
  if (action === 'deconnexion') { sessionStorage.removeItem(session); return; }
  if (action === 'inscription' || action === 'connexion') {
    const email = data.email.trim().toLowerCase();
    if (!email || !email.includes('@')) throw 400;
    const compte = await transaction(db => db.get<Compte>('compte', email));
    if (action === 'inscription') {
      if (compte) throw 409;
      if (!data.nom || data.motDePasse.length < 5 || data.motDePasse.length > 128) throw 400;
      const sel = crypto.getRandomValues(new Uint8Array(16));
      const empreinte = await derive(data.motDePasse, sel);
      return transaction(async db => {
        if (await db.get('compte', email)) throw 409;
        const profil = { email, nom: data.nom, notifications: true, discret: false, objectifs: [] };
        db.put({ profil, sel, empreinte, suspendu: false, revision: 0 } satisfies Compte, 'compte', email);
      });
    }
    if (!compte || await derive(data.motDePasse, compte.sel) !== compte.empreinte) throw 401;
    if (compte.suspendu) throw 403;
    sessionStorage.setItem(session, JSON.stringify({ email, revision: compte.revision }));
  }
  if (action === 'activation') {
    if (data.code !== 'DEMO27') throw 403;
    sessionStorage.setItem(session, JSON.stringify({ admin: true }));
  }
  const identite = JSON.parse(sessionStorage.getItem(session) ?? 'null');
  if (!identite) throw 401;
  return transaction(async db => {
    const admin = identite.admin === true;
    const email = identite.email;
    const compte = admin ? undefined : await db.get<Compte>('compte', email);
    if (!admin && (!compte || compte.suspendu || compte.revision !== identite.revision)) throw 401;
    if (['session', 'connexion', 'activation'].includes(action)) {
      return { role: admin ? 'admin' : 'user', titre: await db.get('titre') ?? 'Mon vision board' };
    }
    if (action === 'bibliotheque' || action === 'admin/media' || action === 'admin/modele') {
      const b = await db.get<Bibliotheque>('bibliotheque') ?? { masques: [], medias: [] } as Bibliotheque;
      if (action === 'bibliotheque') return b;
      if (!admin) throw 403;
      if (action === 'admin/modele') {
        b.masques = b.masques.filter(m => m !== data.theme);
        if (data.masquer) b.masques.push(data.theme);
      } else if (data.id) b.medias = b.medias.filter(m => m.id !== data.id);
      else b.medias.unshift({ id: crypto.randomUUID(), nom: data.nom, url: data.url });
      return db.put(b, 'bibliotheque');
    }
    if (action.startsWith('messages')) {
      if (action === 'messages') {
        const fils = await db.liste<Fil>('fil');
        return fils.filter(f => admin || f.email === email).sort((a,b) => b.messages.at(-1)!.date - a.messages.at(-1)!.date);
      }
      const fil: Fil | undefined = data.id ? await db.get<Fil>('fil', data.id)
        : { id: crypto.randomUUID(), email, sujet: data.sujet, resolu: false, messages: [] };
      if (!fil || (!admin && fil.email !== email) || (admin && !data.id)) throw 404;
      if (action === 'messages/statut' && admin) fil.resolu = data.resolu;
      else if (action === 'messages/envoyer') {
        fil.messages.push({ auteur: admin ? 'admin' : 'user', texte: data.texte, date: Date.now() });
        fil.resolu = false;
      } else throw 403;
      return db.put(fil, 'fil', fil.id);
    }
    if (compte) {
      switch (action) {
        case 'profil/objectifs':
          for (const objectif of data.objectifs) {
            if (!compte.profil.objectifs.some(o => o.id === objectif.id)) compte.profil.objectifs.push(objectif);
          }
          if (compte.profil.objectifs.length > 100) throw 409;
          db.put(compte, 'compte', email);
          return compte.profil;
        case 'profil/enregistrer':
          compte.profil = { ...compte.profil, ...data, email };
          db.put(compte, 'compte', email);
          return compte.profil;
        case 'profil': return compte.profil;
        case 'tableau': {
          const tableaux = await db.liste<Resume & { date: number }>('resume', email);
          return { tableaux: tableaux.sort((a,b) => b.date - a.date) };
        }
        case 'tableau/ouvrir': {
          const versions = await db.get<Version[]>('versions', email, data.id);
          if (!versions?.length) throw 404;
          return versions[0].projet;
        }
        case 'tableau/enregistrer': return enregistrer(db, email, data as Projet);
        default: throw 403;
      }
    }
    if (!admin) throw 403;
    if (action === 'titre') { db.put(data.titre, 'titre'); return { titre: data.titre }; }
    if (action === 'admin/vue') {
      const utilisateurs = [];
      for (const c of await db.liste<Compte>('compte')) {
        const { email, nom } = c.profil;
        utilisateurs.push({ email, nom, suspendu: c.suspendu, tableaux: await db.liste('resume', email) });
      }
      const ouverts = (await db.liste<Fil>('fil')).filter(f => !f.resolu);
      return { utilisateurs, demandes: ouverts.length, signalements: ouverts.filter(f => f.sujet === 'Signalement').length };
    }
    const cible = await db.get<Compte>('compte', data.email);
    if (!cible) throw 404;
    if (action === 'admin/utilisateur') {
      cible.profil.nom = data.nom;
      cible.suspendu = data.suspendu;
      if (cible.suspendu) cible.revision++;
      return db.put(cible, 'compte', data.email);
    }
    const versions = (await db.liste<Version[]>('versions', data.email)).flat();
    if (action === 'admin/versions') return versions.map(v => ({
      ...resume(v.projet), id: v.id, date: v.date
    })).sort((a,b) => b.date - a.date);
    const source = versions.find(v => v.id === data.id);
    if (action !== 'admin/restaurer' || !source) throw 404;
    return enregistrer(db, data.email, { ...source.projet, id: '', titre: source.projet.titre + ' (copie)' });
  });
}
