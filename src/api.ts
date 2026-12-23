export interface Session {
  role: 'user' | 'admin';
  titre: string;
}

// Seule la compilation Pages ajoute cette balise. Express reste local par défaut.
const pages = document.querySelector<HTMLMetaElement>('meta[name="visionboard-pages"]');
export const demo = pages !== null && !pages.content;
const origine = pages?.content ?? '';

// Seule la clé est conservée pendant la vie de cet onglet.
export const nomSession = demo ? 'visionboard.demo.session' : 'visionboard.session';
export function cleSession() {
  return sessionStorage.getItem(nomSession);
}

export async function api(action: string, donnees: object = {}) {
  if (demo) return (await import('./demo')).apiDemo(action, donnees, nomSession);
  const idSession = cleSession();
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (idSession) headers.set('Authorization', 'Bearer ' + idSession);

  const reponse = await fetch(origine + '/api/' + action, {
    method: 'POST',
    credentials: 'omit',
    headers,
    body: JSON.stringify(donnees)
  });

  if (!reponse.ok) throw reponse.status;
  const resultat = await reponse.json();
  if (action === 'connexion' || action === 'activation') sessionStorage.setItem(nomSession, resultat.idSession);
  if (action === 'deconnexion') sessionStorage.removeItem(nomSession);
  return resultat;
}
