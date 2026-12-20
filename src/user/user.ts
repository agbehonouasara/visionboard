import { Component, Input } from '@angular/core';
import { CdkDrag } from '@angular/cdk/drag-drop';

interface Photo {
  nom: string;
  url: string;
  position: number;
  angle: number;
}

@Component({
  selector: 'app-user',
  imports: [CdkDrag],
  templateUrl: './user.html',
  styleUrl: './user.css'
})
export class User {
  @Input() titre = "Mon vision board";

  photos: Photo[] = [];

  accueil = true;
  recherche = '';

  get galerie() {
    const texte = this.recherche.trim().toLowerCase();
    return this.photos.filter(photo => photo.nom.toLowerCase().includes(texte)).reverse();
  }

  ouvrirTableau(photo: Photo | null = null) {
    this.selection = photo;
    this.accueil = false;
  }
  selection: Photo | null = null;

  tourner(photo: Photo) {
    photo.angle = (photo.angle + 90) % 360;
  }

  ajouterPhotos(champ: HTMLInputElement) {
    if (!champ.files) return;

    for (const fichier of Array.from(champ.files)) {
      if (fichier.type.startsWith('image/')) {
        // Cette adresse permet au navigateur de lire la photo localement.
        const url = URL.createObjectURL(fichier);
        const photo = { nom: fichier.name, url, position: this.photos.length, angle: 0 };
        this.recherche = '';
        this.photos.push(photo);
        this.selection = photo;
      }
    }

    // On peut ainsi sélectionner à nouveau le même fichier.
    champ.value = '';
  }

  // À la déconnexion, on libère les images de cette session.
  ngOnDestroy() {
    for (const photo of this.photos) {
      URL.revokeObjectURL(photo.url);
    }
  }

  retirerPhoto(photo: Photo) {
    this.selection = null;
    this.photos = this.photos.filter(element => element !== photo);
    URL.revokeObjectURL(photo.url);
  }
}
