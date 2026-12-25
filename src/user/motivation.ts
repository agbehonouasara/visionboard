import { Component, HostListener, signal } from '@angular/core';

const autocollants = [
  'noeud', 'vinyle', 'fleurs', 'bisou', 'etoile', 'coeur', 'ourson',
  'boule', 'clap', 'casque', 'doree', 'timbre', 'etoile-rose', 'courrier',
];

const messages = [
  'Commence par le petit pas que tu peux faire aujourd’hui.',
  'Tu peux être fière du chemin parcouru, même à mi-chemin.',
  'Dix minutes pour ton rêve, ça compte aussi.',
  'Ose envoyer ce message que tu gardes en brouillon.',
  'Tu as le droit de recommencer autant de fois que tu veux.',
  'Imagine ta joie au moment de cocher cette case.',
  'Aujourd’hui, fais une chose pour la personne que tu veux devenir.',
  'Accorde-toi la même patience qu’à ta meilleure amie.',
  'Quel petit geste rendrait demain plus facile ?',
  'Tu as déjà surmonté des journées qui te semblaient impossibles.',
  'Laisse une place dans ton agenda pour ce qui te fait sourire.',
  'Ton rythme t’appartient. Garde le cap.',
  'Un premier essai imparfait peut t’ouvrir une porte.',
  'Pense à une victoire de la semaine et savoure-la.',
  'Demander un coup de main, c’est aussi avancer.',
  'Choisis une seule priorité et offre-lui toute ton attention.',
  'Un jour de repos ne gomme aucun de tes progrès.',
  'Fais aujourd’hui le premier pas que tu repousses à lundi.',
  'Tu peux avoir le trac et te lancer quand même.',
  'Regarde ce que tu sais faire aujourd’hui et que tu apprenais hier.',
  'Note une idée qui te donne envie de te lever demain.',
  'Tu mérites de célébrer aussi les petites étapes.',
  'Essaie une nouvelle façon de faire. Tu as le droit de changer de plan.',
  'La confiance vient aussi en chemin. Ose le premier pas.',
  'Une page, un appel, une candidature… Commence où tu peux.',
  'Quelle promesse aimerais-tu te tenir cette semaine ?',
  'Offre-toi cinq minutes pour te rappeler pourquoi tu as commencé.',
  'Tes efforts comptent, même quand personne ne les voit.',
  'Ton prochain chapitre peut commencer par une petite décision.',
  'Prends le temps de voir tout ce que tu as déjà construit.',
  'Il reste de belles choses à essayer. Choisis-en une.',
];

@Component({
  selector: 'app-motivation',
  styleUrl: './motivation.css',
  template: `
    <aside aria-label="Motivation du jour">
      <b>Le mot du jour</b>
      <p>{{ message() }}</p>
      <svg aria-hidden="true" width="56" height="32" viewBox="0 0 56 32">
        <path d="M22 28C14 21 3 12 9 6Q15 0 22 14C28 -3 47 0 37 15Q32 22 19 29M4 28Q31 22 52 24"
              fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </aside>
    <span class="autocollant" aria-hidden="true"><i [class]="autocollant()"></i></span>
  `
})
export class Motivation {
  readonly message = signal('');
  readonly autocollant = signal('');
  private minuterie?: number;

  ngOnInit() { this.actualiser(); }

  @HostListener('document:visibilitychange')
  actualiser() {
    const date = new Date();
    const an = date.getFullYear(), mois = date.getMonth(), jour = date.getDate();
    // Utiliser la date locale, même quand la journée dure 23 ou 25 heures.
    const index = Date.UTC(an, mois, jour) / 86400000;
    this.message.set(messages[index % messages.length]);
    this.autocollant.set(autocollants[index % autocollants.length]);
    window.clearTimeout(this.minuterie);
    const minuit = new Date(an, mois, jour + 1);
    this.minuterie = window.setTimeout(() => this.actualiser(), minuit.getTime() - date.getTime());
  }

  ngOnDestroy() { window.clearTimeout(this.minuterie); }
}
