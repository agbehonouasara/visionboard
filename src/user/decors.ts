import type { Photo } from './miniature';

// Seuls les réglages sont enregistrés. La géométrie SVG reste celle du modèle.
export interface Motif extends Photo {
  cle: string;
  couleur: string;
  texte?: string;
}

export interface Dessin {
  cle: string;
  nom: string;
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
  couleur: string;
  texte?: string;
  police?: number;
  rotation?: number;
  echelle?: number;
  niveau?: number;
  vignette?: string;
}

export function dessins(theme: string, annee: string): Dessin[] {
  const liste: Dessin[] = [];
  function ajouter(cle: string, nom: string, x: number, y: number, largeur: number,
                   hauteur: number, couleur: string, options: Partial<Dessin> = {}) {
    liste.push({ cle, nom, x, y, largeur, hauteur, couleur, ...options });
  }
  if (theme === 'chrome') {
    ajouter('ruban', 'Ruban ondulé', 300, 385, 600, 510, '#fffcf0',
      { texte: 'CHAQUE PETIT PAS ME RAPPROCHE DE MES RÊVES' });
    ajouter('lapin', 'Lapin', 176, 315, 105, 166, '#ffffff', { vignette: '98 510 320 510', rotation: -5 });
    ajouter('mantra', 'Petit mot', 134, 497, 175, 197, '#9d4549',
      { texte: 'Tout ce que j’imagine devient peu à peu ma réalité.', rotation: -3 });
    ajouter('billet', 'Ticket chance', 265, 777, 226, 126, '#343429',
      { texte: 'De belles choses arrivent', rotation: 2 });
    ajouter('memo', 'Mémo rose', 262, 893, 178, 98, '#653557',
      { texte: 'Un jour, je me dirai : je l’ai fait !', rotation: 4 });
    ajouter('ballons', 'Année argentée', 413, 802, 158, 288, '#c0c0c0');
    ajouter('pendentif', 'Pendentif', 75, 844, 134, 164, '#ffffff', { vignette: '1080 514 400 484', rotation: -16 });
    ajouter('rappel', 'Affirmation', 406, 1167, 231, 138, '#9d4549',
      { texte: 'Je choisis de rester moi-même.', rotation: -2 });
  }
  if (theme === 'boite') {
    ajouter('haut', 'Titre du haut', 300, 79, 418, 99, '#ffffff', { texte: 'DANS MA' });
    ajouter('bas', 'Titre du bas', 300, 662, 354, 96, '#ffffff', { texte: 'BOÎTE' });
    ajouter('date', 'Année', 300, 375, 150, 36, '#684739');
    ajouter('lettre', 'Lettre', 150, 518, 119, 166, '#29221e',
      { texte: 'Du temps pour mes rêves.', rotation: -8, niveau: -2 });
    ajouter('timbre', 'Timbre', 415, 221, 80, 95, '#ce653c', { rotation: 5 });
    ajouter('lys', 'Lys rose', 114, 342, 137, 137, '#ffffff', { vignette: '8 0 498 492', rotation: 8 });
    ajouter('appareil', 'Appareil photo', 125, 202, 85, 62, '#ffffff', { vignette: '530 72 486 346', rotation: -16 });
    ajouter('trefle', 'Trèfle', 466, 173, 86, 90, '#ffffff', { vignette: '1062 30 447 460', rotation: 18 });
    ajouter('cassette', 'Cassette', 336, 569, 132, 85, '#ffffff', { vignette: '512 610 513 326', rotation: -7 });
    ajouter('pendentif', 'Pendentif', 422, 303, 89, 113, '#ffffff', { vignette: '1080 514 400 484', rotation: 12 });
    [[64,104], [531,90], [108,681], [510,649], [273,414]].forEach(([x,y], i) =>
      ajouter('etoile' + i, 'Étoile ' + (i+1), x, y, 61, 61, '#ffd451', { rotation: i % 2 ? 15 : -12, echelle: 0.72 }));
  }
  if (theme === 'mosaique') {
    ajouter('millesime', 'Année', 300, 428, 245, 100, '#ffffff', { texte: annee });
    ajouter('etiquette', 'Étiquette', 134, 679, 172, 48, '#f3e5e2', { texte: 'DISCIPLINE' });
  }
  if (theme === 'carnet') {
    [[380,81], [168,319], [407,575], [145,861]].forEach(([x,y], i) =>
      ajouter('etoile' + i, 'Étoile ' + (i+1), x, y-22, 64, 64, '#f6db75'));
    ajouter('medaillon', 'Médaillon', 288, 425, 226, 292, '#f6db75');
    ajouter('titre', 'Titre du carnet', 288, 425, 202, 168, '#435642',
      { texte: annee + '\nVISION\nBOARD', rotation: -5 });
    ajouter('devise', 'Devise', 292, 644, 154, 34, '#ffe489',
      { texte: 'Oser rêver', police: 26, rotation: -8 });
  }
  if (theme === 'coeur') {
    ajouter('grand-coeur', 'Grand cœur', 300, 416, 240, 228, '#790e25');
    ajouter('annee', 'Année', 300, 400, 148, 64, '#ffffff', { texte: annee, police: 60 });
    ajouter('legende', 'Légende', 300, 445, 114, 28, '#ffffff', { texte: 'mon année', police: 22 });
    [[148,177], [456,316], [164,575], [420,753]].forEach(([x,y], i) =>
      ajouter('coeur' + i, 'Cœur ' + (i+1), x, y-22, 56, 58, '#9d1836'));
  }
  if (theme === 'souvenir') {
    ajouter('papier', 'Papier rose', 298, 200, 524, 316, '#d88e98', { niveau: -3 });
    ajouter('feuille', 'Feuille lignée', 266, 205, 207, 230, '#c6d6e1', { rotation: -9, niveau: -2 });
    ajouter('ticket', 'Ticket', 459, 238, 140, 50, '#888026', { rotation: -8, niveau: -2 });
    ajouter('entete', 'Titre du carnet', 300, 22, 230, 32, '#49352c', { texte: 'Carnet souvenir', police: 26 });
    ajouter('marque', 'En-tête gauche', 92, 21, 110, 16, '#473a33', { texte: 'VISION BOARD', police: 8 });
    ajouter('numero', 'En-tête droit', 511, 21, 100, 16, '#473a33', { texte: 'N° ' + annee, police: 8 });
    ajouter('pied', 'Pied de page', 300, 380, 240, 18, '#473a33', { texte: 'SOUVENIRS  ·  RÊVES  ·  PROJETS', police: 8 });
    ajouter('fiche', 'Fiche souvenir', 300, 200, 208, 265, '#f3e9db', { rotation: -3 });
    ajouter('tampon', 'Tampon', 361, 298, 66, 32, '#626db0', { texte: 'RÊVER', rotation: -16 });
    ajouter('trombone', 'Trombone', 435, 64, 19, 46, '#837968', { rotation: 14, niveau: 0.6 });
    [[47,85,-17,1], [30,65,0,.5], [532,153,12,1.35], [557,134,0,.7]].forEach(([x,y,rotation,echelle], i) =>
      ajouter('argent' + i, 'Étoile argentée ' + (i+1), x, y, 32, 32, '#bdbbb4', { rotation, echelle, niveau: 0.7 }));
    ajouter('fleur', 'Marguerite', 73, 241, 54, 54, '#fffae5', { niveau: 0.7 });
  }
  return liste;
}

export function creerMotif(d: Dessin, hauteur: number): Motif {
  return { cle: d.cle, nom: d.nom, couleur: d.couleur, texte: d.texte,
    x: d.x / 6, y: d.y * 100 / hauteur, angle: 0 };
}
