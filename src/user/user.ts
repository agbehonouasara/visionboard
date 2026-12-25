import { Objectif, Objectifs, dateLocale } from './objectifs';
import { Motivation } from './motivation';
import { polices, famillePolice } from './polices';
import { dessiner, Etat } from './outils';
import { Autocollants } from './autocollants';
import { Atelier } from './atelier';
import { Component, Input, signal, HostListener, ChangeDetectorRef, inject, ViewChild, ElementRef } from '@angular/core';
import { api, demo } from '../api';
import { CdkDrag, CdkDragEnd } from '@angular/cdk/drag-drop';

import { cadresBoite } from './boite';
import { Modele, themes, themeEnregistre, disposition, hauteurModele, cadrePour, noteSouvenir } from './modele';
import { creerMiniature, dessinerModele, dessinerTableau, miniatureModele, Photo } from './miniature';
import { creerMotif, dessins, Dessin, Motif } from './decors';

interface Profil {
  nom: string;
  email: string;
  objectifs: Objectif[];
  notifications: boolean;
  discret: boolean;
}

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
  imports: [Objectifs, Motivation, CdkDrag, Modele, Autocollants, Atelier],
  templateUrl: './user.html',
  styleUrl: './user.css'
})
export class User {
  demo = demo;
  @Input() titre = "Mon vision board";

  photos: Photo[] = [];
  @ViewChild('menuEdition') menuEdition?: ElementRef<HTMLElement>;
  @ViewChild('boutonOutils') boutonOutils?: ElementRef<HTMLButtonElement>;
  private readonly preferenceMenu = 'visionboard.menu-editeur';
  menu: 'masque' | 'temporaire' | 'epingle' = this.lireMenu();

  private lireMenu() {
    try {
      const choix = localStorage.getItem(this.preferenceMenu);
      if (choix === 'epingle' || choix === 'masque') return choix;
    } catch { /* Stockage désactivé dans ce navigateur. */ }
    return window.matchMedia('(max-width: 760px)').matches ? 'masque' : 'epingle';
  }

  ouvrirMenu(panneau: HTMLElement) {
    this.menu = 'temporaire';
    requestAnimationFrame(() => panneau.focus({ preventScroll: true }));
  }

  changerMenu(mode: 'masque' | 'temporaire' | 'epingle') {
    this.menu = mode;
    try {
      localStorage.setItem(this.preferenceMenu, mode === 'epingle' ? 'epingle' : 'masque');
    } catch { /* La préférence reste valable pour cette session. */ }
    if (mode === 'masque') {
      requestAnimationFrame(() => this.boutonOutils?.nativeElement.focus({ preventScroll: true }));
    }
  }

  @HostListener('document:click', ['$event'])
  clicHorsMenu(event: MouseEvent) {
    const panneau = this.menuEdition?.nativeElement;
    if (this.menu === 'temporaire' && panneau && !event.composedPath().includes(panneau)) {
      this.menu = 'masque';
    }
  }

  @HostListener('document:keydown.escape')
  fermerMenuTemporaire() {
    if (this.menu === 'temporaire' && this.menuEdition) this.changerMenu('masque');
  }
  outil = '';
  couleur = '#790E25';
  readonly polices = polices;
  readonly famillePolice = famillePolice;
  policeAjout = 'georgia';
  formes = ['●', '■', '▲', '♥', '★', '◆'];
  historique: Etat[] = [];
  position = 0;
  private dernierGeste = '';
  private urls = new Set<string>();

  get calques() {
    return [...this.photos].reverse().sort((a,b) => (b.plan ?? 0) - (a.plan ?? 0));
  }

