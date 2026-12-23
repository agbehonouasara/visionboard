import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { posix } from 'node:path';

// Liste explicite des fichiers publics et des modules nécessaires au serveur.
const fichiers = [
  'dist/visionboard/browser',
  ...['api', 'code-admin', 'inscription', 'invitation', 'production', 'sessions', 'studio']
    .map(nom => 'serveur/' + nom + '.mjs')
];
const modules = new Set();
function ajouter(nom, parent = '.') {
  let chemin = posix.join(parent, 'node_modules', nom);
  while (!existsSync(chemin + '/package.json')) {
    if (parent === '.') throw new Error('Dépendance manquante ' + nom);
    parent = posix.dirname(parent);
    chemin = posix.join(parent, 'node_modules', nom);
  }
  if (modules.has(chemin)) return;
  modules.add(chemin);
  const paquet = JSON.parse(readFileSync(chemin + '/package.json', 'utf8'));
  for (const dep of Object.keys(paquet.dependencies ?? {})) ajouter(dep, chemin);
}
ajouter('express');
ajouter('nodemailer');
const racines = [...modules].filter(chemin => !chemin.includes('/node_modules/'));
execFileSync('tar', ['-czf', 'dist/visionboard.tar.gz', ...fichiers, ...racines]);
console.log('Archive prête dans dist/visionboard.tar.gz');
