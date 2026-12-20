import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-connexion',
  templateUrl: './connexion.html',
  styleUrl: './connexion.css'
})
export class Connexion {
  @Output() connexionReussie = new EventEmitter<'user' | 'admin'>();
  erreur = '';
  afficherMotDePasse = false;

  seConnecter(email: string, motDePasse: string) {
    const adresse = email.trim().toLowerCase();

    // Démonstration locale uniquement. Les comptes sont fictifs.
    if (adresse === 'user@example.com' && motDePasse === 'demo') {
      this.connexionReussie.emit('user');
    } else if (adresse === 'admin@example.com' && motDePasse === 'demo') {
      this.connexionReussie.emit('admin');
    } else {
      this.erreur = 'Adresse e-mail ou mot de passe incorrect.';
    }
  }
}