  ajouterElement(type: 'texte' | 'sticker' | 'forme', texte: string, image?: string) {
    if (!texte.trim()) return;
    const element: Photo = {
      type, nom: texte.trim(), url: image ?? dessiner(type, texte.trim(), this.couleur, this.policeAjout),
      ...(type === 'texte' ? { police: this.policeAjout, couleurTexte: this.couleur } : {}),
      x: 35, y: 30, angle: 0
    };
    // Répartir les nouveaux autocollants pour ne pas masquer le précédent.
    if (image) {
      const place = this.photos.filter(p => p.type === 'sticker').length % 9;
      element.x = 8 + (place % 3) * 28;
      element.y = 8 + Math.floor(place / 3) * 28;
    }
    if (this.theme.id !== 'libre') {
      element.caseId = Math.max(disposition(this.theme.id).length,
        ...this.photos.map(p => (p.caseId ?? 0) + 1));
    }
    this.photos.push(element);
    this.premierPlan(element);
    if (!image) this.outil = '';
  }

  changerPolice(photo: Photo, police: string) {
    photo.police = police || undefined;
    if (photo.type === 'texte') {
      photo.couleurTexte ??= this.couleur;
      photo.url = dessiner('texte', photo.nom, photo.couleurTexte, photo.police);
    }
    this.modifier();
  }

  modifierTexte(photo: Photo, texte: string) {
    if (!texte.trim()) return;
    photo.nom = texte.trim();
    photo.couleurTexte ??= this.couleur;
    photo.url = dessiner('texte', photo.nom, photo.couleurTexte, photo.police);
    this.modifier();
  }

  private copie(): Etat {
    return { nom: this.nom, motifs: this.motifs.map(m => ({ ...m })), decor: { ...this.decor }, photos: this.photos.map(p => ({ ...p })) };
  }

  parcourir(pas: number) {
    const etat = this.historique[this.position + pas];
    if (!etat) return;
    this.position += pas;
    this.photos = etat.photos.map(p => ({ ...p }));
    this.decor = { ...etat.decor };
    this.motifs = etat.motifs.map(m => ({ ...m }));
    this.nom = etat.nom;
    this.selection = null;
    this.dernierGeste = '';
    this.modifie = true;
    this.message.set('');
  }

  accueil = true;
  pageCompte: 'profil' | 'objectifs' | 'progression' | null = null;
  profil = signal<Profil | null>(null);
  brouillon: Profil | null = null;
  statutProfil = signal('');
  reponses = signal(0);
  private rappel?: number;

  get progression() {
    const objectifs = this.profil()?.objectifs ?? [];
    return objectifs.filter(o => o.fait).length;
  }

  naviguer(page: string) {
    this.creation = false;
    this.accueil = true;
    this.pageCompte = page === 'profil' || page === 'objectifs' || page === 'progression' ? page : null;
    this.brouillon = this.pageCompte ? structuredClone(this.profil()) : null;
    this.statutProfil.set('');
    if (this.pageCompte && !this.brouillon) this.chargerProfil();
    requestAnimationFrame(() => {
      if (page === 'tableaux') document.getElementById('collection')?.scrollIntoView();
      else window.scrollTo(0, 0);
    });
  }

  async chargerProfil() {
    try {
      const profil = await api('profil');
      if (this.pageCompte) this.brouillon = structuredClone(profil);
      this.profil.set(profil);
      this.verifierReponses();
    } catch { this.statutProfil.set('Données indisponibles. Réessaie dans un instant.'); }
  }

  async verifierReponses() {
    if (!this.profil()?.notifications) return;
    try {
      const fils = await api('messages');
      this.reponses.set(fils.filter((f: {messages: {auteur: string}[]}) =>
        f.messages.at(-1)?.auteur === 'admin').length);
    } catch { this.reponses.set(0); }
  }

  anneeObjectif = new Date().getFullYear();

  async ajouterObjectif(champ: HTMLInputElement, annee: string) {
    const texte = champ.value.trim();
    const liste = this.brouillon?.objectifs;
    if (!liste || !texte || liste.length >= 100 || this.occupe()) return;
    this.anneeObjectif = +annee;
    const but = { id: crypto.randomUUID(), texte, fait: false, annee };
    await this.sauvegarderProfil([...liste, but]);
    if (this.brouillon?.objectifs.includes(but)) champ.value = '';
  }

