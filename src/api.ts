export interface Session {
  role: 'user' | 'admin';
  titre: string;
}

// Seule la clé est conservée pendant la vie de cet onglet.
export function cleSession() {
  return sessionStorage.getItem('visionboard.session');
}

export async function api(action: string, donnees: object = {}) {
  const idSession = cleSession();
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (idSession) headers.set('Authorization', 'Bearer ' + idSession);

  const reponse = await fetch('/api/' + action, {
    method: 'POST',
    credentials: 'omit',
    headers,
    body: JSON.stringify(donnees)
  });

  if (!reponse.ok) throw reponse.status;
  const resultat = await reponse.json();
  if (action === 'connexion' || action === 'activation') sessionStorage.setItem('visionboard.session', resultat.idSession);
  if (action === 'deconnexion') sessionStorage.removeItem('visionboard.session');
  return resultat;
}
