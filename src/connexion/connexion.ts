import { Component, EventEmitter, Output } from '@angular/core';

// Ces profils fictifs restent en mémoire jusqu’au rechargement de la page.
const utilisateurs = ['user@example.com'];

@Component({
  selector: 'app-connexion',
  templateUrl: './connexion.html',
  styleUrl: './connexion.css'
})
export class Connexion {
  @Output() connexionReussie = new EventEmitter<'user' | 'admin'>();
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
  inscription = false;
  erreur = '';
  message = '';
  afficherMotDePasse = false;

  changerMode() {
    this.inscription = !this.inscription;
    this.afficherMotDePasse = false;
    this.erreur = '';
    this.message = '';
  }

  inscrire(email: string) {
    const adresse = email.trim().toLowerCase();
    if (adresse === 'admin@example.com' || utilisateurs.includes(adresse)) {
      this.erreur = 'Cette adresse est déjà utilisée. Essaie de te connecter.';
      return;
    }

    utilisateurs.push(adresse);
    this.changerMode();
    this.message = 'Profil créé ! Connecte-toi avec le mot de passe demo.';
  }

  seConnecter(email: string, motDePasse: string) {
    const adresse = email.trim().toLowerCase();
    if (utilisateurs.includes(adresse) && motDePasse === 'demo') {
      this.connexionReussie.emit('user');
    } else if (adresse === 'admin@example.com' && motDePasse === 'demo') {
      this.connexionReussie.emit('admin');
    } else {
      this.erreur = 'Adresse e-mail ou mot de passe incorrect.';
    }
  }
}
