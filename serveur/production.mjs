import express from 'express';
import { accessSync, constants, mkdirSync, realpathSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { creerServeur } from './api.mjs';

const interfaceAngular = fileURLToPath(new URL('../dist/visionboard/browser/', import.meta.url));

export function creerProduction(env, publicDir = interfaceAngular, envoyerMail) {
  const origine = env.VISIONBOARD_ORIGIN;
  if (!origine || !origine.startsWith('https://') || new URL(origine).origin !== origine) {
    throw new Error('VISIONBOARD_ORIGIN doit être une adresse HTTPS sans chemin ni barre finale.');
  }
  const donnees = env.VISIONBOARD_DATA;
  if (!donnees || !isAbsolute(donnees)) {
    throw new Error('Indique le chemin absolu du volume persistant dans VISIONBOARD_DATA.');
  }
  accessSync(join(publicDir, 'index.html'), constants.R_OK);
  mkdirSync(donnees, { recursive: true, mode: 0o700 });
  const chemin = relative(realpathSync(publicDir), realpathSync(donnees));
  if (!isAbsolute(chemin) && chemin !== '..' && !chemin.startsWith('..' + sep)) {
    throw new Error('Le stockage privé doit être hors du dossier public Angular.');
  }
  accessSync(donnees, constants.R_OK | constants.W_OK);

  const app = express();
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'no-referrer');
    res.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; connect-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
    next();
  });
  app.get('/healthz', (req, res) => res.json({ ok: true }));
  const serveur = creerServeur(donnees, { app, origine, envoyerMail, calculsMax: 1 });
  // Seul le résultat de la compilation Angular est accessible aux visiteurs.
  app.use(express.static(publicDir, { dotfiles: 'deny', redirect: false }));
  app.use((req, res) => res.sendStatus(404));
  return serveur;
}

if (import.meta.main) {
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT invalide.');
  const serveur = creerProduction(process.env);
  serveur.listen(port, process.env.IP || '0.0.0.0', () => console.log('Vision Board écoute sur le port ' + port));
  process.once('SIGTERM', () => serveur.close());
}
