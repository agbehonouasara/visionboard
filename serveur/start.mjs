import { creerServeur } from './api.mjs';
import { spawn } from 'node:child_process';

const api = creerServeur();
api.listen(3210, '127.0.0.1', () => {
  const angular = spawn(process.execPath, [
    'node_modules/@angular/cli/bin/ng.js', 'serve', '--proxy-config', 'serveur/proxy.json'
  ], { stdio: 'inherit' });
  angular.on('exit', code => process.exit(code ?? 0));
});
