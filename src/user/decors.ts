import { textesCollage } from './collages';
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
  support?: string;
  style?: 'script' | 'serif' | 'simple' | 'machine' | 'roman' | 'signature' | 'decoupe' | 'argent';
}

export function dessins(theme: string, annee: string): Dessin[] {
  const liste: Dessin[] = [];
  function ajouter(cle: string, nom: string, x: number, y: number, largeur: number,
                   hauteur: number, couleur: string, options: Partial<Dessin> = {}) {
    liste.push({ cle, nom, x, y, largeur, hauteur, couleur, ...options });
  }
  if (theme !== 'libre') {
    ajouter('fond', 'Photos d’exemple', 0, 0, 0, 0, '#ffffff');
  }
  if (theme === 'dreamer') {
    ajouter('envies', 'Wish list', 535, 110, 117, 204, '#ffffff', {
      style: 'simple', police: 12, texte: 'MORE SLEEP\nMORE MUSIC\nMORE TEA\nMORE BOOKS\nMORE SUNSETS\nMORE CREATING\nMORE LONG WALKS\nMORE LAUGHTER\nMORE HUGS\nMORE DREAMING\nMORE ROAD TRIPS\nMORE FUN\nMORE LOVE'
    });
    ajouter('instant', 'Small moments', 79, 134, 128, 32, '#ffffff',
      { style: 'script', police: 10, texte: 'Everything will work out\nin the end.' });
    ajouter('kid', 'On your own', 136, 176, 176, 62, '#30231d',
      { style: 'serif', support: '#fff7e7', police: 23, rotation: 2, texte: 'You’re On\nYour Own, Kid' });
    ajouter('room', 'Your room', 415, 78, 91, 87, '#ffffff',
      { style: 'script', police: 15, rotation: -12, texte: 'Your room\nis your\nown world' });
    ajouter('style', 'Style', 381, 178, 138, 88, '#607f74',
      { style: 'script', police: 24, rotation: -4, texte: 'we never go\nout of\nSTYLE' });
    ajouter('japan', 'Japan', 74, 286, 128, 34, '#ffffff',
      { style: 'simple', police: 13, texte: 'One day I’ll be in\nJapan 🇯🇵' });
    ajouter('wave', 'You can and you will', 333, 361, 464, 128, '#211914', { texte: 'YOU CAN AND YOU WILL' });
    ajouter('delulu', 'Dreams', 474, 529, 135, 68, '#5364a1',
      { style: 'simple', support: '#f6f4ff', police: 20, texte: 'MAY ALL OF YOUR\nDELULU\nCOME TRULULU' });
    ajouter('home', 'Home', 161, 600, 164, 44, '#332217',
      { style: 'serif', support: '#dfbd91', police: 18, texte: 'you are your home.' });
    ajouter('kind', 'Kindness', 500, 741, 134, 76, '#30271c',
      { style: 'machine', support: '#deca9e', police: 11, rotation: -2, texte: 'Never be so kind\nYou forget to be clever.\nNever be so clever\nYou forget to be kind.' });
    ajouter('dream', 'Dream on', 76, 770, 142, 35, '#44382c',
      { style: 'machine', support: '#fff7e5', police: 29, rotation: 4, texte: 'dream on' });
    ajouter('little', 'Little dreamer', 118, 816, 215, 34, '#453a2c',
      { style: 'machine', support: '#fff7e5', police: 25, rotation: -1, texte: 'little dreamer' });
    ajouter('lecture', 'Lecture', 250, 820, 61, 19, '#261d1b',
      { style: 'simple', support: '#fffaf3', police: 7, texte: 'Me in a 3-hour\nlecture' });
    ajouter('series', 'Watching', 310, 820, 60, 19, '#261d1b',
      { style: 'simple', support: '#fffaf3', police: 7, texte: 'Me binge-watching\n40+ episodes' });
    ajouter('alone', 'Alone time', 168, 887, 108, 19, '#ffffff',
      { style: 'serif', police: 11, texte: 'alone but not lonely' });
    ajouter('drama', 'K-dramas', 169, 924, 142, 32, '#ffffff',
      { style: 'simple', support: '#423b37', police: 12, texte: 'When people say\nK-dramas are boring:' });
    ajouter('hope', 'Hope', 461, 917, 251, 72, '#3c2a22',
      { style: 'script', support: '#eee1cf', police: 22, rotation: -3, texte: 'To live for the hope\nof it all' });
  }
  if (theme === 'boite') {
    ajouter('encouragement', 'Mot du haut', 221, 178, 100, 54, '#595653',
      { texte: 'so proud of you!!! keep going!!! YAAAAYYYY' });
    ajouter('manuscrit', 'Mot manuscrit', 158, 522, 49, 134, '#292324',
      { texte: 'Take time to do what makes your soul happy.', rotation: -6 });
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
  return liste.concat(textesCollage(theme, annee));
}

export function creerMotif(d: Dessin, hauteur: number): Motif {
  return { cle: d.cle, nom: d.nom, couleur: d.couleur, texte: d.texte,
    x: d.x / 6, y: d.y * 100 / hauteur, angle: 0 };
}
