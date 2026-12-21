import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dossier, stockage } from './api.mjs';

const email = 'admin@visionboard.local';
const { donnees } = stockage(dossier);
if (donnees.comptes.some(c => c.email === email)) {
  throw new Error('Ce compte existe déjà. Aucun accès modifié.');
}

mkdirSync(dossier, { recursive: true, mode: 0o700 });
const chemin = join(dossier, 'activation-admin.txt');
if (existsSync(chemin) && !process.argv.includes('--renouveler')) {
  throw new Error('Invitation déjà préparée. Utilise --renouveler pour remplacer le code.');
}
const code = randomBytes(24).toString('hex');
writeFileSync(chemin, code, { mode: 0o600, flag: process.argv.includes('--renouveler') ? 'w' : 'wx' });
console.log('Code privé valable 24 h dans ' + chemin);
