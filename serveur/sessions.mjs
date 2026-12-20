import { randomBytes } from 'node:crypto';

// Chaque serveur garde ses propres sessions en mémoire.
export function creerGestionSessions() {
  const sessions = new Map();
  const delaiInactivite = 60 * 60 * 1000;

  function ouvrir(compte) {
    const id = randomBytes(32).toString('hex');
    sessions.set(id, {
      email: compte.email,
      role: compte.role,
      fin: Date.now() + delaiInactivite
    });
    return id;
  }

  function lire(id) {
    const maintenant = Date.now();
    for (const [cle, session] of sessions) {
      if (session.fin <= maintenant) sessions.delete(cle);
    }
    const session = sessions.get(id);
    if (session) session.fin = maintenant + delaiInactivite;
    return session;
  }

  function fermer(id) {
    sessions.delete(id);
  }

  function revoquer(email) {
    for (const [id, session] of sessions) {
      if (session.email === email) fermer(id);
    }
  }

  return { ouvrir, lire, fermer, revoquer };
}
