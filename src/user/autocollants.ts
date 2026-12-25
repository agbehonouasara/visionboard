import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { collections, Motif } from './collections';

// Le navigateur découpe le motif sans modifier la planche d’origine.
function decouper(image: HTMLImageElement, motif: Motif, angle: number, limite = Infinity) {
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
    dessin.roundRect(gauche, haut, largeur, hauteur, 4);
  } else {
    dessin.moveTo(x[0], y[0]);
    for (let i = 1; i < x.length; i++) dessin.lineTo(x[i], y[i]);
    dessin.closePath();
  }
  dessin.clip();
  dessin.drawImage(image, gauche, haut, largeur, hauteur, gauche, haut, largeur, hauteur);
  return toile.toDataURL('image/png');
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

  apercu(image: HTMLImageElement, motif: Motif, angle: number) {
    if (!this.apercus.has(motif)) this.apercus.set(motif, decouper(image, motif, angle, 150));
    return this.apercus.get(motif);
  }

  choisir(image: HTMLImageElement, motif: Motif, angle: number) {
    this.choisi.emit({ nom: motif.nom, url: decouper(image, motif, angle) });
    if (!this.consultation) this.dernier = motif.nom;
  }
}
