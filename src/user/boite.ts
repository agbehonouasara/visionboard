// Les tracés suivent les bords intérieurs des cadres dans boite.png (1137 × 1383).
// Les marges blanches de la capture restent hors du tableau.
export const echelleBoite = 600 / 1116;
export const hauteurBoite = 1383 * echelleBoite;
export const repereBoite = 'scale(' + echelleBoite + ') translate(-6 0)';

function cadre(cx: number, cy: number, largeur: number, hauteur: number, angle: number, contour: string) {
  return {
    x: (cx - largeur / 2 - 6) * echelleBoite,
    y: (cy - hauteur / 2) * echelleBoite,
    largeur: largeur * echelleBoite, hauteur: hauteur * echelleBoite, angle, contour
  };
}

export const cadresBoite = [
  // Les découpes évitent la fleur et les lunettes au premier plan.
  cadre(422, 531, 207, 183, 0,
    'M324 445 L523 446 L521 617 H495 Q449 601 411 618 H321 V604 Q337 584 355 589 Q347 570 322 566 Z'),
  cadre(606, 366, 140, 136, 6.5,
    'M546 293 L680 308 L665 438 L531 423 Z'),
  cadre(598, 512, 132, 145, 5.5,
    'M544 439 L659 450 L652 556 Q639 560 634 585 L538 575 Z'),
  // Polaroid partiellement recouvert par le macaron, la cassette et le boîtier.
  cadre(483, 945, 230, 222, 3.5,
    'M380 832 L600 845 L596 901 Q576 930 594 950 L592 985 Q571 984 572 996 L577 1057 L495 1052 Q398 1022 391 1046 L367 1044 Z'),
  cadre(816, 930, 196, 279, 12.5,
    'M754 778 L937 819 L878 1083 L694 1041 Z'),
  // Les deux médaillons gardent leur monture métallique.
  cadre(709, 591, 119, 124, 0,
    'M755 645 C711 651 650 625 653 592 Q655 569 696 574 C702 560 704 531 727 536 C760 542 771 606 755 645 Z'),
  cadre(835, 555, 117, 121, 0,
    'M842 610 C805 595 779 555 781 529 Q784 496 831 518 C884 462 922 533 842 610 Z')
];
