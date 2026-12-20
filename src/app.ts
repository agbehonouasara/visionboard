import { Component } from '@angular/core';
import { Accueil } from './accueil/accueil';
import { Connexion } from './connexion/connexion';
import { User } from './user/user';
import { Admin } from './admin/admin';

@Component({
  selector: 'app-root',
  imports: [Accueil, Connexion, User, Admin],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  connexionDemandee = false;
  transitionTerminee = false;
  espace: 'user' | 'admin' | null = null;
  titre = 'Mon vision board';
}
