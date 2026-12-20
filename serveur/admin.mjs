import { dossier, stockage } from './api.mjs';

const { donnees, sauvegarder } = stockage(dossier);
const compte = donnees.comptes.find(c => c.email === process.argv[2]?.trim().toLowerCase());
if (!compte) {
  console.error('Inscris ce compte avant de lui attribuer le rôle admin.');
  process.exit(1);
}
compte.role = 'admin';
sauvegarder(donnees);
console.log('Rôle administrateur attribué.');
