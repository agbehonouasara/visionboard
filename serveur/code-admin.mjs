import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, statSync, writeFileSync, watchFile, unwatchFile } from 'node:fs';

export const dureeCode = 24 * 60 * 60 * 1000;
const format = /^[A-Za-z0-9_-]{5,7}$/;

export function creerCode(fichier, remplacer = false) {
  // Sept caractères ASCII occupent exactement sept octets.
  const code = randomBytes(6).toString('base64url').slice(0, 7);
  writeFileSync(fichier, code, { mode: 0o600, flag: remplacer ? 'w' : 'wx' });
}

export function invitationValide(fichier, code) {
  if (typeof code !== 'string' || !format.test(code)) return false;
  const info = statSync(fichier, { throwIfNoEntry: false });
  if (!info || Date.now() >= info.mtimeMs + dureeCode) return false;
  const attendu = readFileSync(fichier);
  return attendu.length === code.length && timingSafeEqual(attendu, Buffer.from(code));
}

// Surveiller aussi les invitations créées depuis le terminal après le démarrage.
export function suivreInvitation(fichier) {
  let minuterie;
  function verifier() {
    clearTimeout(minuterie);
    try {
      const info = statSync(fichier, { throwIfNoEntry: false });
      if (!info) return;
      let reste = info.mtimeMs + dureeCode - Date.now();
      if (reste <= 0 || !format.test(readFileSync(fichier, 'utf8'))) {
        creerCode(fichier, true);
        reste = dureeCode;
      }
      minuterie = setTimeout(verifier, Math.ceil(reste)).unref();
    } catch {
      console.error('Impossible de renouveler le code admin. Vérifie les droits du fichier.');
      minuterie = setTimeout(verifier, 60000).unref();
    }
  }
  watchFile(fichier, { persistent: false }, verifier);
  verifier();
  return () => {
    clearTimeout(minuterie);
    unwatchFile(fichier, verifier);
  };
}
