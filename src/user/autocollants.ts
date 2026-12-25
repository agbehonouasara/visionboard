import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { collections, Motif } from './collections';

// Le navigateur découpe le motif sans modifier la planche d’origine.
function decouper(image: HTMLImageElement, motif: Motif, angle: number, fond?: number[], limite = Infinity) {
  const points = motif.points;
  const x = points.filter((_, i) => i % 2 === 0);
  const y = points.filter((_, i) => i % 2 === 1);
  const gauche = Math.min(...x), haut = Math.min(...y);
  const largeur = Math.max(...x) - gauche, hauteur = Math.max(...y) - haut;
  const ratio = Math.min(1, limite / Math.max(largeur, hauteur));
  const toile = document.createElement('canvas');
  toile.width = Math.ceil((angle ? hauteur : largeur) * ratio);
  toile.height = Math.ceil((angle ? largeur : hauteur) * ratio);
  const dessin = toile.getContext('2d')!;
  dessin.translate(toile.width / 2, toile.height / 2);
  dessin.rotate(angle * Math.PI / 180);
  dessin.scale(ratio, ratio);
  dessin.translate(-gauche - largeur / 2, -haut - hauteur / 2);
  if (motif.ovale) {
    dessin.ellipse(gauche + largeur / 2, haut + hauteur / 2, largeur / 2, hauteur / 2, 0, 0, 2 * Math.PI);
  } else if (points.length === 4) {
    dessin.roundRect(gauche, haut, largeur, hauteur, motif.rayon ?? (fond ? 0 : 4));
  } else {
    dessin.moveTo(x[0], y[0]);
    for (let i = 1; i < x.length; i++) dessin.lineTo(x[i], y[i]);
    dessin.closePath();
  }
  dessin.clip();
  dessin.drawImage(image, gauche, haut, largeur, hauteur, gauche, haut, largeur, hauteur);
  if (fond && !motif.ovale && motif.rayon === undefined) {
    const pixels = dessin.getImageData(0, 0, toile.width, toile.height);
    detourer(pixels, fond);
    dessin.putImageData(pixels, 0, 0);
  }
  return toile.toDataURL('image/png');
}

// Effacer seulement le fond relié aux bords pour préserver les reflets et le papier blanc.
function detourer({ data, width, height }: ImageData, fond: number[]) {
  const file = new Uint32Array(width * height);
  const vus = new Uint8Array(file.length);
  let fin = 0;
  function visiter(i: number) {
    if (vus[i]) return;
    vus[i] = 1;
    const p = i * 4;
    const ecart = Math.max(Math.abs(data[p] - fond[0]), Math.abs(data[p+1] - fond[1]), Math.abs(data[p+2] - fond[2]));
    if (data[p+3] && ecart > 25) return;
    data[p+3] *= Math.max(0, (ecart - 10) / 15);
    file[fin++] = i;
  }
  for (let x = 0; x < width; x++) {
    visiter(x);
    visiter(file.length - 1 - x);
  }
  for (let y = 0; y < height; y++) {
    visiter(y * width);
    visiter(y * width + width - 1);
  }
  for (let debut = 0; debut < fin; debut++) {
    const i = file[debut];
    if (i % width) visiter(i - 1);
    if ((i + 1) % width) visiter(i + 1);
    if (i >= width) visiter(i - width);
    if (i + width < file.length) visiter(i + width);
  }
}

function normaliser(texte: string) {
  return texte.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('œ', 'oe');
}

@Component({
  selector: 'app-autocollants',
  templateUrl: './autocollants.html',
  styleUrl: './autocollants.css'
})
export class Autocollants {
  @Input() consultation = false;
  @Output() choisi = new EventEmitter<{ nom: string; url: string }>();
  collections = collections;
  collection = 0;
  recherche = '';
  erreurs = signal<number[]>([]);
  planches = signal(new Map<number, HTMLImageElement>());
  apercus = new Map<Motif, string>();
  dernier = '';

  ngOnInit() {
    for (const groupe of collections) this.charger(groupe.id);
  }

  async charger(id: number) {
    this.erreurs.update(ids => ids.filter(n => n !== id));
    const image = new Image();
    image.src = 'autocollants/' + id + '.jpg';
    try {
      await image.decode();
      this.planches.update(images => new Map(images).set(id, image));
    } catch {
      this.erreurs.update(ids => [...ids, id]);
    }
  }

  get resultats() {
    const recherche = normaliser(this.recherche.trim());
    return collections.filter(g => !this.collection || g.id === this.collection)
      .flatMap(g => g.motifs.filter(m => normaliser(m.nom + ' ' + g.nom).includes(recherche))
        .map(motif => ({ motif, groupe: g })));
  }

  apercu(image: HTMLImageElement, motif: Motif, groupe: typeof collections[number]) {
    if (!this.apercus.has(motif)) this.apercus.set(motif, decouper(image, motif, groupe.angle, groupe.fond, 150));
    return this.apercus.get(motif);
  }

  choisir(image: HTMLImageElement, motif: Motif, groupe: typeof collections[number]) {
    this.choisi.emit({ nom: motif.nom, url: decouper(image, motif, groupe.angle, groupe.fond) });
    if (!this.consultation) this.dernier = motif.nom;
  }
}
