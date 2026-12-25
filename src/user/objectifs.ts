import { Component, EventEmitter, Input, Output, signal } from '@angular/core';

export interface Objectif {
  texte: string;
  fait: boolean;
  annee?: string;
  id?: string;
  faitLe?: string;
}

const deux = (n: number) => String(n).padStart(2, '0');
const dateLocale = (date: Date) => [date.getFullYear(), deux(date.getMonth()+1), deux(date.getDate())].join('-');

// Compter les dates civiles, sans perdre ou gagner un jour au changement d'heure.
export function bilanAnnuel(annee: number, date: Date) {
  const debut = Date.UTC(annee, 0, 1);
  const fin = Date.UTC(annee + 1, 0, 1);
  const jour = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const total = (fin - debut) / 86400000;
  const restants = Math.max(0, Math.min(total, (fin - jour) / 86400000));
  return { total, restants, ecoules: total - restants };
}

@Component({
  selector: 'app-objectifs',
  templateUrl: './objectifs.html',
  styleUrl: './objectifs.css'
})
export class Objectifs {
  @Input({ required: true }) objectifs!: Objectif[];
  @Input() bilan = false;
  @Input() tableaux: { annee?: string }[] = [];
  @Input() occupe = false;
  @Input() statut = '';
  @Output() changement = new EventEmitter<Objectif[]>();
  @Output() basculer = new EventEmitter<void>();
  readonly maintenant = signal(new Date());
  readonly mois = Array.from({length: 12}, (_, i) =>
    new Date(2024, i, 1).toLocaleString('fr-FR', {month:'long'}));
  filtre = 'Tous';
  annee!: number;
  numeroMois = 0;
  private minuteur?: number;

  ngOnInit() {
    const courante = this.maintenant().getFullYear();
    const annees = this.objectifs.map(o => Number(o.annee ?? courante));
    this.choisirAnnee(annees.sort((a,b) => Math.abs(a-courante)-Math.abs(b-courante))[0] ?? courante);
    this.minuteur = window.setInterval(() => this.maintenant.set(new Date()), 1000);
  }

  ngOnDestroy() { window.clearInterval(this.minuteur); }

  choisirAnnee(annee: number) {
    this.annee = annee;
    this.numeroMois = annee === this.courante ? this.maintenant().getMonth() : annee < this.courante ? 11 : 0;
    this.filtre = 'Tous';
  }

  get courante() { return this.maintenant().getFullYear(); }
  get annees() {
    return [...new Set([this.courante-1, this.courante, this.courante+1, this.annee,
      ...this.tableaux.map(t => Number(t.annee)).filter(Boolean),
      ...this.objectifs.map(o => Number(o.annee ?? this.courante))])].sort((a,b) => a-b);
  }
  get liste() { return this.objectifs.filter(o => Number(o.annee ?? this.courante) === this.annee); }
  get faits() { return this.liste.filter(o => o.fait).length; }
  get pourcentage() { return Math.round(100 * this.faits / (this.liste.length || 1)); }
  get visibles() {
    return this.liste.filter(o => this.filtre === 'Tous' || o.fait === (this.filtre === 'Réalisés'));
  }
  get temps() { return bilanAnnuel(this.annee, this.maintenant()); }
  get horloge() {
    const d = this.maintenant();
    return [23-d.getHours(), 59-d.getMinutes(), 59-d.getSeconds()].map(deux).join(' : ');
  }
  get calendrier() {
    const premier = new Date(this.annee, this.numeroMois, 1);
    const decalage = (premier.getDay() + 6) % 7;
    const longueur = new Date(this.annee, this.numeroMois+1, 0).getDate();
    const dates = new Set(this.liste.map(o => o.faitLe));
    return Array.from({length: longueur}, (_, i) => {
      const date = dateLocale(new Date(this.annee, this.numeroMois, i+1));
      return { jour: i+1, colonne: i ? null : decalage+1, aujourd: date === dateLocale(this.maintenant()), reussi: dates.has(date) };
    });
  }
  get victoires() {
    return this.liste.filter(o => o.faitLe?.startsWith(this.annee + '-' + deux(this.numeroMois+1) + '-'))
      .sort((a,b) => b.faitLe!.localeCompare(a.faitLe!));
  }

  cocher(but: Objectif, event: Event) {
    // Seule la confirmation de sauvegarde change la case.
    (event.target as HTMLInputElement).checked = but.fait;
    const modifie = { ...but, fait: !but.fait, faitLe: but.fait ? undefined : dateLocale(this.maintenant()) };
    this.changement.emit(this.objectifs.map(o => o === but ? modifie : o));
  }
  retirer(but: Objectif) {
    this.changement.emit(this.objectifs.filter(o => o !== but));
  }
  ajouter(champ: HTMLInputElement) {
    const texte = champ.value.trim();
    if (!texte || this.occupe || this.objectifs.length >= 100) return;
    this.changement.emit([...this.objectifs, { id: crypto.randomUUID(), texte, fait: false, annee: String(this.annee) }]);
    champ.value = '';
    this.filtre = 'Tous';
  }
}

