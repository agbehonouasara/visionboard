import { Component } from '@angular/core';
import { Connexion } from './connexion/connexion';
import { User } from './user/user';
import { Admin } from './admin/admin';

@Component({
  selector: 'app-root',
  imports: [Connexion, User, Admin],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  espace: 'user' | 'admin' | null = null;
  titre = 'Mon vision board';
}
