import { creerCode } from './code-admin.mjs';
import { join } from 'node:path';
import { mkdirSync, existsSync } from 'node:fs';
import { dossier } from './api.mjs';

mkdirSync(dossier, { recursive: true, mode: 0o700 });
const chemin = join(dossier, 'activation-admin.txt');
if (existsSync(chemin) && !process.argv.includes('--renouveler')) {
  throw new Error('Invitation déjà préparée. Utilise --renouveler pour remplacer le code.');
}
creerCode(chemin, process.argv.includes('--renouveler'));
console.log('Code privé valable 24 h dans ' + chemin);
