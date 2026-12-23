import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, accessSync } from 'node:fs';

const chemin = process.env.PAGES_PATH ?? '/visionboard';
const base = chemin.replace(/\/$/, '') + '/';
const api = process.env.VISIONBOARD_API?.trim() || '';
if (api && (!api.startsWith('https://') || new URL(api).origin !== api)) {
  throw new Error('VISIONBOARD_API doit être une origine HTTPS sans barre finale.');
}

execFileSync(process.execPath, [
  'node_modules/@angular/cli/bin/ng.js', 'build', '--base-href', base, '--output-path', 'dist/pages'
], { stdio: 'inherit' });

const dossier = 'dist/pages/browser/';
const index = readFileSync(dossier + 'index.html', 'utf8');
if (!index.includes(`<base href="${base}">`)) throw new Error('Chemin Angular incorrect.');
accessSync(dossier + 'main.js');
accessSync(dossier + 'autocollants/48.jpg');
const config = `<meta name="visionboard-pages" content="${api}">`;
writeFileSync(dossier + 'index.html', index.replace('</head>', config + '</head>'));
console.log('GitHub Pages', base, api || 'démo IndexedDB');
