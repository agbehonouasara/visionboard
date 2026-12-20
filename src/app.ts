import { Component } from '@angular/core';
import { CdkDrag } from '@angular/cdk/drag-drop';

interface Photo {
  nom: string;
  url: string;
  position: number;
}

@Component({
  selector: 'app-root',
  imports: [CdkDrag],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  photos: Photo[] = [];

  ajouterPhotos(champ: HTMLInputElement) {
    if (!champ.files) return;

    for (const fichier of Array.from(champ.files)) {
      if (fichier.type.startsWith('image/')) {
        // Cette adresse permet au navigateur de lire la photo localement.
        const url = URL.createObjectURL(fichier);
        this.photos.push({ nom: fichier.name, url, position: this.photos.length });
      }
    }

    // On peut ainsi sélectionner à nouveau le même fichier.
    champ.value = '';
  }

  retirerPhoto(photo: Photo) {
    this.photos = this.photos.filter(element => element !== photo);
    URL.revokeObjectURL(photo.url);
  }
}

