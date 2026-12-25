import { collages } from './collages';
import { famillePolice } from './polices';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { cadresBoite, hauteurBoite, repereBoite } from './boite';
import { Photo } from './miniature';
import { creerMotif, dessins, Dessin, Motif } from './decors';

export const noteSouvenir = 'Découvrir de nouveaux horizons, collectionner les petits bonheurs et garder du temps pour créer.';

export const themes = [
  { id: 'libre', nom: 'Canevas libre', fond: '#F8F0E3' },
  { id: 'mosaique', nom: 'Mosaïque', fond: '#eee1d0' },
  { id: 'coeur', nom: 'Cœur de rêve', fond: '#f6e8df' },
  { id: 'chrome', nom: 'Collage argenté', fond: '#f6efe5' },
  { id: 'boite', nom: 'Boîte à trésors', fond: '#e5ddd1' },
  { id: 'dreamer', nom: 'Little Dreamer', fond: '#faf5ec' },
  ...collages.filter(c => c.hauteur >= 600),
  { id: 'souvenir', nom: 'Carnet souvenir', fond: '#efe8d1' },
  ...collages.filter(c => c.hauteur < 600)
];

// Les modèles retirés restent disponibles pour rouvrir les tableaux existants.
export function themeEnregistre(id?: string): Theme {
  if (id === 'carnet') return { id, nom: 'Carnet étoilé', fond: '#435642' };
  return themes.find(t => t.id === id) ?? themes[0];
}

export function hauteurModele(theme: string) {
  const collage = collages.find(c => c.id === theme);
  if (collage) return collage.hauteur;
  if (theme === 'dreamer') return 1064;
  if (theme === 'chrome') return 1260;
  if (theme === 'boite') return hauteurBoite;
  return theme === 'souvenir' ? 400 : 900;
}

// Numéros des photos sur la planche de 5 × 5, dans l’ordre des cases du thème.
const exemples: Record<string, number[]> = {
  libre: [11, 4],
  mosaique: [18, 5, 2, 0, 7, 1, 16, 13, 14, 6, 8, 24, 23, 9, 17, 4, 3, 10, 12, 21, 20, 15],
  carnet: [17, 6, 5, 4, 7, 18, 21, 24, 16, 11, 13, 14],
  coeur: [1, 19, 3, 8, 23, 22, 15, 16, 2, 6, 0, 12, 9, 10, 13, 24, 21, 4, 14, 11],
  chrome: [2, 4, 9, 20, 0, 8, 3, 16, 18, 11, 5, 13, 24, 14, 22, 7, 19, 1, 15, 10, 21, 23],
  boite: [15, 0, 13, 2, 24, 3, 1],
  souvenir: [11, 7, 21, 10, 14]
};

function fenetreExemple(numero: number) {
  // Retirer quelques pixels sur les bords pour éviter les images voisines.
  return [numero % 5 * 251 + 4, Math.floor(numero / 5) * 251 + 4, 241, 241].join(' ');
}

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
  const collage = collages.find(c => c.id === theme);
  if (collage) return collage.cadres;
  if (theme === 'chrome') return grille([
    [205, 158, 193, 249], [156, 196, 206, 198],
    [242, 140, 158, 151, 151], [115, 135, 161, 304],
    [223, 297, 303], [155, 119, 165, 146, 170], [164, 178, 170, 252]
  ]);
  if (theme === 'boite') return cadresBoite;
  if (theme === 'dreamer') {
    // Coins des photos du collage, dans les coordonnées de l’image de fond.
    return [
      [0,0,190,344], [190,0,413,180], [413,0,595,267], [595,0,727,267], [727,0,981,342],
      [190,180,422,413], [0,344,215,614], [215,413,419,684], [422,267,670,538], [670,342,981,719],
      [0,614,91,752], [91,614,230,750], [0,752,91,869], [91,750,230,869],
      [230,684,418,869], [418,538,559,865], [559,538,675,866], [675,719,981,1105],
      [0,869,235,1227], [235,869,409,1227], [409,865,678,1113], [409,1113,550,1227],
      [550,1105,731,1370], [731,1105,981,1370],
      [0,1227,159,1370], [159,1227,358,1370], [358,1227,456,1334], [456,1227,551,1334],
      [0,1370,157,1604], [157,1370,265,1527], [265,1370,378,1527],
      [157,1527,268,1604], [268,1527,378,1604], [378,1334,551,1604],
      [551,1370,770,1604], [770,1370,981,1604]
    ].map(([x,y,droite,bas]) => ({
      x: x * 600 / 981, y: y * 1064 / 1604, largeur: (droite-x)*600/981, hauteur: (bas-y)*1064/1604, angle: 0
    }));
  }
  if (theme === 'souvenir') return [
    { x: 82, y: 82, largeur: 145, hauteur: 177, angle: 6 },
    { x: 400, y: 102, largeur: 104, hauteur: 119, angle: 8 },
    { x: 101, y: 267, largeur: 112, hauteur: 68, angle: -14 },
    { x: 384, y: 265, largeur: 103, hauteur: 70, angle: 6 },
    { x: 334, y: 51, largeur: 126, hauteur: 81, angle: 14 }
  ];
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

