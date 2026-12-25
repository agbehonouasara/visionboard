// Coordonnées en pixels dans les images originales. Deux coins pour une carte,
// ou une suite de points (x, y) pour suivre le contour d’un motif.
export interface Motif {
  nom: string;
  points: number[];
  ovale?: boolean;
}

export const collections: { id: number; nom: string; angle: number; motifs: Motif[] }[] = [
  { id: 48, nom: 'Rose & énergie', angle: -90, motifs: [
    { nom: 'Vinyle noir', points: [570, 88, 655, 169], ovale: true },
  ] },
  { id: 49, nom: 'Zèbre & pop', angle: -90, motifs: [
    { nom: 'Boule de billard 8', points: [482, 138, 598, 251], ovale: true },
    { nom: 'Created to create', points: [352, 208, 467, 210, 467, 327, 351, 326] },
    { nom: 'I am a magnet', points: [6, 132, 261, 117, 272, 277, 11, 291] },
    { nom: 'Œil bleu', points: [283, 335, 345, 397], ovale: true },
  ] },
  { id: 50, nom: 'Rouge & léopard', angle: -90, motifs: [
    { nom: '777', points: [486, 397, 541, 481] },
    { nom: 'God is with me', points: [544, 451, 705, 652] },
    { nom: 'I love you', points: [471, 36, 548, 183] },
    { nom: 'Peau de léopard', points: [617, 1105, 734, 1306] },
    { nom: 'Trust the process', points: [710, 536, 735, 736] },
    { nom: 'Who’s that girl', points: [455, 586, 541, 763] },
  ] },
  { id: 51, nom: 'Cacao & confiance', angle: -90, motifs: [
    { nom: 'God’s plan', points: [126, 433, 171, 620] },
    { nom: 'Lecture', points: [520, 461, 651, 592] },
    { nom: 'Silhouette au soleil', points: [479, 153, 675, 302] },
  ] },
  { id: 52, nom: 'Voyages & ciel', angle: 90, motifs: [
    { nom: 'Baleine bleue', points: [36, 718, 61, 695, 109, 682, 163, 685, 262, 650, 331, 600, 350, 612, 403, 595, 450, 595, 494, 615, 542, 623, 506, 645, 473, 619, 438, 618, 385, 647, 359, 699, 307, 740, 276, 755, 334, 773, 339, 786, 232, 777, 196, 786, 164, 843, 147, 853, 148, 812, 158, 782, 99, 763, 51, 740] },
    { nom: 'Big Ben Londres', points: [86, 1160, 153, 1151, 207, 1102, 262, 1095, 315, 1038, 367, 1008, 376, 1021, 532, 997, 560, 1019, 736, 1024, 736, 1308, 414, 1308, 345, 1285, 278, 1243, 211, 1218, 163, 1180] },
    { nom: 'Ciel et nuages', points: [1, 332, 111, 642] },
    { nom: 'Montre', points: [604, 905, 732, 939] },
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
    { nom: 'Isaiah 41', points: [533, 702, 732, 828] },
    { nom: 'Luke 1', points: [140, 981, 434, 1105] },
    { nom: 'Philippians 1', points: [137, 1108, 455, 1199] },
    { nom: 'Psalm 16', points: [96, 547, 317, 677] },
    { nom: 'Psalm 23', points: [0, 0, 273, 131] },
    { nom: 'Psalm 91', points: [270, 423, 466, 544] },
    { nom: 'Romans 8', points: [297, 1205, 451, 1304] },
    { nom: 'Trust God’s plan', points: [469, 342, 735, 531] },
  ] },
  { id: 56, nom: 'Vintage & kraft', angle: 0, motifs: [
    { nom: 'Cassette Psalms tracks', points: [446, 145, 481, 0, 736, 58, 736, 95, 699, 225, 444, 161] },
    { nom: 'Holy Spirit colombe', points: [221, 303, 394, 475], ovale: true },
    { nom: 'Miracle today', points: [0, 54, 299, 7, 305, 57, 0, 107] },
    { nom: 'Pray note', points: [261, 1170, 389, 1179, 383, 1308, 250, 1308] },
    { nom: 'Pray Romans', points: [32, 347, 208, 325, 215, 421, 35, 429] },
  ] },
];
