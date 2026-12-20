import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Photo } from './miniature';

export const themes = [
  { id: 'libre', nom: 'Canevas libre', fond: '#F8F0E3', couleurs: ['#F2D8DD', '#DCA3B1', '#A77C78'] },
  { id: 'mosaique', nom: 'Mosaïque', fond: '#eee1d0', couleurs: ['#a78d72','#d2bda5','#746357','#e6d9cd','#969f90'] },
  { id: 'carnet', nom: 'Carnet étoilé', fond: '#435642', couleurs: ['#849477','#b39b78','#667662','#d7c594','#8d735e'] },
  { id: 'coeur', nom: 'Cœur de rêve', fond: '#f6e8df', couleurs: ['#93b7b7','#d59a98','#e2c6af','#835356','#708778'] }
];

export type Theme = typeof themes[number];

// Chaque ligne indique la hauteur, puis les largeurs des cases sur 600 unités.
function grille(lignes: number[][]) {
  let y = 0;
  return lignes.flatMap(([hauteur, ...largeurs]) => {
    let x = 0;
    const cases = largeurs.map(largeur => {
      const cadre = { x, y, largeur, hauteur, angle: 0 };
      x += largeur;
      return cadre;
    });
    y += hauteur;
    return cases;
  });
}

export function disposition(theme: string) {
  if (theme === 'mosaique') return grille([
    [145, 145, 115, 160, 180], [190, 185, 140, 155, 120],
    [155, 130, 205, 265], [150, 200, 125, 150, 125],
    [125, 110, 150, 210, 130], [135, 195, 220, 185]
  ]);
  if (theme === 'coeur') return grille([
    [155, 150, 120, 115, 110, 105], [155, 140, 185, 145, 130],
    [225, 175, 250, 175], [185, 120, 170, 130, 180],
    [180, 185, 120, 155, 140]
  ]);
  // Cartes légèrement inclinées autour du médaillon central.
  if (theme === 'carnet') return [
    [44,85,155,190,-5], [165,32,169,160,4], [345,72,200,170,-3],
    [123,183,158,142,3], [392,214,155,149,5], [43,289,135,174,-4],
    [405,376,160,175,3], [34,474,158,143,-6], [301,542,165,148,-3],
    [68,622,166,193,5], [219,688,157,173,-2], [399,666,151,179,6]
  ].map(([x,y,largeur,hauteur,angle]) => ({x,y,largeur,hauteur,angle}));
  return [];
}

@Component({
  selector: 'app-modele',
  templateUrl: './modele.html',
  styles: [`
    :host, svg { display: block; width: 100%; }
    .case { cursor: pointer; }
    .case:hover rect, .case:focus-visible rect { stroke: white; stroke-width: 7; }
    text { user-select: none; }
  `]
})
export class Modele {
  @Input() theme = themes[0];
  @Input() annee = '';
  @Input() photos: Photo[] = [];
  @Input() interactif = false;
  @Input() selection: Photo | null = null;
  @Output() choisir = new EventEmitter<number>();

  get cadres() { return disposition(this.theme.id); }
}
