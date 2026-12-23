import express from 'express';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { creerServeur } from './api.mjs';

// Comptes de test isolés des données réelles et du dossier servi par Express.
export function creerServeurLocal(dossier) {
  const app = express();
  const codes = new Map();
  const serveur = creerServeur(dossier, {
    app,
    initialiserComptes: true,
    codesLocaux: true,
    envoyerMail(email, code) {
      const maintenant = Date.now();
      for (const [adresse, entree] of codes) {
        if (entree.expiration <= maintenant) codes.delete(adresse);
      }
      codes.set(email, { code: code || 'Compte déjà créé', expiration: maintenant + 20 * 60_000 });
      const boite = Object.fromEntries(Array.from(codes, ([adresse, entree]) => [adresse, entree.code]));
      writeFileSync(join(dossier, 'codes.json'), JSON.stringify(boite, null, 2), { mode: 0o600 });
    }
  });
  app.use(express.static('dist/visionboard/browser'));
  return serveur;
}

if (import.meta.main) {
  creerServeurLocal(resolve('.visionboard-local')).listen(4200, '127.0.0.1', () => {
    console.log('http://127.0.0.1:4200 — codes de test dans .visionboard-local/codes.json');
  });
}
