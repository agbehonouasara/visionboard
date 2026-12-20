import { Component, EventEmitter, Input, Output, signal } from '@angular/core';

@Component({
  selector: 'app-accueil',
  templateUrl: './accueil.html',
  styleUrl: './accueil.css'
})
export class Accueil {
  @Input() etat: 'pret' | 'chargement' | 'termine' | 'erreur' = 'pret';
  @Output() termine = new EventEmitter<void>();
  preparation = signal(false);
  erreurImage = signal(false);

  progression = signal(0);
  private minuterie?: number;

  ngOnInit() {
    if (this.etat === 'chargement') {
      // Estimation pendant les deux secondes minimum du bloc @loading.
      const debut = performance.now();
      this.minuterie = window.setInterval(() => {
        const ecoule = performance.now() - debut;
        this.progression.set(Math.min(99, Math.floor(ecoule / 2000 * 100)));
        if (this.progression() === 99) window.clearInterval(this.minuterie);
      }, 20);
    }

    if (this.etat === 'termine') {
      this.progression.set(100);
      this.minuterie = window.setTimeout(() => this.termine.emit(), 5_000);
    }
  }

  ngOnDestroy() {
    window.clearInterval(this.minuterie);
    window.clearTimeout(this.minuterie);
  }

  async commencer(motif: HTMLElement) {
    if (this.preparation()) return;
    this.preparation.set(true);

    try {
      // La connexion utilise la même planche que les autocollants de l’accueil.
      const image = new Image();
      const fond = getComputedStyle(motif).backgroundImage;
      if (!fond.startsWith('url(')) throw new Error('Planche introuvable');
      image.src = fond.slice(4, -1).replace(/["']/g, '');
      await image.decode();
      this.termine.emit();
    } catch {
      this.erreurImage.set(true);
      this.preparation.set(false);
    }
  }

  reessayer() {
    window.location.reload();
  }
}
