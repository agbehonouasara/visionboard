import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function lire(fichier) {
  return existsSync(fichier) ? JSON.parse(readFileSync(fichier, 'utf8')) : [];
}

function ecrire(fichier, contenu) {
  const temporaire = fichier + '.' + randomUUID();
  writeFileSync(temporaire, JSON.stringify(contenu), { mode: 0o600, flag: 'wx' });
  renameSync(temporaire, fichier);
}

// Les versions sont séparées du fichier courant de chaque utilisateur.
export function archiver(fichier, tableau, precedent) {
  const chemin = fichier + '.versions.json';
  const historique = lire(chemin);
  const versions = historique.filter(v => v.tableau.id === tableau.id);
  const autres = historique.filter(v => v.tableau.id !== tableau.id);
  const version = t => ({ id: randomUUID(), date: Date.now(), tableau: t });
  if (precedent && !versions.length) versions.push(version(precedent));
  ecrire(chemin, [version(tableau), ...versions.slice(0, 4), ...autres]);
}

export const themes = ['mosaique', 'carnet', 'coeur', 'souvenir', 'chrome', 'boite', 'dreamer', 'victory', 'pink', 'myyear', 'balance', 'pop', 'manifest', 'hopes', 'golden', 'nocturne', 'lucky', 'cacao', 'blush'];
const sujets = ['Question', 'Problème technique', 'Tableau perdu', 'Signalement'];

export function studio(contexte, route, session, corps, envoyer) {
  if (!session) return envoyer(401);
  const { repertoire, donnees, sauvegarder, sessions, chemin, tableaux, enregistrer } = contexte;
  const admin = session.role === 'admin';
  const messages = join(repertoire, 'messages.json');
  const medias = join(repertoire, 'medias.json');

  if (route.startsWith('/api/messages')) {
    const fils = lire(messages);
    if (route === '/api/messages') {
      return envoyer(200, fils.filter(f => admin || f.email === session.email));
    }
    const fil = fils.find(f => f.id === corps.id);
    if (route === '/api/messages/statut') {
      if (!admin) return envoyer(403);
      if (!fil || typeof corps.resolu !== 'boolean') return envoyer(400);
      fil.resolu = corps.resolu;
      ecrire(messages, fils);
      return envoyer(200);
    }
    if (route !== '/api/messages/envoyer') return envoyer(404);
    if (typeof corps.texte !== 'string' || !corps.texte.trim() || corps.texte.length > 1500) return envoyer(400);
    let demande = fil;
    if (corps.id !== undefined) {
      if (!fil || (!admin && fil.email !== session.email)) return envoyer(404);
    } else {
      if (admin || !sujets.includes(corps.sujet)) return envoyer(400);
      demande = { id: randomUUID(), email: session.email, sujet: corps.sujet, messages: [] };
    }
    demande.messages.push({ auteur: session.role, texte: corps.texte.trim(), date: Date.now() });
    demande.resolu = false;
    ecrire(messages, [demande, ...fils.filter(f => f.id !== demande.id)]);
    return envoyer(200, { id: demande.id });
  }

  if (route === '/api/bibliotheque') {
    return envoyer(200, { masques: donnees.masques ?? [], medias: lire(medias) });
  }
  if (!admin) return envoyer(403);

  if (route === '/api/admin/vue') {
    const utilisateurs = donnees.comptes.filter(c => c.role === 'user').map(c => {
      let liste = [];
      let erreur = false;
      try { liste = tableaux(c.email); } catch { erreur = true; }
      return {
        email: c.email, nom: c.nom ?? '', suspendu: !!c.suspendu, erreur,
        tableaux: liste.map(t => ({ titre: t.titre, nombre: t.photos.filter(p => p.url && !p.type).length }))
      };
    });
    const ouverts = lire(messages).filter(f => !f.resolu);
    return envoyer(200, { utilisateurs, demandes: ouverts.length,
      signalements: ouverts.filter(f => f.sujet === 'Signalement').length });
  }

  if (route === '/api/admin/modele') {
    if (!themes.includes(corps.theme) || typeof corps.masquer !== 'boolean') return envoyer(400);
    const masques = new Set(donnees.masques);
    if (corps.masquer) masques.add(corps.theme);
    else masques.delete(corps.theme);
    sauvegarder({ ...donnees, masques: [...masques] });
    return envoyer(200);
  }
  if (route === '/api/admin/media') {
    const liste = lire(medias);
    if (typeof corps.id === 'string') {
      ecrire(medias, liste.filter(m => m.id !== corps.id));
    } else {
      if (typeof corps.nom !== 'string' || !corps.nom.trim() || corps.nom.length > 255 ||
          typeof corps.url !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(corps.url)) return envoyer(400);
      ecrire(medias, [{ id: randomUUID(), nom: corps.nom, url: corps.url }, ...liste]);
    }
    return envoyer(200);
  }

  const compte = donnees.comptes.find(c => c.role === 'user' && c.email === corps.email);
  if (!compte) return envoyer(404);
  if (route === '/api/admin/utilisateur') {
    if (typeof corps.nom !== 'string' || corps.nom.length > 60 || typeof corps.suspendu !== 'boolean') return envoyer(400);
    const comptes = donnees.comptes.map(c => c === compte
      ? { ...c, nom: corps.nom.trim(), suspendu: corps.suspendu } : c);
    sauvegarder({ ...donnees, comptes });
    if (corps.suspendu) sessions.revoquer(compte.email);
    return envoyer(200);
  }

  const fichier = chemin(compte.email);
  const versions = lire(fichier + '.versions.json');
  if (route === '/api/admin/versions') {
    return envoyer(200, versions.map(v => ({
      id: v.id, date: v.date, titre: v.tableau.titre, nombre: v.tableau.photos.filter(p => p.url && !p.type).length
    })));
  }
  if (route === '/api/admin/restaurer') {
    const source = versions.find(v => v.id === corps.id);
    if (!source) return envoyer(404);
    const liste = tableaux(compte.email);
    const copie = { ...source.tableau, id: randomUUID(), titre: source.tableau.titre.slice(0, 48) + ' · restauré' };
    enregistrer(fichier, [copie, ...liste]);
    return envoyer(200, { titre: copie.titre });
  }
  return envoyer(404);
}