// Les cases ajoutées après celles du modèle sont libres de se superposer.
export function cadrePour(base: ReturnType<typeof disposition>, id: number, hauteur = 900) {
  if (base[id]) return base[id];
  const n = id - base.length;
  return { x: 25 + (n * 157) % 420, y: 30 + (n * 229) % (hauteur - 210), largeur: 150, hauteur: 170, angle: 0 };
}

@Component({
  selector: 'app-modele',
  templateUrl: './modele.html',
  styles: [`
    :host, :host > svg { display: block; width: 100%; }
    .case { cursor: grab; touch-action: none; }
    .case.fixe { cursor: pointer; touch-action: auto; }
    .case:hover .contour, .case:focus-visible .contour { stroke: #ce688f; stroke-width: 5; }
    .case:active { cursor: grabbing; }
    .motif { cursor: grab; touch-action: none; }
    .motif:active { cursor: grabbing; }
    .motif:hover > .limites, .motif:focus-visible > .limites { stroke: #790e25; }
    .case:hover rect, .case:focus-visible rect { stroke: #ce688f; stroke-width: 4; }
    .note { cursor: text; }
    .note:hover, .note:focus-visible, .case:hover .note {
      stroke: #790e25; stroke-width: 1; stroke-dasharray: 3 2; fill: #790e250a;
    }
    text { user-select: none; }
  `]
})
export class Modele {
  readonly Math = Math;
  readonly famillePolice = famillePolice;
  readonly repereBoite = repereBoite;
  private static numero = 0;
  readonly prefixe = 'modele-' + Modele.numero++ + '-';
  // Fenêtres de découpe des dix chiffres sur les deux rangées de la planche.
  readonly chiffres = [
    '12 70 336 422', '353 70 260 422', '615 70 303 422', '922 70 295 422', '1218 70 315 422',
    '9 550 307 430', '318 550 304 430', '624 550 290 430', '916 550 300 430', '1217 550 318 430'
  ];
  readonly posesOr = ['translate(-29 -153) rotate(-5)', 'translate(30 -55) rotate(7)',
    'translate(-26 54) rotate(4)', 'translate(30 159) rotate(-7)'];
  readonly poses = ['translate(-24 -88) rotate(-8)', 'translate(29 -31) rotate(9)',
    'translate(-30 24) rotate(5)', 'translate(20 84) rotate(-10)'];
  get millesime() { return /^[1-9][0-9]{3}$/.test(this.annee) ? this.annee : '2026'; }
  lignesPapier(texte: string, cle: string) {
    const longueur = cle === 'billet' ? 10 : cle === 'mantra' ? 12 : 16;
    return texte.match(new RegExp('.{1,' + longueur + '}(?:\\s|$)|.{1,' + longueur + '}', 'gu')) ?? [];
  }
  lignesBoite(texte: string, manuscrit: boolean) {
    const limite = manuscrit ? 6 : 16;
    const lignes: string[] = [];
    for (const mot of texte.trim().split(/\s+/u)) {
      if (!mot) continue;
      const i = lignes.length - 1;
      if (i >= 0 && lignes[i].length + 1 + mot.length <= limite) {
        lignes[i] += ' ' + mot;
      } else {
        const morceaux = Array.from(mot);
        // Le SVG resserre un mot isolé. Ne fractionner que les mots très longs.
        const maximum = manuscrit ? 11 : 21;
        const taille = Math.ceil(morceaux.length / Math.ceil(morceaux.length / maximum));
        while (morceaux.length) lignes.push(morceaux.splice(0, taille).join(''));
      }
    }
    return lignes;
  }

  @Input() theme = themes[0];
  @Input() annee = '';
  @Input() photos: Photo[] = [];
  @Input() interactif = false;
  @Input() selection: Photo | null = null;
  @Output() choisir = new EventEmitter<number>();
  @Output() modifierNote = new EventEmitter<void>();

  @Input() decor!: Photo;
  @Input() motifs?: Motif[];
  @Output() choisirMotif = new EventEmitter<Motif>();
  @Output() fleche = new EventEmitter<{ touche: KeyboardEvent; element: Photo }>();
  @Output() changement = new EventEmitter<Photo>();
  private geste?: { photo: Photo; x: number; y: number; gauche: number; haut: number; inverse: DOMMatrix };
  private deplace = false;

