import { famillePolice } from './polices';
﻿import { Photo } from './miniature';
import type { Motif } from './decors';

export interface Etat {
  motifs: Motif[];
  nom: string;
  photos: Photo[];
  decor: Photo;
}

// Chaque calque graphique garde un fond transparent.
export function dessiner(type: 'texte' | 'sticker' | 'forme', valeur: string, couleur: string, police?: string) {
  const toile = document.createElement('canvas');
  toile.width = toile.height = 512;
  const dessin = toile.getContext('2d')!;
  dessin.fillStyle = couleur;
  dessin.textAlign = 'center';
  dessin.textBaseline = 'middle';

  if (type === 'texte') {
    dessin.font = 'bold 76px ' + (famillePolice(police) ?? 'Georgia, serif');
    const lignes: string[] = [];
    let ligne = '';
    for (const mot of valeur.split(/\s+/)) {
      if (ligne && dessin.measureText(ligne + ' ' + mot).width > 490 && lignes.length < 4) {
        lignes.push(ligne);
        ligne = '';
      }
      ligne = (ligne + ' ' + mot).trim();
    }
    lignes.push(ligne);
    lignes.forEach((texte, i) => dessin.fillText(texte, 256, 256 + (i - (lignes.length - 1) / 2) * 90, 490));
  } else {
    dessin.font = '400px "Segoe UI Emoji", sans-serif';
    dessin.fillText(valeur, 256, 255, 490);
  }
  return toile.toDataURL('image/png');
}
