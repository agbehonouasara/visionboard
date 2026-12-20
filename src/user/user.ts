import { Component, Input, signal, HostListener, ChangeDetectorRef, inject } from '@angular/core';
import { api } from '../api';
import { CdkDrag, CdkDragEnd } from '@angular/cdk/drag-drop';

import { Modele, themes, disposition, cadrePour } from './modele';
import { creerMiniature, miniatureModele, Photo } from './miniature';

interface Tableau {
  id: string;
  titre: string;
  nombre: number;
  theme?: string;
  annee?: string;
  miniature?: string;
}

@Component({
  selector: 'app-user',
  imports: [CdkDrag, Modele],
  templateUrl: './user.html',
  styleUrl: './user.css'
})
export class User {
  @Input() titre = "Mon vision board";

  photos: Photo[] = [];

  accueil = true;
  creation = false;
  themes = themes;
  medias = signal<{id: string; nom: string; url: string}[]>([]);
  voirMedias = false;

  async bibliotheque() {
    try {
      const contenu = await api('bibliotheque');
      this.medias.set(contenu.medias);
      this.themes = themes.filter(t => !contenu.masques.includes(t.id));
      this.vue.markForCheck();
    } catch { this.message.set('Bibliothèque indisponible.'); }
  }

  async insererMedia(media: {nom: string; url: string}) {
    const fichier = await fetch(media.url).then(r => r.blob());
    this.importer([new File([fichier], media.nom, { type: fichier.type })]);
    this.voirMedias = false;
    this.vue.markForCheck();
  }
  theme = themes[0];
  annee = '';
  anneeChoisie = '';
  choix = themes[0];
  cible?: Photo;
  decor: Photo = { nom: '', x: 50, y: 50, angle: 0 };
  get estDecor() { return this.selection === this.decor; }

  nouveau() {
    this.bibliotheque();
    this.choix = themes[0];
    this.anneeChoisie = '';
    this.creation = true;
  }

  choisirCase(index: number, champ: HTMLInputElement) {
    const photo = this.photos[index];
    this.selection = photo;
    if (!photo.url) {
      this.cible = photo;
      champ.click();
    }
  }
  recherche = '';

  tableaux: Tableau[] = [];
  private vue = inject(ChangeDetectorRef);
  private ferme = false;
  id: string | null = null;
  nom = '';

  get galerie() {
    const texte = this.recherche.trim().toLowerCase();
    return this.tableaux.filter(t => t.titre.toLowerCase().includes(texte) || t.annee?.includes(texte));
  }

  get manquantes() {
    return this.photos.filter(p => !p.url);
  }

  async ouvrirTableau(tableau?: Tableau) {
    if (this.occupe()) return;
    if (this.modifie && !confirm('Abandonner les modifications non enregistrées ?')) return;
    if (!tableau && !/^[1-9][0-9]{3}$/.test(this.anneeChoisie)) return;
    let photos: Photo[] = [];
    if (tableau) {
      this.occupe.set(true);
      this.message.set('Ouverture du tableau…');
      try {
        const contenu = await api('tableau/ouvrir', { id: tableau.id });
        photos = contenu.photos;
        this.decor = contenu.decor ?? { nom: '', x: 50, y: 50, angle: 0 };
        tableau.titre = contenu.titre;
        this.theme = themes.find(t => t.id === contenu.theme) ?? themes[0];
        this.annee = contenu.annee ?? '';
      } catch {
        this.message.set('Impossible d’ouvrir ce tableau. Réessaie dans un instant.');
        return;
      } finally {
        this.occupe.set(false);
      }
    }
    if (!tableau) {
      this.decor = { nom: '', x: 50, y: 50, angle: 0 };
      this.theme = this.choix;
      this.annee = this.anneeChoisie;
      photos = disposition(this.theme.id).map((c, caseId) => ({
        caseId,
        nom: '', angle: 0, x: c.x / 6, y: c.y / 9
      }));
    }
    this.voirMedias = false;
    this.creation = false;
    this.libererPhotos();
    this.id = tableau?.id ?? null;
    this.nom = tableau?.titre ?? (this.titre.slice(0, 55) + ' ' + this.annee);
    if (this.theme.id !== 'libre') {
      photos.forEach((photo, index) => photo.caseId ??= index);
    }
    this.photos = photos;
    this.selection = null;
    this.modifie = !tableau;
    this.message.set('');
    this.accueil = false;
  }

