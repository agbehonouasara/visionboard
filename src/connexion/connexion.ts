import { Component, EventEmitter, Output, signal } from '@angular/core';
import { api, Session } from '../api';

@Component({
  selector: 'app-connexion',
  templateUrl: './connexion.html',
  styleUrl: './connexion.css'
})
export class Connexion {
  @Output() connexionReussie = new EventEmitter<Session>();
  // Chaque autocollant traverse le volet à son propre rythme.
  autocollants = [
    'noeud', 'vinyle', 'coeur', 'camera', 'fleurs',
    'boule', 'ticket', 'etoile', 'album', 'lettre',
    'huit', 'bisou', 'clap', 'ourson', 'souvenirs',
    'love', 'retro', 'cerise', 'guitare', 'roses',
    'duo', 'sucette', 'doree', 'disque', 'noire',
    'exit', 'moments', 'casque', 'timbre', 'concert',
    'gateau', 'reflex', 'disco', 'etoile-rose', 'etoile-rouge',
    'son', 'herbier', 'peluches', 'memories', 'pictures',
    'levres', 'argentique', 'forever', 'besties', 'amour',
    'personne', 'you', 'truly', 'whole', 'heart',
    'journal', 'journal-bis', 'journal-mini', 'musique', 'notes',
    'bonheur', 'bouquet', 'couple', 'vertical', 'grand-ticket',
    'lunettes', 'definition', 'citation', 'courrier', 'bisous',
    'texte', 'ruban', 'mini', 'cadre', 'amitie',
    'lettres', 'etoile-mini', 'etoile-bis', 'etoile-petite', 'etoile-bas'
  ];
  studio = location.hash === '#admin';
  activation = false;
  inscription = false;

  changerEspace() {
    this.studio = !this.studio;
    history.replaceState(null, '', location.pathname + (this.studio ? '#admin' : ''));
    this.activation = false;
    this.inscription = false;
    this.erreur = '';
    this.message = '';
    this.afficherMotDePasse = false;
  }

  erreur = '';
  message = '';
  afficherMotDePasse = false;

  changerMode() {
    if (this.studio) this.activation = !this.activation;
    else this.inscription = !this.inscription;
    this.afficherMotDePasse = false;
    this.erreur = '';
    this.message = '';
  }

  enCours = signal(false);

  async envoyer(email: string, champ: HTMLInputElement, code: string) {
    if (this.enCours()) return;
    this.enCours.set(true);
    this.erreur = '';
    this.message = '';
    const donnees = { email: email.trim(), motDePasse: champ.value, studio: this.studio,
      code: this.activation ? code.trim() : undefined };
    try {
      if (this.inscription) {
        await api('inscription', donnees);
        this.changerMode();
        this.message = 'Si cette adresse était disponible, ton compte est créé. Tu peux te connecter.';
      } else {
        const session: Session = await api(this.activation ? 'activation' : 'connexion', donnees);
        if (location.hash === '#admin') history.replaceState(null, '', location.pathname);
        this.connexionReussie.emit(session);
      }
      champ.value = '';
    } catch (code) {
      if (code === 401) this.erreur = 'Adresse ou mot de passe incorrect.';
      else if (code === 403) this.erreur = this.activation ? 'Code invalide, expiré ou déjà utilisé.'
        : this.studio ? 'Accès réservé aux comptes administrateurs.'
        : this.inscription ? 'Adresse réservée. Choisis une autre adresse.' : 'Compte suspendu. Contacte l’administration.';
      else if (code === 404 && this.activation) this.erreur = 'Relance le serveur avec npm start pour activer le Studio.';
      else if (code === 429) this.erreur = 'Trop de tentatives. Réessaie dans une minute.';
      else if (code === 400) this.erreur = 'Vérifie ton adresse et la longueur du mot de passe.';
      else this.erreur = 'Serveur indisponible. Réessaie dans un instant.';
    } finally {
      this.enCours.set(false);
    }
  }
}
