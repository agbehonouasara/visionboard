// Même famille pour les textes SVG du décor et les calques dessinés sur canvas.
export const polices = [
  { id: 'georgia', nom: 'Georgia', famille: 'Georgia, serif' },
  { id: 'arial', nom: 'Arial', famille: 'Arial, sans-serif' },
  { id: 'manuscrite', nom: 'Manuscrite', famille: 'Segoe Print, Bradley Hand, Comic Sans MS, cursive' },
  { id: 'signature', nom: 'Signature', famille: 'Brush Script MT, Segoe Script, Apple Chancery, cursive' },
  { id: 'impact', nom: 'Impact', famille: 'Impact, Haettenschweiler, Arial Black, fantasy' },
  { id: 'courier', nom: 'Machine à écrire', famille: 'Courier New, monospace' },
  { id: 'times', nom: 'Times New Roman', famille: 'Times New Roman, Times, serif' },
  { id: 'verdana', nom: 'Verdana', famille: 'Verdana, Geneva, sans-serif' }
];

export function famillePolice(id?: string) {
  return polices.find(police => police.id === id)?.famille;
}