  selection: Photo | null = null;

  chargement = signal(true);
  erreurLecture = signal(false);
  occupe = signal(false);
  message = signal('');
  modifie = false;

  async ngOnInit() {
    await this.charger();
    this.bibliotheque();
  }

  async charger() {
    this.chargement.set(true);
    this.erreurLecture.set(false);
    try {
      const tableau = await api('tableau');
      this.tableaux = tableau.tableaux;
      void this.apercusAnciens();
    } catch {
      this.erreurLecture.set(true);
    } finally {
      this.chargement.set(false);
    }
  }

  // Les anciennes sauvegardes ne contiennent pas encore de miniature.
  private async apercusAnciens() {
    for (const tableau of this.tableaux) {
      if (this.ferme) return;
      if (tableau.miniature || !tableau.nombre) continue;
      try {
        const contenu = await api('tableau/ouvrir', { id: tableau.id });
        tableau.miniature = await creerMiniature(contenu.photos,
          window.innerWidth * 0.92, Math.max(440, window.innerHeight * 0.68));
        this.vue.markForCheck();
      } catch {
        // Le tableau reste accessible même si son aperçu est indisponible.
      }
    }
  }

  modifier() {
    this.modifie = true;
    this.message.set('');
  }

  // Les nouveaux fichiers sont convertis uniquement au moment de la sauvegarde.
  async preparerPhoto(photo: Photo): Promise<Photo> {
    if (!photo.url?.startsWith('blob:')) return photo;
    const fichier = await fetch(photo.url).then(reponse => reponse.blob());
    const url = await new Promise<string>((resolve, reject) => {
      const lecteur = new FileReader();
      lecteur.onload = () => resolve(String(lecteur.result));
      lecteur.onerror = () => reject(lecteur.error);
      lecteur.readAsDataURL(fichier);
    });
    return { ...photo, url };
  }

