import { Component, ElementRef, EventEmitter, Output, ViewChild, signal } from '@angular/core';

@Component({
  selector: 'app-atelier',
  templateUrl: './atelier.html',
  styleUrl: './atelier.css'
})
export class Atelier {
  @Output() ajout = new EventEmitter<{ nom: string; url: string }>();
  @ViewChild('toile') toile!: ElementRef<HTMLCanvasElement>;
  couleur = '#790e25';
  taille = 18;
  gomme = false;
  message = signal('');
  chargement = signal(false);
  historique: ImageData[] = [];
  private pointeur?: number;

  private get dessin() {
    return this.toile.nativeElement.getContext('2d', { willReadFrequently: true })!;
  }

  private memoriser() {
    this.historique.push(this.dessin.getImageData(0, 0, 512, 512));
    if (this.historique.length > 12) this.historique.shift();
    this.message.set('');
  }

  annuler() {
    const avant = this.historique.pop();
    if (avant) this.dessin.putImageData(avant, 0, 0);
    this.message.set('');
  }

  effacer() {
    this.memoriser();
    this.dessin.clearRect(0, 0, 512, 512);
  }

  private point(e: PointerEvent) {
    const zone = this.toile.nativeElement.getBoundingClientRect();
    return { x: (e.clientX - zone.left) * 512 / zone.width, y: (e.clientY - zone.top) * 512 / zone.height };
  }

  commencer(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || this.chargement() || this.pointeur !== undefined) return;
    this.toile.nativeElement.setPointerCapture(e.pointerId);
    this.pointeur = e.pointerId;
    this.memoriser();
    const d = this.dessin;
    const { x, y } = this.point(e);
    d.globalCompositeOperation = this.gomme ? 'destination-out' : 'source-over';
    d.fillStyle = d.strokeStyle = this.couleur;
    d.lineWidth = this.taille;
    d.lineCap = 'round';
    d.beginPath();
    d.arc(x, y, this.taille / 2, 0, 2 * Math.PI);
    d.fill();
    d.beginPath();
    d.moveTo(x, y);
  }

  tracer(e: PointerEvent) {
    if (e.pointerId !== this.pointeur) return;
    const { x, y } = this.point(e);
    this.dessin.lineTo(x, y);
    this.dessin.stroke();
    this.dessin.beginPath();
    this.dessin.moveTo(x, y);
  }

  terminer(e: PointerEvent) {
    if (e.pointerId === this.pointeur) this.pointeur = undefined;
  }

  async importer(champ: HTMLInputElement) {
    const fichier = champ.files?.[0];
    champ.value = '';
    if (!fichier) return;
    this.chargement.set(true);
    const image = new Image();
    image.src = URL.createObjectURL(fichier);
    try {
      await image.decode();
      this.memoriser();
      const ratio = 512 / Math.max(image.naturalWidth, image.naturalHeight);
      const w = image.naturalWidth * ratio, h = image.naturalHeight * ratio;
      this.dessin.globalCompositeOperation = 'source-over';
      this.dessin.drawImage(image, (512 - w) / 2, (512 - h) / 2, w, h);
    } catch {
      this.message.set('Impossible de lire cette image.');
    } finally {
      URL.revokeObjectURL(image.src);
      this.chargement.set(false);
    }
  }

  // Recadrer sur les pixels visibles pour que les poignées suivent le motif.
  exporter(nom: string, telecharger = false) {
    const pixels = this.dessin.getImageData(0, 0, 512, 512).data;
    let gauche = 512, haut = 512, droite = -1, bas = -1;
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        if (!pixels[(512 * y + x) * 4 + 3]) continue;
        gauche = Math.min(gauche, x);
        haut = Math.min(haut, y);
        droite = Math.max(droite, x);
        bas = Math.max(bas, y);
      }
    }
    if (droite < 0) {
      this.message.set('Dessine ou importe une image avant de continuer.');
      return;
    }
    const copie = document.createElement('canvas');
    copie.width = droite - gauche + 1;
    copie.height = bas - haut + 1;
    copie.getContext('2d')!.drawImage(this.toile.nativeElement, -gauche, -haut);
    const url = copie.toDataURL('image/png');
    nom = nom.trim() || 'Mon autocollant';
    if (telecharger) {
      const lien = document.createElement('a');
      lien.href = url;
      lien.download = nom + '.png';
      lien.click();
    } else {
      this.ajout.emit({ nom, url });
      this.message.set('Autocollant ajouté au tableau.');
    }
  }
}
