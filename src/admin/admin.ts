import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin {
  @Input() titre = '';
  @Output() titreModifie = new EventEmitter<string>();

  appliquerTitre(champ: HTMLInputElement) {
    const nouveauTitre = champ.value.trim();
    if (nouveauTitre) {
      // On envoie le titre au composant parent App.
      this.titreModifie.emit(nouveauTitre);
      champ.value = nouveauTitre;
    }
  }
}
