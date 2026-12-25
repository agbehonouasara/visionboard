// Coordonnées en pixels dans les images originales. Deux coins pour une carte,
// ou une suite de points (x, y) pour suivre le contour d’un motif.
export interface Motif {
  nom: string;
  points: number[];
  ovale?: boolean;
}

export const collections: { id: number; nom: string; angle: number; motifs: Motif[] }[] = [
  { id: 49, nom: 'Zèbre & pop', angle: -90, motifs: [
    { nom: 'I am a magnet', points: [6, 132, 261, 117, 272, 277, 11, 291] },
  ] },
  { id: 50, nom: 'Rouge & léopard', angle: -90, motifs: [
    { nom: 'Peau de léopard', points: [617, 1105, 734, 1306] },
    { nom: 'Trust the process', points: [710, 536, 735, 736] },
  ] },
  { id: 51, nom: 'Cacao & confiance', angle: -90, motifs: [
    { nom: 'God’s plan', points: [126, 433, 171, 620] },
  ] },
  { id: 53, nom: 'Bleu pastel', angle: 0, motifs: [
    { nom: 'Mer au coucher du soleil', points: [0, 893, 388, 1307] },
  ] },
  { id: 54, nom: 'Foi & fleurs', angle: 0, motifs: [
    { nom: 'I will not fear', points: [73, 642, 327, 679, 340, 722, 87, 710, 68, 680] },
  ] },
  { id: 55, nom: 'Versets papier', angle: 0, motifs: [
    { nom: 'Child of God', points: [321, 547, 509, 724] },
    { nom: 'Corinthians 7', points: [0, 876, 129, 1167] },
    { nom: 'Exodus 15', points: [468, 1, 723, 338] },
    { nom: 'God called you worthy', points: [439, 1004, 647, 1093] },
    { nom: 'God is within her', points: [513, 540, 732, 697] },
    { nom: 'God put that dream', points: [204, 234, 464, 419] },
    { nom: 'God’s timing', points: [650, 836, 735, 1137] },
    { nom: 'Luke 1', points: [140, 981, 434, 1105] },
    { nom: 'Philippians 1', points: [137, 1108, 455, 1199] },
    { nom: 'Psalm 16', points: [96, 547, 317, 677] },
    { nom: 'Psalm 23', points: [0, 0, 273, 131] },
    { nom: 'Trust God’s plan', points: [469, 342, 735, 531] },
  ] },
  { id: 56, nom: 'Vintage & kraft', angle: 0, motifs: [
    { nom: 'Cassette Psalms tracks', points: [446, 145, 481, 0, 736, 58, 736, 95, 699, 225, 444, 161] },
    { nom: 'Holy Spirit colombe', points: [221, 303, 394, 475], ovale: true },
    { nom: 'Miracle today', points: [0, 54, 299, 7, 305, 57, 0, 107] },
    { nom: 'Pray Romans', points: [32, 347, 208, 325, 215, 421, 35, 429] },
  ] },
];
