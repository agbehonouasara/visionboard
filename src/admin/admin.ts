import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { api } from '../api';
import { Messagerie } from '../messagerie/messagerie';
import { themes } from '../user/modele';

interface Utilisateur {
  email: string;
  nom: string;
  suspendu: boolean;
  erreur: boolean;
  tableaux: { titre: string; nombre: number }[];
}
interface Version { id: string; titre: string; date: number; nombre: number }
interface Media { id: string; nom: string; url: string }

@Component({
  selector: 'app-admin',
  imports: [Messagerie, DatePipe],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin {
  @Input() titre = '';
  @Output() titreModifie = new EventEmitter<string>();
  pages = ['Vue d’ensemble', 'Utilisateurs', 'Messagerie', 'Bibliothèque', 'Paramètres'];
  page = this.pages[0];
  filtre = '';
  recherche = '';
  utilisateurs = signal<Utilisateur[]>([]);
  selection = signal<Utilisateur | null>(null);
  versions = signal<Version[]>([]);
  demandes = signal(0);
  signalements = signal(0);
  medias = signal<Media[]>([]);
  masques = signal<string[]>([]);
  modeles = themes.slice(1);
  info = signal('');
  occupe = signal(false);

  get resultats() {
    const texte = this.recherche.trim().toLowerCase();
    return this.utilisateurs().filter(u => (u.nom + ' ' + u.email).toLowerCase().includes(texte));
  }

  get total() { return this.utilisateurs().reduce((n, u) => n + u.tableaux.length, 0); }
  get suspendus() { return this.utilisateurs().filter(u => u.suspendu).length; }
  get photos() {
    return this.utilisateurs().flatMap(u => u.tableaux).reduce((n, t) => n + t.nombre, 0);
  }

  ngOnInit() { this.actualiser(); }

  aller(page: string, filtre = '') {
    this.page = page;
    this.filtre = filtre;
    this.selection.set(null);
    this.info.set('');
    if (page === 'Bibliothèque') this.bibliotheque();
    if (page !== 'Messagerie') this.actualiser();
  }

  async actualiser() {
    try {
      const vue = await api('admin/vue');
      this.utilisateurs.set(vue.utilisateurs);
      this.demandes.set(vue.demandes);
      this.signalements.set(vue.signalements);
    } catch { this.info.set('Impossible de charger les comptes.'); }
  }

  async consulter(email: string) {
    this.page = 'Utilisateurs';
    this.recherche = '';
    this.versions.set([]);
    this.selection.set(null);
    this.occupe.set(true);
    try {
      await this.actualiser();
      const utilisateur = this.utilisateurs().find(u => u.email === email);
      if (!utilisateur) throw new Error();
      const liste = await api('admin/versions', { email });
      this.selection.set(utilisateur);
      this.versions.set(liste);
    } catch { this.info.set('Compte ou historique indisponible.'); }
    finally { this.occupe.set(false); }
  }

  async modifier(u: Utilisateur, nom: string, suspendu: boolean) {
    if (suspendu && !u.suspendu && !confirm('Suspendre ce compte et fermer ses sessions ?')) return;
    this.occupe.set(true);
    try {
      await api('admin/utilisateur', { email: u.email, nom, suspendu });
      await this.consulter(u.email);
      this.info.set('Compte mis à jour.');
    } catch { this.info.set('Modification impossible.'); }
    finally { this.occupe.set(false); }
  }

  async restaurer(u: Utilisateur, version: Version) {
    if (!confirm('Restaurer une copie de « ' + version.titre + ' » pour ' + u.email + ' ?')) return;
    this.occupe.set(true);
    try {
      const copie = await api('admin/restaurer', { email: u.email, id: version.id });
      await this.consulter(u.email);
      this.info.set('Copie restaurée dans le compte de ' + u.email + ' · ' + copie.titre);
    } catch { this.info.set('Restauration impossible. Aucun tableau existant n’a été remplacé.'); }
    finally { this.occupe.set(false); }
  }

  async bibliotheque() {
    try {
      const contenu = await api('bibliotheque');
      this.medias.set(contenu.medias);
      this.masques.set(contenu.masques);
    } catch { this.info.set('Bibliothèque indisponible.'); }
  }

  async changerBibliotheque(action: string, donnees: object) {
    this.occupe.set(true);
    try {
      await api('admin/' + action, donnees);
      await this.bibliotheque();
      this.info.set('Bibliothèque mise à jour.');
    } catch { this.info.set('Impossible de mettre à jour la bibliothèque.'); }
    finally { this.occupe.set(false); }
  }

  ajouter(champ: HTMLInputElement) {
    const fichier = champ.files?.[0];
    champ.value = '';
    if (!fichier) return;
    if (fichier.size > 2 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(fichier.type)) {
      this.info.set('Choisis une image PNG, JPEG ou WebP de 2 Mo maximum.');
      return;
    }
    const lecteur = new FileReader();
    lecteur.onload = () => this.changerBibliotheque('media', { nom: fichier.name, url: lecteur.result });
    lecteur.readAsDataURL(fichier);
  }

  retirer(media: Media) {
    if (confirm('Retirer cette image de la bibliothèque partagée ?')) {
      this.changerBibliotheque('media', { id: media.id });
    }
  }

  appliquerTitre(champ: HTMLInputElement) {
    if (champ.value.trim()) this.titreModifie.emit(champ.value.trim());
  }
}
