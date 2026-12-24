import { Component, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'app-accessibilite',
  templateUrl: './accessibilite.html',
  styleUrl: './accessibilite.css',
  // Les préférences concernent toutes les pages, même celles chargées ensuite.
  encapsulation: ViewEncapsulation.None
})
export class Accessibilite {
  private readonly cle = 'visionboard.accessibilite';
  readonly options = [
    { id: 'agrandir', nom: 'Agrandir les textes', detail: 'Menus, formulaires et consignes' },
    { id: 'contraste', nom: 'Renforcer le contraste', detail: 'Texte noir sur blanc et boutons bien délimités' },
    { id: 'lecture', nom: 'Faciliter la lecture', detail: 'Police simple et lignes plus espacées' },
    { id: 'mouvement', nom: 'Réduire les animations', detail: 'Transitions instantanées entre les pages' },
    { id: 'cibles', nom: 'Agrandir les commandes', detail: 'Boutons plus faciles à toucher' }
  ];
  readonly actifs = new Set<string>();
  erreur = false;
  annonce = '';

  constructor() {
    try {
      const choix: unknown = JSON.parse(localStorage.getItem(this.cle) ?? '[]');
      if (Array.isArray(choix)) {
        for (const { id } of this.options) if (choix.includes(id)) this.actifs.add(id);
      }
    } catch { this.erreur = true; }
    this.appliquer();
  }

  private appliquer() {
    for (const { id } of this.options) {
      document.documentElement.classList.toggle('vb-' + id, this.actifs.has(id));
    }
  }

  modifier(id?: string) {
    if (!id) this.actifs.clear();
    else if (this.actifs.has(id)) this.actifs.delete(id);
    else this.actifs.add(id);
    this.appliquer();
    this.annonce = id ? '' : 'Réglages réinitialisés.';
    try {
      localStorage.setItem(this.cle, JSON.stringify([...this.actifs]));
      this.erreur = false;
    } catch { this.erreur = true; }
  }

  allerAuContenu() {
    const contenu = document.querySelector('main');
    if (!contenu) return;
    contenu.tabIndex = -1;
    contenu.focus();
    contenu.scrollIntoView({ block: 'start' });
  }
}
