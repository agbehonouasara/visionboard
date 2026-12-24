import { Messagerie } from './messagerie/messagerie';
import { api, cleSession, demo, nomSession, Session } from './api';
import { Component, ChangeDetectorRef, ViewChild, inject, signal } from '@angular/core';
import { Accueil } from './accueil/accueil';
import { Connexion } from './connexion/connexion';
import { User } from './user/user';
import { Admin } from './admin/admin';
import { Accessibilite } from './accessibilite';

@Component({
  selector: 'app-root',
  imports: [Accueil, Connexion, User, Admin, Messagerie, Accessibilite],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  demo = demo;
  aide = false;
  connexionDemandee = location.hash === '#admin';
  transitionTerminee = this.connexionDemandee;
  espace: 'user' | 'admin' | null = null;
  titre = 'Mon vision board';
  erreur = signal('');
  private vue = inject(ChangeDetectorRef);

  verification = signal(false);
  private rappel?: number;

  async ngOnInit() {
    if (!cleSession() || location.hash === '#admin') return;
    this.verification.set(true);
    await this.verifierSession();
    this.verification.set(false);
  }

  terminerAccueil() {
    this.transitionTerminee = true;
  }

  async verifierSession() {
    const cle = cleSession();
    try {
      const session: Session = await api('session');
      if (cle === cleSession() && !this.espace) this.connecter(session);
    } catch (code) {
      if (code === 401 && cle === cleSession()) {
        this.fermerEspace();
      }
    }
  }

  connecter(session: Session) {
    // Un contact régulier garde la session ouverte tant que l’onglet tourne.
    window.clearInterval(this.rappel);
    this.rappel = window.setInterval(() => this.verifierSession(), 10 * 60 * 1000);
    this.espace = session.role;
    this.titre = session.titre;
    this.vue.markForCheck();
  }

  @ViewChild(User) utilisateur?: User;

  async deconnecter() {
    if (this.utilisateur?.occupe()) return;
    if (this.utilisateur?.modifie && !confirm('Quitter sans enregistrer les modifications du tableau ?')) return;
    try {
      await api('deconnexion');
      this.fermerEspace();
    } catch {
      this.erreur.set('Déconnexion impossible. Vérifie le serveur et réessaie.');
    }
  }

  fermerEspace() {
    window.clearInterval(this.rappel);
    sessionStorage.removeItem(nomSession);
    this.aide = false;
    this.espace = null;
    this.connexionDemandee = true;
    this.transitionTerminee = true;
    this.erreur.set('');
    this.vue.markForCheck();
  }

  ngOnDestroy() {
    window.clearInterval(this.rappel);
  }

  async enregistrerTitre(titre: string) {
    try {
      const resultat = await api('titre', { titre });
      this.titre = resultat.titre;
      this.erreur.set('');
      this.vue.markForCheck();
    } catch (code) {
      this.erreur.set(code === 403 ? 'Session expirée. Reconnecte-toi.' : 'Enregistrement impossible.');
    }
  }
}
