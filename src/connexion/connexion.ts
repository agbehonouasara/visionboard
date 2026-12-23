import { Component, EventEmitter, Output, signal } from '@angular/core';
import { api, demo, Session } from '../api';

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
  demo = demo;
  prenom = '';
  studio = location.hash === '#admin';
  inscription = false;
  etape: 'adresse' | 'code' | 'passe' = 'adresse';
  adresse = '';
  codeMail = '';
  private demande = '';
  private preuve = '';

  recommencer() {
    this.etape = 'adresse';
    this.adresse = this.codeMail = this.demande = this.preuve = '';
    this.erreur = this.message = '';
    this.afficherMotDePasse = false;
  }

  changerEspace() {
    this.recommencer();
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
    this.recommencer();
    this.inscription = !this.inscription;
    this.afficherMotDePasse = false;
    this.erreur = '';
    this.message = '';
  }

  enCours = signal(false);

  async envoyer(email: string, champ: HTMLInputElement, code: string, renvoi = false) {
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
        if (demo) {
          await api('inscription', { ...donnees, nom: this.prenom.trim() });
          this.prenom = '';
        } else if (this.etape === 'adresse' || renvoi) {
          const adresse = renvoi ? this.adresse : email.trim();
          const resultat = await api('inscription/code', { email: adresse });
          this.demande = resultat.demande;
          this.adresse = adresse;
          this.codeMail = '';
          this.etape = 'code';
          this.message = resultat.codesLocaux
            ? 'Ouvre .visionboard-local/codes.json et utilise le code associé à ton adresse.'
            : 'Consulte ta boîte mail et tes courriers indésirables.';
          return;
        } else if (this.etape === 'code') {
          const resultat = await api('inscription/verifier', {
            email: this.adresse, demande: this.demande, code: this.codeMail
          });
          this.preuve = resultat.preuve;
          this.codeMail = '';
          champ.value = '';
          this.etape = 'passe';
          return;
        }
        if (!demo) await api('inscription', { email: this.adresse, preuve: this.preuve, motDePasse: champ.value });
        this.changerMode();
        this.message = 'Ton compte est créé. Tu peux te connecter.';
      } else {
        const session: Session = await api(this.studio ? 'activation' : 'connexion', donnees);
        if (location.hash === '#admin') history.replaceState(null, '', location.pathname);
        this.connexionReussie.emit(session);
      }
      champ.value = '';
    } catch (code) {
      if (code === 409) this.erreur = 'Cette adresse est déjà utilisée dans ce navigateur.';
      else if (demo && this.studio && code === 403) this.erreur = 'Code de démonstration incorrect.';
      else if (code === 401) this.erreur = 'Adresse ou mot de passe incorrect.';
      else if (code === 403 && this.etape === 'code') this.erreur = 'Code incorrect, expiré ou bloqué après trois essais. Tu peux demander un nouveau code.';
      else if (code === 403 && this.etape === 'passe') {
        this.recommencer();
        champ.value = '';
        this.erreur = 'Vérification expirée. Demande un nouveau code.';
      }
      else if (code === 403) this.erreur = this.studio ? 'Code incorrect ou expiré. Vérifie le fichier activation-admin.txt.'
        : this.inscription ? 'Adresse réservée. Choisis une autre adresse.' : 'Compte suspendu. Contacte l’administration.';
      else if (code === 404 && this.studio) this.erreur = 'Relance le serveur avec npm start pour activer le Studio.';
      else if (code === 429) this.erreur = this.inscription ? 'Patiente une minute entre deux envois. Maximum trois envois en 20 minutes.' : 'Trop de tentatives. Réessaie dans une minute.';
      else if (code === 502) this.erreur = 'Envoi du mail indisponible. Réessaie plus tard ou contacte l’administration.';
      else if (code === 503) this.erreur = 'Beaucoup de connexions en cours. Réessaie dans quelques instants.';
      else if (code === 400) this.erreur = this.studio ? 'Redémarre le serveur avec npm start.' : 'Vérifie ton adresse et la longueur du mot de passe.';
      else if (demo) this.erreur = 'Stockage local indisponible. Vérifie les autorisations du navigateur.';
      else this.erreur = 'Serveur indisponible. Réessaie dans un instant.';
    } finally {
      this.enCours.set(false);
    }
  }
}