  async enregistrer(zone: HTMLElement) {
    if (this.occupe() || !this.modifie) return;
    this.occupe.set(true);
    this.message.set('Enregistrement…');
    this.selection = null;
    try {
      const photos = await Promise.all(this.photos.map(photo => this.preparerPhoto(photo)));
      const miniature = this.theme.id === 'libre'
        ? await creerMiniature(this.photos, zone.clientWidth, zone.clientHeight, this.annee)
        : await miniatureModele(zone.querySelector('svg')!, photos);
      const tableau: Tableau = await api('tableau/enregistrer', {
        id: this.id, titre: this.nom, photos, miniature, theme: this.theme.id, decor: this.decor, annee: this.annee || undefined
      });
      this.id = tableau.id;
      this.nom = tableau.titre;
      this.tableaux = [tableau, ...this.tableaux.filter(t => t.id !== tableau.id)];
      this.recherche = '';
      this.modifie = false;
      this.message.set('Tableau enregistré ✓');
    } catch (code) {
      this.message.set(code === 403 ? 'Ce modèle est désactivé pour les nouveaux tableaux. Contacte l’administration.' : code === 413 ? 'Tableau trop volumineux. Retire quelques photos puis réessaie.'
        : 'Échec de l’enregistrement. Garde cette page ouverte et réessaie.');
    } finally {
      this.occupe.set(false);
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  avantFermeture(event: BeforeUnloadEvent) {
    if (this.modifie || this.occupe()) event.preventDefault();
  }

  ajuster(photo: Photo, propriete: 'taille' | 'angle', valeur: number) {
    photo[propriete] = valeur;
    this.modifier();
  }

  premierPlan(photo: Photo) {
    this.selection = photo;
    if (photo !== this.decor) {
      photo.plan = Math.max(0, ...this.photos.map(p => p.plan ?? 0)) + 1;
    }
    this.modifier();
  }

  reinitialiser(photo: Photo) {
    const cadre = photo.caseId === undefined ? null
      : cadrePour(disposition(this.theme.id), photo.caseId);
    if (cadre) {
      photo.x = cadre.x / 6;
      photo.y = cadre.y / 9;
    } else if (photo === this.decor) {
      photo.x = 50;
      photo.y = 50;
    }
    photo.angle = 0;
    photo.taille = 100;
    photo.plan = 0;
    this.modifier();
  }

  deplacer(photo: Photo, evenement: CdkDragEnd) {
    const carte = evenement.source.getRootElement();
    const tableau = carte.parentElement!;
    const mouvement = evenement.source.getFreeDragPosition();

    // On garde une position relative, même si la taille de l’écran change.
    const largeur = tableau.clientWidth - carte.offsetWidth;
    const hauteur = tableau.clientHeight - carte.offsetHeight;
    photo.x = Math.min(100, Math.max(0, photo.x + mouvement.x * 100 / largeur));
    photo.y = Math.min(100, Math.max(0, photo.y + mouvement.y * 100 / hauteur));
    evenement.source.reset();
    this.premierPlan(photo);
  }

  ajouterCase(): Photo {
    const ids = new Set(this.photos.map(photo => photo.caseId));
    let caseId = 0;
    while (ids.has(caseId)) caseId++;
    const cadre = cadrePour(disposition(this.theme.id), caseId);
    const photo = { caseId, nom: '', angle: 0, x: cadre.x / 6, y: cadre.y / 9 };
    this.photos.push(photo);
    this.premierPlan(photo);
    return photo;
  }

  supprimerCase(photo: Photo) {
    if (photo.url && !confirm('Supprimer cette case et sa photo du tableau ?')) return;
    if (photo.url?.startsWith('blob:')) URL.revokeObjectURL(photo.url);
    this.photos = this.photos.filter(p => p !== photo);
    this.selection = null;
    this.modifier();
  }

  retirerCasesVides() {
    this.photos = this.photos.filter(p => p.url || p.nom);
    this.selection = null;
    this.modifier();
  }

  get casesVides() {
    return this.photos.filter(p => !p.url && !p.nom);
  }

  ajouterPhotos(champ: HTMLInputElement) {
    const fichiers = Array.from(champ.files ?? []);
    champ.value = '';
    this.importer(fichiers);
  }

  importer(fichiers: File[]) {
    if (!fichiers.length) return;
    if (fichiers.some(f => !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(f.type))) {
      this.message.set('Choisis des images JPEG, PNG, WebP, GIF ou AVIF.');
      return;
    }
    if (this.theme.id !== 'libre') {
      const libres = this.casesVides;
      fichiers.forEach((fichier, i) => {
        const photo = libres[i] ?? this.ajouterCase();
        photo.url = URL.createObjectURL(fichier);
        photo.nom = fichier.name;
      });
      this.modifier();
      return;
    }
    for (const fichier of fichiers) {
      const i = this.photos.length;
      const photo = { nom: fichier.name, url: URL.createObjectURL(fichier),
        x: 5 + (i % 3) * 44, y: 8 + (i % 5) * 18, angle: 0 };
      this.photos.push(photo);
      this.selection = photo;
    }
    this.modifier();
  }

  associer(champ: HTMLInputElement, cible?: Photo) {
    let associees = 0;
    for (const fichier of Array.from(champ.files ?? [])) {
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(fichier.type)) continue;
      const photo = cible ?? this.photos.find(p => !p.url && p.nom === fichier.name);
      if (!photo) continue;
      if (photo.url?.startsWith('blob:')) URL.revokeObjectURL(photo.url);
      photo.url = URL.createObjectURL(fichier);
      photo.nom = fichier.name;
      this.modifier();
      associees++;
    }
    champ.value = '';
    this.message.set(associees ? 'Enregistre le tableau pour conserver les photos.'
      : 'Aucun nom correspondant. Sélectionne un emplacement pour remplacer sa photo.');
  }

  libererPhotos() {
    for (const photo of this.photos) {
      if (photo.url?.startsWith('blob:')) URL.revokeObjectURL(photo.url);
    }
  }

  ngOnDestroy() {
    this.ferme = true;
    this.libererPhotos();
  }

  retirerPhoto(photo: Photo) {
    this.selection = null;
    if (photo.url?.startsWith('blob:')) URL.revokeObjectURL(photo.url);
    if (this.theme.id === 'libre') {
      this.photos = this.photos.filter(element => element !== photo);
    } else {
      photo.nom = '';
      delete photo.url;
    }
    this.modifier();
  }
}