  get avecExemples() { return !this.motifs || this.motifs.some(m => m.cle === 'fond'); }
  get collage() { return 'cadres' in this.theme ? this.theme : undefined; }
  get souvenir() { return this.theme.id === 'souvenir'; }
  get hauteur() { return hauteurModele(this.theme.id); }
  get lignes() {
    const texte = this.decor?.nom ?? noteSouvenir;
    const lignes = texte.split('\n').flatMap(ligne => ligne.match(/.{1,28}(?:\s|$)|.{1,28}/gu) ?? ['']);
    if (lignes.length <= 5) return lignes;
    // Garder les 120 caractères visibles même si la note contient beaucoup de retours à la ligne.
    return texte.replace(/\s+/g, ' ').match(/.{1,24}/gu) ?? [];
  }

  get couches() {
    const base = this.theme.id === 'libre' && !this.interactif ? [
      { x: 75, y: 122, largeur: 226, hauteur: 254, angle: -9 },
      { x: 300, y: 470, largeur: 213, hauteur: 270, angle: 10 }
    ] : disposition(this.theme.id);
    const planche = this.avecExemples ? exemples[this.theme.id] : undefined;
    // Le numéro de case reste stable même si une autre case est supprimée.
    const ids = this.interactif
      ? this.photos.map((p, i) => p.caseId ?? i)
      : base.map((_, i) => i);
    const cadres = ids.map((id, index) => ({
      cle: 'case-' + index,
      cadre: { ...cadrePour(base, id, this.hauteur), id, index, modele: id < base.length,
        exemple: !this.avecExemples || this.photos[index]?.url ? undefined
          : planche?.[id] !== undefined ? fenetreExemple(planche[id]) : this.collage?.cadres[id]?.extrait,
        contour: this.theme.id === 'boite' && !this.photos[index]?.type ? cadresBoite[id]?.contour : undefined },
      niveau: this.photos[index]?.plan || (this.souvenir && id >= 4 ? 0.5 : -1)
    }));
    const ornements = dessins(this.theme.id, this.annee).flatMap(d => {
      if (d.cle === 'fond') return [];
      const motif = this.motifs ? this.motifs.find(m => m.cle === d.cle) : creerMotif(d, this.hauteur);
      return motif ? [{ cle: d.cle, dessin: d, motif, niveau: motif.plan || d.niveau || 0 }] : [];
    });
    return [...cadres, ...ornements].sort((a,b) => a.niveau - b.niveau);
  }

  // Les anciens tableaux ont une seule transformation pour le décor central.
  groupe(cle: string) {
    if (!this.decor || (this.souvenir && cle !== 'fiche' && cle !== 'tampon')) return null;
    return this.transformation(this.decor, this.decor.x * 6, this.decor.y * this.hauteur / 100, 0)
      + ' translate(-300 -' + this.hauteur / 2 + ')';
  }

  positionMotif(motif: Motif, dessin: Dessin) {
    return this.transformation(motif, motif.x * 6, motif.y * this.hauteur / 100, dessin.rotation ?? 0)
      + ' scale(' + (dessin.echelle ?? 1) + ')';
  }

  transformation(photo: Photo | undefined, x: number, y: number, angle: number) {
    const taille = (photo?.taille ?? 100) / 100;
    return 'translate(' + x + ' ' + y + ') rotate(' + (angle + (photo?.angle ?? 0)) + ') scale(' + taille + ')';
  }

  debut(event: PointerEvent, photo: Photo) {
    if (!this.interactif || !event.isPrimary || event.button !== 0) return;
    const groupe = event.currentTarget as SVGGElement;
    const parent = groupe.parentNode;
    if (!(parent instanceof SVGGraphicsElement)) return;
    const matrice = parent.getScreenCTM();
    if (!matrice) return;
    groupe.setPointerCapture(event.pointerId);
    this.deplace = false;
    this.geste = { photo, x: event.clientX, y: event.clientY, gauche: photo.x, haut: photo.y, inverse: matrice.inverse() };
  }

  glisser(event: PointerEvent, largeur = 0, hauteur = 0) {
    const geste = this.geste;
    if (!geste || !event.isPrimary) return;
    const dx = event.clientX - geste.x;
    const dy = event.clientY - geste.y;
    if (!this.deplace && Math.hypot(dx, dy) < 4) return;
    const delta = new DOMPoint(dx, dy, 0, 0).matrixTransform(geste.inverse);
    this.deplace = true;
    geste.photo.x = Math.max(0, Math.min(100 - largeur / 6, geste.gauche + delta.x / 6));
    geste.photo.y = Math.max(0, Math.min(100 - hauteur * 100 / this.hauteur, geste.haut + delta.y * 100 / this.hauteur));
  }

  fin() {
    if (this.geste && this.deplace) this.changement.emit(this.geste.photo);
    this.geste = undefined;
  }

  clic(i: number) {
    if (!this.deplace) this.choisir.emit(i);
    this.deplace = false;
  }
}
