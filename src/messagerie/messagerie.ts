import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { api } from '../api';

interface Demande {
  id: string;
  sujet: string;
  email: string;
  resolu: boolean;
  messages: { auteur: string; texte: string; date: number }[];
}

@Component({
  selector: 'app-messagerie',
  imports: [DatePipe],
  templateUrl: './messagerie.html',
  styleUrl: './messagerie.css'
})
export class Messagerie {
  @Input() admin = false;
  @Input() filtre = '';
  @Output() consulter = new EventEmitter<string>();
  fils = signal<Demande[]>([]);
  envoi = signal(false);
  info = signal('');
  erreur = signal('');
  private rappel?: number;
  private numero = 0;

  get visibles() {
    return this.fils().filter(f => !this.filtre ||
      (this.filtre === 'ouverts' ? !f.resolu : f.sujet === this.filtre));
  }

  ngOnInit() {
    this.actualiser();
    this.rappel = window.setInterval(() => this.actualiser(), 15000);
  }

  ngOnDestroy() { window.clearInterval(this.rappel); }

  async actualiser() {
    const n = ++this.numero;
    try {
      const demandes = await api('messages');
      if (n === this.numero) {
        this.fils.set(demandes);
        this.erreur.set('');
      }
    } catch { this.erreur.set('Impossible de charger les messages.'); }
  }

  async envoyer(champ: HTMLTextAreaElement, sujet?: string, id?: string) {
    if (!champ.value.trim() || this.envoi()) return;
    this.envoi.set(true);
    this.info.set('');
    try {
      await api('messages/envoyer', { texte: champ.value, sujet, id });
      champ.value = '';
      this.info.set('Message envoyé.');
      await this.actualiser();
    } catch { this.erreur.set('Envoi impossible. Vérifie ta connexion et réessaie.'); }
    finally { this.envoi.set(false); }
  }

  async statut(fil: Demande) {
    try {
      await api('messages/statut', { id: fil.id, resolu: !fil.resolu });
      await this.actualiser();
    } catch { this.erreur.set('Impossible de modifier le statut.'); }
  }
}
