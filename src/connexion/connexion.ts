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
  inscription = false;

  changerEspace() {
    this.studio = !this.studio;
    history.replaceState(null, '', location.pathname + (this.studio ? '#admin' : ''));
    this.inscription = false;
    this.erreur = '';
    this.message = '';
    this.afficherMotDePasse = false;
  }

  erreur = '';
  message = '';
  afficherMotDePasse = false;

  changerMode() {
    this.inscription = !this.inscription;
    this.afficherMotDePasse = false;
    this.erreur = '';
    this.message = '';
  }

  enCours = signal(false);

  async envoyer(email: string, champ: HTMLInputElement, code: string) {
    if (this.enCours()) return;
    if (this.studio && !/^[A-Za-z0-9_-]{5,7}$/.test(code.trim())) {
      this.erreur = 'Le code doit contenir 5 à 7 caractères parmi les lettres non accentuées, chiffres, tirets et tirets bas.';
      return;
    }
    this.enCours.set(true);
    this.erreur = '';
    this.message = '';
    const donnees = this.studio ? { code: code.trim() } : { email: email.trim(), motDePasse: champ.value };
    try {
      if (this.inscription) {
        await api('inscription', donnees);
        this.changerMode();
        this.message = 'Si cette adresse était disponible, ton compte est créé. Tu peux te connecter.';
      } else {
        const session: Session = await api(this.studio ? 'activation' : 'connexion', donnees);
        if (location.hash === '#admin') history.replaceState(null, '', location.pathname);
        this.connexionReussie.emit(session);
      }
      champ.value = '';
    } catch (code) {
      if (code === 401) this.erreur = 'Adresse ou mot de passe incorrect.';
      else if (code === 403) this.erreur = this.studio ? 'Code incorrect ou expiré. Vérifie le fichier activation-admin.txt.'
        : this.inscription ? 'Adresse réservée. Choisis une autre adresse.' : 'Compte suspendu. Contacte l’administration.';
      else if (code === 404 && this.studio) this.erreur = 'Relance le serveur avec npm start pour activer le Studio.';
      else if (code === 429) this.erreur = 'Trop de tentatives. Réessaie dans une minute.';
      else if (code === 400) this.erreur = this.studio ? 'Redémarre le serveur avec npm start.' : 'Vérifie ton adresse et la longueur du mot de passe.';
      else this.erreur = 'Serveur indisponible. Réessaie dans un instant.';
    } finally {
      this.enCours.set(false);
    }
  }
}
