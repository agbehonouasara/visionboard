import { creerServeur } from './api.mjs';
import { spawn } from 'node:child_process';

const api = creerServeur();
api.on('error', erreur => {
  if (erreur.code === 'EADDRINUSE') {
    console.error('Le port 3210 est déjà occupé. Vérifie si Vision Board est ouvert sur http://localhost:4200.');
    console.error('Pour relancer Vision Board, arrête d’abord son ancien terminal avec Ctrl+C puis lance npm start.');
  } else {
    console.error('Démarrage de l’API impossible.', erreur);
  }
  process.exitCode = 1;
});

api.listen(3210, '127.0.0.1', () => {
  console.log('API prête sur le port 3210. Chargement de http://localhost:4200…');
  const angular = spawn(process.execPath, [
    'node_modules/@angular/cli/bin/ng.js', 'serve', '--proxy-config', 'serveur/proxy.json'
  ], { stdio: 'inherit' });
  angular.on('error', erreur => {
    console.error('Démarrage d’Angular impossible.', erreur);
    api.close();
    process.exitCode = 1;
  });
  angular.on('exit', (code, signal) => {
    console.log('Angular arrêté (%s). Fermeture de l’API.', signal ?? code);
    api.close();
    api.closeAllConnections();
    process.exitCode = code ?? 0;
  });
});
