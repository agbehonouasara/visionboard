import express from 'express';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { creerServeur } from './api.mjs';

// Comptes de test isolés des données réelles et du dossier servi par Express.
const dossier = resolve('.visionboard-local');
mkdirSync(dossier, { recursive: true, mode: 0o700 });
const app = express();
const serveur = creerServeur(dossier, {
  app,
  envoyerMail(email, code) {
    writeFileSync(join(dossier, 'code.txt'), code || 'Compte déjà créé', { mode: 0o600 });
  }
});
app.use(express.static('dist/visionboard/browser'));
serveur.listen(4200, '127.0.0.1', () => {
  console.log('http://127.0.0.1:4200 — codes de test dans .visionboard-local/code.txt');
});