  retirerObjectif(but: Objectif) {
    if (this.brouillon) this.sauvegarderProfil(this.brouillon.objectifs.filter(o => o !== but));
  }

  cocherObjectif(but: Objectif, champ: HTMLInputElement) {
    if (!this.brouillon) return;
    champ.checked = but.fait;
    const modifie = { ...but, fait: !but.fait, faitLe: but.fait ? undefined : dateLocale(new Date()) };
    this.sauvegarderProfil(this.brouillon.objectifs.map(o => o === but ? modifie : o));
  }

  basculerBilan(annee?: number) {
    if (annee) this.anneeObjectif = annee;
    this.pageCompte = this.pageCompte === 'objectifs' ? 'progression' : 'objectifs';
    this.statutProfil.set('');
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('app-objectifs h1, .profil h1')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  async sauvegarderProfil(objectifs?: Objectif[]) {
    if (!this.brouillon || this.occupe()) return;
    this.occupe.set(true);
    try {
      const profil = objectifs ? { ...this.brouillon, objectifs } : this.brouillon;
      this.profil.set(await api('profil/enregistrer', profil));
      if (objectifs) this.brouillon.objectifs = objectifs;
      this.statutProfil.set(objectifs ? 'Objectifs enregistrés.' : 'Profil enregistré.');
      this.verifierReponses();
    } catch { this.statutProfil.set(objectifs ? 'Impossible d’enregistrer les objectifs.' : 'Impossible d’enregistrer le profil.'); }
    finally { this.occupe.set(false); }
  }
  creation = false;
  readonly hauteurModele = hauteurModele;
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
  get hauteur() { return hauteurModele(this.theme.id); }
  cadreFixe(photo: Photo) {
    return this.theme.id === 'boite' && !photo.type && photo.caseId !== undefined && photo.caseId < cadresBoite.length;
  }

  get estDecor() { return this.selection === this.decor; }

  motifs: Motif[] = [];
  dessinsTheme: Dessin[] = [];
  get photosExemples() { return this.motifs.find(m => m.cle === 'fond'); }
  get motifActif() { return this.motifs.find(m => m === this.selection); }
  get couleurModifiable() {
    const actif = this.motifActif;
    return actif && actif.cle !== 'ballons' && !this.dessinsTheme.find(d => d.cle === actif.cle)?.vignette;
  }
  get ficheSouvenir() { return this.motifs.find(m => m.cle === 'fiche'); }
  get motifsRetires() { return this.dessinsTheme.filter(d => !this.motifs.some(m => m.cle === d.cle)); }

  selectionnerMotif(motif: Motif) {
    if (this.menu === 'temporaire') this.menu = 'masque';
    this.selection = motif;
    this.dernierGeste = '';
  }

  retirerMotif(motif: Motif) {
    this.motifs = this.motifs.filter(m => m !== motif);
    this.selection = null;
    this.modifier();
  }

  retirerDecor() {
    this.motifs = [];
    this.selection = null;
    this.modifier();
  }

  restaurerDecor() {
    this.motifs.push(...this.motifsRetires.map(d => creerMotif(d, this.hauteur)));
    this.modifier();
  }

  restaurerMotif(dessin: Dessin) {
    const motif = creerMotif(dessin, this.hauteur);
    this.motifs.push(motif);
    if (motif.cle !== 'fond') this.selectionnerMotif(motif);
    this.modifier();
  }

  texteCollageMultiligne(cle: string) {
    return 'cadres' in this.theme && !['vision', 'board', 'year'].includes(cle);
  }

  changerTexteMotif(motif: Motif, texte: string) {
    motif.texte = texte.split('\n').slice(0, this.theme.id === 'dreamer' ? 16 : 3).join('\n');
    this.modifier('texte-' + motif.cle);
  }

  @ViewChild('fiche') fiche?: ElementRef<HTMLTextAreaElement>;

  modifierNote() {
    const fiche = this.ficheSouvenir;
    if (!fiche) return;
    this.selectionnerMotif(fiche);
    this.vue.detectChanges();
    const champ = this.fiche?.nativeElement;
    champ?.focus();
    champ?.select();
  }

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
    let motifs: Motif[] | undefined;
    if (tableau) {
      this.occupe.set(true);
      this.message.set('Ouverture du tableau…');
      try {
        const contenu = await api('tableau/ouvrir', { id: tableau.id });
        photos = contenu.photos;
        motifs = contenu.motifs;
        this.decor = contenu.decor ?? { nom: '', x: 50, y: 50, angle: 0 };
        tableau.titre = contenu.titre;
        this.theme = themeEnregistre(contenu.theme);
        this.annee = contenu.annee ?? '';
        // Replacer les photos de la première boîte à cinq cases et réserver les deux médaillons.
        if (this.theme.id === 'boite' && (motifs?.some(m => m.cle === 'haut') || !photos.some(p => p.caseId === 6 && !p.type))) {
          motifs = [];
          for (const [i, photo] of photos.entries()) {
            photo.caseId ??= i;
            if (photo.caseId >= 5 || photo.type) photo.caseId += 2;
          }
          photos = cadresBoite.map<Photo>((c, caseId) => ({
            nom: '', ...photos.find(p => p.caseId === caseId && !p.type),
            caseId, angle: 0, taille: 100, x: c.x / 6, y: c.y * 100 / this.hauteur
          })).concat(photos.filter(p => !this.cadreFixe(p)));
        }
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
        nom: '', angle: 0, x: c.x / 6, y: c.y * 100 / this.hauteur
      }));
    }
    this.dessinsTheme = dessins(this.theme.id, this.annee);
    // La boîte à sept cadres avait ses deux messages imprimés sur le fond.
    if (this.theme.id === 'boite' && !motifs?.length) motifs = undefined;
    // Une liste absente correspond à un ancien tableau, une liste vide à un décor supprimé.
    this.motifs = motifs ?? this.dessinsTheme
      .filter(d => !tableau || d.cle !== 'fond' || this.theme.id === 'dreamer')
      .map(d => creerMotif(d, this.hauteur));
    if (!motifs && this.theme.id === 'souvenir' && !this.decor.nom) this.decor.nom = noteSouvenir;
    this.voirMedias = false;
    this.creation = false;
    this.libererPhotos();
    this.id = tableau?.id ?? null;
    this.nom = tableau?.titre ?? (this.titre.slice(0, 55) + ' ' + this.annee);
    if (this.theme.id !== 'libre') {
      photos.forEach((photo, index) => photo.caseId ??= index);
    }
    this.photos = photos;
    this.historique = [this.copie()];
    this.position = 0;
    this.dernierGeste = '';
    this.outil = '';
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
    this.chargerProfil();
    this.rappel = window.setInterval(() => this.verifierReponses(), 30000);
    await this.charger();
    this.bibliotheque();
  }

  async charger() {
    this.chargement.set(true);
    this.erreurLecture.set(false);
    try {
      const tableau = await api('tableau');
      this.tableaux = tableau.tableaux;
      void this.chargerApercus();
    } catch {
      this.erreurLecture.set(true);
    } finally {
      this.chargement.set(false);
    }
  }

  photosAccueil = signal<string[]>([]);

  private choisirPhotosAccueil(photos: Photo[]) {
    this.photosAccueil.set(photos.filter(p => !p.type && p.url).slice(0, 2).map(p => p.url!));
  }

  // Réutiliser la lecture du dernier tableau pour les anciennes miniatures.
  private async chargerApercus() {
    for (const tableau of this.tableaux) {
      if (this.ferme) return;
      if (!tableau.nombre || (tableau.miniature && tableau !== this.tableaux[0])) continue;
      try {
        const contenu = await api('tableau/ouvrir', { id: tableau.id });
        if (tableau === this.tableaux[0]) this.choisirPhotosAccueil(contenu.photos);
        if (tableau.miniature) continue;
        tableau.miniature = await creerMiniature(contenu.photos,
          window.innerWidth * 0.92, Math.max(440, window.innerHeight * 0.68));
        this.vue.markForCheck();
      } catch {
        // Le tableau reste accessible même si son aperçu est indisponible.
      }
    }
  }

  modifier(geste = '') {
    // Une série de mouvements du même curseur correspond à une action.
    this.historique.splice(this.position + 1);
    if (geste && geste === this.dernierGeste) this.historique.pop();
    this.historique.push(this.copie());
    if (this.historique.length > 40) this.historique.shift();
    this.position = this.historique.length - 1;
    this.dernierGeste = geste;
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

  async telecharger(zone: HTMLElement, format: 'png' | 'pdf') {
    if (this.occupe()) return;
    this.occupe.set(true);
    this.message.set('Préparation du fichier…');
    try {
      const toile = this.theme.id === 'libre'
        ? await dessinerTableau(this.photos, zone.clientWidth, zone.clientHeight, this.annee, 2400)
        : await dessinerModele(zone.querySelector('svg')!,
            await Promise.all(this.photos.map(photo => this.preparerPhoto(photo))), 2400);
      let fichier = await new Promise<Blob>((resolve, reject) =>
        toile.toBlob(blob => blob ? resolve(blob) : reject(new Error('Export PNG impossible'))));
      if (format === 'pdf') {
        const { PDFDocument } = await import('pdf-lib');
        const pdf = await PDFDocument.create();
        const image = await pdf.embedPng(await fichier.arrayBuffer());
        const { width, height } = image.scale(842 / Math.max(image.width, image.height));
        pdf.addPage([width, height]).drawImage(image, { width, height });
        fichier = new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' });
      }
      const lien = document.createElement('a');
      lien.download = (this.nom.trim() || 'Visionboard') + '.' + format;
      lien.href = URL.createObjectURL(fichier);
      lien.click();
      setTimeout(() => URL.revokeObjectURL(lien.href), 60000);
      this.message.set('Téléchargement lancé.');
    } catch {
      this.message.set('Impossible de créer le fichier. Réessaie dans un instant.');
    } finally {
      this.occupe.set(false);
    }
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
      const projet = {
        id: this.id, titre: this.nom, photos, miniature, theme: this.theme.id, decor: this.decor,
        motifs: this.motifs, annee: this.annee || undefined
      };
      const tableau: Tableau = await api('tableau/enregistrer', projet);
      this.id = tableau.id;
      this.nom = tableau.titre;
      this.tableaux = [tableau, ...this.tableaux.filter(t => t.id !== tableau.id)];
      this.choisirPhotosAccueil(photos);
      this.recherche = '';
      this.dernierGeste = '';
      this.modifie = false;
      this.message.set('Tableau enregistré ✓');
    } catch (code) {
      this.message.set(code instanceof DOMException && code.name === 'QuotaExceededError' ? 'Stockage du navigateur plein. Libère de la place puis réessaie.' : code === 403 ? 'Ce modèle est désactivé pour les nouveaux tableaux. Contacte l’administration.' : code === 413 ? 'Tableau trop volumineux. Retire quelques photos puis réessaie.'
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
    this.modifier(propriete + (this.motifActif?.cle ?? this.photos.indexOf(photo)));
  }

  terminerDeplacement(photo: Photo) {
    // Glisser le papier de fond ne doit pas recouvrir toutes les photos.
    if (this.motifs.some(m => m === photo)) {
      this.selection = photo;
      this.modifier();
    } else {
      this.premierPlan(photo);
    }
  }

  premierPlan(photo: Photo) {
    this.selection = photo;
    if (photo !== this.decor) {
      photo.plan = Math.max(0, ...this.photos.map(p => p.plan ?? 0), ...this.motifs.map(m => m.plan ?? 0)) + 1;
    }
    this.modifier();
  }

  reinitialiser(photo: Photo) {
    const motif = this.motifs.find(m => m === photo);
    if (motif) {
      const dessin = this.dessinsTheme.find(d => d.cle === motif.cle)!;
      delete motif.police;
      Object.assign(motif, creerMotif(dessin, this.hauteur), { taille: 100, plan: 0 });
      this.modifier();
      return;
    }
    const cadre = photo.caseId === undefined ? null
      : cadrePour(disposition(this.theme.id), photo.caseId, this.hauteur);
    if (cadre) {
      photo.x = cadre.x / 6;
      photo.y = cadre.y * 100 / this.hauteur;
    } else if (photo === this.decor) {
      photo.x = 50;
      photo.y = 50;
    }
    photo.angle = 0;
    photo.taille = 100;
    photo.plan = 0;
    this.modifier();
  }

  annoncePosition = '';

  deplacerClavier(touche: KeyboardEvent, element: Photo) {
    if (touche.altKey || touche.ctrlKey || touche.metaKey || touche.defaultPrevented) return;
    if (this.cadreFixe(element) && !element.url) return;
    const pas = touche.shiftKey ? 5 : 1;
    const dx = touche.key === 'ArrowLeft' ? -pas : touche.key === 'ArrowRight' ? pas : 0;
    const dy = touche.key === 'ArrowUp' ? -pas : touche.key === 'ArrowDown' ? pas : 0;
    if (!dx && !dy) return;
    touche.preventDefault();
    const cadre = element.caseId === undefined ? null
      : cadrePour(disposition(this.theme.id), element.caseId, this.hauteur);
    element.x = Math.min(100 - (cadre?.largeur ?? 0) / 6, Math.max(0, element.x + dx));
    element.y = Math.min(100 - (cadre?.hauteur ?? 0) * 100 / this.hauteur, Math.max(0, element.y + dy));
    this.selection = element;
    this.annoncePosition = (element.nom || 'Case') + ' à ' + Math.round(element.x) + ' % de la gauche et '
      + Math.round(element.y) + ' % du haut.';
    this.modifier('position-' + (this.motifActif?.cle ?? this.photos.indexOf(element)));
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

  ajouterCase(enregistrerAction = true): Photo {
    const ids = new Set(this.photos.map(photo => photo.caseId));
    let caseId = 0;
    while (ids.has(caseId)) caseId++;
    const cadre = cadrePour(disposition(this.theme.id), caseId, this.hauteur);
    const photo = { caseId, nom: '', angle: 0, x: cadre.x / 6, y: cadre.y * 100 / this.hauteur };
    this.photos.push(photo);
    if (enregistrerAction) this.premierPlan(photo);
    return photo;
  }

  supprimerCase(photo: Photo) {
    if (!photo.type && photo.url && !confirm('Supprimer cette case et sa photo du tableau ?')) return;
    this.photos = this.photos.filter(p => p !== photo);
    this.selection = null;
    this.modifier();
  }

  retirerCasesVides() {
    this.photos = this.photos.filter(p => this.cadreFixe(p) || p.url || p.nom);
    this.selection = null;
    this.modifier();
  }

  get casesRetirables() {
    return this.casesVides.filter(p => !this.cadreFixe(p));
  }

  get casesVides() {
    return this.photos.filter(p => !p.url && !p.nom);
  }

  @ViewChild('demandeObjectifs') demandeObjectifs?: ElementRef<HTMLDialogElement>;
  imports: { nom: string; url: string; id: string; texte: string; cible?: Photo }[] = [];
  erreurImport = signal('');

  get echeance() { return this.annee || String(new Date().getFullYear()); }
  get objectifsComplets() { return this.imports.length && this.imports.every(item => item.texte.trim()); }
  objectifPhoto(photo: Photo) {
    return photo.objectifId ? this.profil()?.objectifs.find(o => o.id === photo.objectifId) : undefined;
  }

  ajouterPhotos(champ: HTMLInputElement) {
    const fichiers = Array.from(champ.files ?? []);
    champ.value = '';
    this.importer(fichiers);
  }

  associer(champ: HTMLInputElement, cible?: Photo) {
    const fichiers = Array.from(champ.files ?? []);
    champ.value = '';
    if (!fichiers.length) return;
    if (cible) return this.importer([fichiers[0]], [cible]);
    const cibles: Photo[] = [];
    const correspondants = fichiers.filter(fichier => {
      const photo = this.photos.find(p => !p.url && p.nom === fichier.name && !cibles.includes(p));
      if (!photo) return false;
      cibles.push(photo);
      return true;
    });
    if (correspondants.length) this.importer(correspondants, cibles);
    else this.message.set('Aucun nom correspondant. Sélectionne un emplacement pour remplacer sa photo.');
  }

  importer(fichiers: File[], cibles: Photo[] = []) {
    const dialogue = this.demandeObjectifs?.nativeElement;
    if (!dialogue || this.imports.length || !fichiers.length) return;
    if (fichiers.some(f => !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(f.type))) {
      this.message.set('Choisis des images JPEG, PNG, WebP, GIF ou AVIF.');
      return;
    }
    if (fichiers.length > 100) {
      this.message.set('La liste peut contenir 100 objectifs. Sélectionne moins de photos.');
      return;
    }
    this.erreurImport.set('');
    this.imports = fichiers.map((fichier, i) => ({
      nom: fichier.name, url: URL.createObjectURL(fichier), cible: cibles[i], id: crypto.randomUUID(), texte: ''
    }));
    this.vue.detectChanges();
    dialogue.showModal();
  }

  annulerImport() {
    for (const item of this.imports) URL.revokeObjectURL(item.url);
    this.imports = [];
    this.demandeObjectifs?.nativeElement.close();
  }

  async validerImport() {
    if (this.occupe() || !this.objectifsComplets) return;
    this.occupe.set(true);
    this.erreurImport.set('');
    try {
      const objectifs = this.imports.map(item => ({
        id: item.id, texte: item.texte.trim(), fait: false, annee: this.echeance
      }));
      for (const image of this.demandeObjectifs!.nativeElement.querySelectorAll('img')) {
        try { await image.decode(); }
        catch {
          this.erreurImport.set('Impossible de lire « ' + image.alt + ' ». Annule et choisis une autre image.');
          return;
        }
      }
      this.profil.set(await api('profil/objectifs', { objectifs }));
      const libres = this.casesVides;
      for (const item of this.imports) {
        let photo = item.cible;
        if (!photo && this.theme.id !== 'libre') photo = libres.shift() ?? this.ajouterCase(false);
        if (!photo) {
          const i = this.photos.length;
          photo = { nom: '', x: 5 + (i % 3) * 44, y: 8 + (i % 5) * 18, angle: 0 };
          this.photos.push(photo);
          this.selection = photo;
        }
        this.urls.add(item.url);
        photo.url = item.url;
        photo.nom = item.nom;
        photo.objectifId = item.id;
      }
      this.imports = [];
      this.demandeObjectifs?.nativeElement.close();
      this.modifier();
      this.message.set(objectifs.length === 1 ? 'Objectif ajouté dans « Mes objectifs ».' : 'Objectifs ajoutés dans « Mes objectifs ».');
    } catch (code) {
      this.erreurImport.set(code === 409
        ? 'La liste est limitée à 100 objectifs. Libère de la place dans « Mes objectifs » ou sélectionne moins de photos.'
        : 'Impossible d’enregistrer tes objectifs. Réessaie ou annule l’ajout.');
    } finally {
      this.occupe.set(false);
    }
  }

  libererPhotos() {
    for (const url of this.urls) URL.revokeObjectURL(url);
    this.urls.clear();
  }

  ngOnDestroy() {
    window.clearInterval(this.rappel);
    this.ferme = true;
    this.annulerImport();
    this.libererPhotos();
  }

  retirerPhoto(photo: Photo) {
    this.selection = null;
    if (this.theme.id === 'libre') {
      this.photos = this.photos.filter(element => element !== photo);
    } else {
      photo.nom = '';
      delete photo.url;
      delete photo.objectifId;
      if (this.cadreFixe(photo)) return this.reinitialiser(photo);
    }
    this.modifier();
  }
}
