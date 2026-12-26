import type { Dessin } from './decors';

// Les coordonnées des photos sont celles des JPEG, après rotation si nécessaire.
// Chaque rangée donne sa hauteur puis les coins gauche/haut et droit/bas des extraits.
type Rangee = [number, ...[number, number, number, number][]];

function collage(id: string, nom: string, largeur: number, hauteur: number, rangees: Rangee[], tourne = false) {
  let haut = 0;
  const cadres = rangees.flatMap(([h, ...photos]) => {
    const total = photos.reduce((s, [x,, fin]) => s + fin - x, 0);
    let gauche = 0;
    const ligne = photos.map(([x, y, fin, bas]) => {
      const cadre = {
        x: gauche * 600 / total, y: haut * 600 / largeur, angle: 0,
        largeur: (fin - x) * 600 / total, hauteur: h * 600 / largeur,
        extrait: [x, y, fin - x, bas - y].join(' ')
      };
      gauche += fin - x;
      return cadre;
    });
    haut += h;
    return ligne;
  });
  return { id, nom, fond: '#fff8ef', cadres, hauteur: 600 * hauteur / largeur,
    largeurSource: tourne ? hauteur : largeur, hauteurSource: tourne ? largeur : hauteur,
    rotation: tourne ? 'translate(0 ' + hauteur + ') rotate(-90)' : null };
}

// Coordonnées sur la planche d’origine. Un second rectangle permet de
// recadrer une photo pour remplacer l'inscription imprimée par du texte éditable.
type Zone = [number, number, number, number];
function composition(id: string, nom: string, zones: [Zone, Zone?][], paysage = false,
                     sourceX = paysage ? 736 : 675, sourceY = paysage ? 1308 : 1200) {
  const largeur = paysage ? sourceY : sourceX;
  const hauteur = paysage ? sourceX : sourceY;
  function orienter([x, y, droite, bas]: Zone) {
    return paysage ? [y, sourceX - droite, bas - y, droite - x] : [x, y, droite - x, bas - y];
  }
  const cadres = zones.map(([zone, extrait = zone]) => {
    const [x, y, l, h] = orienter(zone);
    const k = 600 / largeur;
    return { x: x*k, y: y*k, largeur: l*k, hauteur: h*k, angle: 0, extrait: orienter(extrait).join(' ') };
  });
  return { ...collage(id, nom, largeur, hauteur, [], paysage), cadres };
}

const golden = composition('golden', 'Golden Hour', [
  [[0,0,231,173]], [[231,0,485,173]], [[485,0,675,146]],
  [[0,173,170,358]], [[170,173,291,367]], [[291,173,416,367]], [[416,173,485,367]],
  [[485,146,675,367]], [[0,358,170,483]], [[170,367,291,483]], [[291,367,416,483],[280,362,396,420]],
  [[416,367,675,483],[447,355,675,446]],
  [[0,483,247,678],[1,533,247,679]], [[247,483,406,960],[296,599,323,691]],
  [[406,483,675,569],[460,415,664,448]], [[406,569,675,765],[470,567,675,756]],
  [[0,678,247,960],[0,680,238,960]], [[406,765,675,965],[410,766,674,965]],
  [[0,960,149,1200]], [[149,960,247,1033],[151,1022,272,1031]],
  [[149,1033,247,1200],[149,1033,276,1167]], [[247,960,406,1200],[276,979,405,1198]],
  [[406,965,675,1200],[410,966,675,1199]]
]);

const nocturne = composition('nocturne', 'Leopard Mood', [
  [[0,0,100,219],[5,9,99,218]], [[100,0,209,144],[101,6,208,143]],
  [[209,0,291,181],[210,6,290,180]], [[291,0,447,202],[292,6,446,201]],
  [[447,0,585,196],[448,6,584,93]], [[585,0,675,183],[586,6,674,182]],
  [[100,144,209,273],[103,145,179,222]], [[209,181,291,317]],
  [[291,202,447,285]], [[447,196,585,299],[439,199,561,226]],
  [[585,183,675,338]], [[0,219,100,453],[1,241,100,451]],
  [[100,273,209,453]], [[209,317,291,453],[221,369,319,436]],
  [[291,285,447,453],[322,287,444,420]], [[447,299,526,438]],
  [[526,299,585,438]], [[585,338,675,438]],
  [[0,453,130,683]], [[0,683,130,900]], [[130,453,447,855],[134,534,410,742]],
  [[447,438,539,560]], [[539,438,675,560],[542,494,672,531]],
  [[447,560,578,677]], [[578,560,675,726],[578,632,669,661]],
  [[447,677,578,855],[475,684,570,765]], [[578,726,675,855],[600,729,673,854]],
  [[0,900,130,1027],[2,902,117,1026]], [[130,855,274,1027],[139,863,268,938]],
  [[274,855,423,1027]], [[423,855,540,1027]], [[540,855,675,1027]],
  [[0,1027,143,1200],[1,1035,142,1100]], [[143,1027,241,1200]],
  [[241,1027,333,1200],[242,1052,331,1196]], [[333,1027,451,1200],[336,1033,449,1116]],
  [[451,1027,577,1200]], [[577,1027,675,1200],[579,1028,673,1193]]
]);

const lucky = composition('lucky', 'Lucky Era', [
  [[0,0,114,121],[4,2,18,119]], [[114,0,304,104]], [[304,0,486,121]],
  [[486,0,604,121]], [[604,0,736,129],[607,2,660,126]],
  [[0,121,114,235]], [[114,104,304,181]], [[304,121,426,275]],
  [[426,121,604,275],[537,126,589,260]], [[604,129,736,321]],
  [[0,235,114,338],[4,242,35,333]], [[114,181,304,321]],
  [[304,275,426,447],[401,280,423,434]], [[426,275,604,402]],
  [[604,321,736,466]], [[0,338,114,447]], [[114,321,304,447]],
  [[0,447,125,577]], [[125,447,249,577]], [[249,447,333,546]],
  [[333,447,426,718],[380,475,409,488]], [[249,546,333,718],[300,548,328,708]],
  [[426,402,604,505]], [[426,505,604,625]], [[604,466,736,579]],
  [[604,579,736,705]], [[426,625,604,831]], [[604,705,736,889]],
  [[0,577,55,718],[2,581,9,735]], [[55,577,249,718]], [[0,718,117,841]],
  [[117,718,309,870]], [[309,718,426,831],[317,714,425,723]],
  [[0,841,117,1017]], [[117,870,309,955],[150,883,261,1000]],
  [[309,831,433,955]], [[433,831,604,953]],
  [[604,889,736,1033]], [[0,1017,158,1200]], [[117,955,264,1017]],
  [[264,955,433,1062]], [[433,953,604,1062],[428,970,459,1038]],
  [[604,1033,736,1191]], [[158,1017,264,1218]], [[264,1062,363,1218]], [[363,1062,604,1191]],
  [[0,1200,158,1308],[1,1206,9,1306]], [[158,1218,363,1308]], [[363,1191,531,1308]], [[531,1191,736,1308],[534,1195,560,1305]]
], true);

const cacao = composition('cacao', 'Cocoa Bloom', [
  [[0,0,203,200]], [[203,0,480,134]], [[480,0,675,116]],
  [[480,116,675,301]], [[203,134,480,301]], [[0,200,203,347]],
  [[203,301,346,460]], [[346,301,520,460]], [[520,301,675,460]],
  [[0,347,127,595]], [[127,347,203,460]], [[127,460,280,595]],
  [[280,460,401,595]], [[401,460,520,595]], [[520,460,675,595]],
  [[0,595,118,694]], [[118,595,301,780]], [[301,595,474,715]],
  [[474,595,675,715]], [[0,694,118,897]], [[118,780,220,897]],
  [[220,780,301,897]], [[301,715,409,897]], [[409,715,675,897]],
  [[0,897,112,984]], [[0,984,112,1122]], [[112,897,227,998]],
  [[112,998,227,1122]], [[227,897,478,1122]], [[478,897,675,1122]],
  [[0,1122,227,1200]], [[227,1122,675,1200]]
], true, 675, 1200);

const blush = composition('blush', 'Pink Routine', [
  [[0,0,274,184]], [[274,0,536,184]], [[536,0,736,184]],
  [[0,184,210,433]], [[210,184,528,433]], [[528,184,736,433]],
  [[218,433,502,577]], [[502,433,736,629]], [[0,433,218,689]],
  [[218,577,502,732]], [[502,629,736,800]], [[0,689,123,1032]],
  [[123,689,218,830]], [[218,732,348,830]], [[348,732,502,800]],
  [[348,800,479,985]], [[479,800,619,985]], [[619,800,736,985]],
  [[123,830,348,1032]], [[348,985,599,1162]],
  [[0,1032,217,1307]], [[217,1032,348,1162]],
  [[217,1162,409,1307]], [[409,1162,599,1307]], [[599,985,736,1307]]
], false, 736, 1307);

export const collages = [
  blush, cacao,
  golden, nocturne, lucky,
  collage('victory', 'I Did It', 1308, 736, [
    [215, [5,23,160,197],[185,2,360,240],[368,2,630,202],[644,51,807,220],[817,3,949,147],[954,4,1123,189],[1130,5,1275,231]],
    [232, [3,216,168,447],[185,264,326,422],[366,255,467,352],[475,184,579,345],[588,240,724,345],[743,140,914,327],[922,173,1108,316],[1147,246,1305,437]],
    [289, [2,457,190,733],[204,542,362,733],[370,545,464,732],[473,584,566,733],[578,615,688,732],[692,614,898,734],[921,462,1095,733],[1121,483,1305,733]]
  ], true),
  collage('pink', 'Born to Win', 736, 414, [
    [105, [1,1,102,104],[105,1,209,71],[213,1,287,67],[246,74,339,160],[342,68,396,158],[476,2,582,62],[585,1,666,69],[668,1,734,98]],
    [125, [2,155,68,258],[73,157,140,228],[143,103,236,222],[249,250,316,287],[389,252,472,347],[480,106,563,209],[573,220,666,314],[674,105,734,178]],
    [94, [3,296,83,413],[74,234,154,314],[157,275,243,335],[239,162,286,237],[341,71,397,155],[477,306,569,389],[574,323,651,411],[669,184,735,292]],
    [90, [87,318,140,376],[85,379,203,413],[360,353,436,413],[441,377,492,413],[655,295,734,413]]
  ]),
  collage('myyear', 'My Year', 736, 520, [
    [161, [1,1,94,116],[98,1,212,143],[216,1,319,159],[322,59,422,159],[426,1,511,159],[514,1,598,159],[601,1,734,105]],
    [154, [2,119,89,247],[108,201,172,286],[176,164,258,272],[99,353,171,444],[245,317,322,419],[463,162,597,313],[600,109,735,243]],
    [110, [1,251,94,436],[99,290,170,349],[176,277,242,373],[326,317,403,444],[406,317,516,402],[520,317,607,403],[611,247,733,389]],
    [95, [1,440,96,519],[101,449,181,519],[187,377,244,518],[255,424,323,518],[327,450,429,519],[435,449,501,518],[506,407,586,518],[590,408,671,519],[675,393,735,519]]
  ]),
  collage('balance', 'Self Care', 735, 414, [
    [136, [5,7,130,132],[133,7,249,131],[253,7,348,66],[351,8,454,65],[458,7,542,139],[546,7,588,136],[656,7,728,138]],
    [125, [6,193,129,305],[133,157,248,255],[253,143,352,182],[356,101,432,177],[460,146,534,219],[538,144,619,220],[624,145,728,237]],
    [153, [6,326,96,411],[100,326,248,412],[252,299,325,413],[356,268,450,372],[455,256,598,410],[602,242,727,407]]
  ]),
  collage('pop', 'Pink Pop', 736, 414, [
    [106, [1,1,112,88],[116,1,206,93],[251,1,328,98],[331,1,454,107],[458,2,516,108],[550,78,612,146],[634,2,734,110]],
    [104, [2,151,87,224],[130,96,186,141],[157,146,214,220],[209,70,236,159],[342,46,403,106],[528,148,570,211],[573,157,613,242],[688,134,734,248]],
    [109, [1,266,86,409],[91,224,145,344],[149,226,210,312],[244,293,319,373],[473,220,509,292],[572,253,616,321],[621,247,682,308],[688,288,735,365]],
    [95, [69,349,144,412],[150,316,236,413],[241,331,323,412],[338,334,414,412],[420,334,506,413],[512,329,565,412],[570,333,614,412],[620,370,732,413]]
  ]),
  collage('manifest', 'Manifesting', 736, 414, [
    [116, [1,1,69,111],[121,1,216,136],[219,2,257,131],[344,1,421,111],[425,1,482,109],[516,97,572,149],[662,1,733,162]],
    [126, [1,115,46,244],[50,143,106,289],[126,140,182,210],[186,179,240,258],[260,116,360,186],[364,116,430,185],[438,113,513,161],[516,163,575,232],[581,169,643,284],[692,215,734,286]],
    [96, [2,250,47,291],[109,215,193,257],[124,262,211,334],[301,267,336,342],[340,267,401,334],[411,265,512,307],[518,241,568,286],[654,269,691,324],[697,293,735,387]],
    [76, [1,351,67,412],[70,352,120,412],[124,339,240,412],[245,349,336,412],[341,346,470,412],[483,348,556,411],[565,352,648,412],[656,335,734,413]]
  ]),
  collage('hopes', 'Hopes & Dreams', 735, 520, [
    [95, [1,1,131,65],[135,2,297,70],[304,2,404,68],[409,1,475,86],[518,2,640,55],[645,1,733,86]],
    [108, [2,89,75,161],[108,120,192,163],[239,102,298,173],[310,119,404,175],[409,92,497,177],[536,98,632,162],[641,92,733,163]],
    [103, [1,195,102,259],[108,196,192,257],[205,219,272,264],[296,344,360,401],[450,302,511,388],[516,207,568,271],[583,242,654,299],[658,197,733,261]],
    [105, [2,267,100,339],[107,301,191,362],[198,348,282,425],[287,426,342,476],[368,344,405,402],[409,337,491,387],[519,300,620,333],[658,348,733,420]],
    [109, [1,344,94,433],[61,451,149,517],[154,457,245,518],[250,478,310,518],[318,454,366,519],[374,449,481,517],[486,429,577,519],[590,408,645,461],[650,427,734,517]]
  ])
];

export function textesCollage(id: string, annee: string) {
  const textes: Dessin[] = [];
  function texte(cle: string, valeur: string, x: number, y: number, largeur: number, hauteur: number,
                 police: number, couleur: string, style: Dessin['style'], support?: string, rotation = 0) {
    textes.push({ cle, nom: valeur.replaceAll('\n', ' '), texte: valeur, x, y, largeur, hauteur,
      police, couleur, style, support, rotation });
  }
  switch (id) {
    case 'cacao':
      texte('year', annee, 91, 54, 51, 22, 18, '#ffefdb', 'roman', '#432411', -4);
      texte('mine', 'i am mine.\nbefore i am ever anyone else’s.', 126, 252, 96, 34, 7, '#382018', 'roman', '#ccb29c');
      texte('plan', 'GOD’S PLAN > MINE', 263, 263, 96, 23, 8, '#fff3da', 'simple', '#98634d');
      texte('love', 'self-love', 385, 177, 52, 23, 14, '#fff6e9', 'roman', '#483831');
      break;
    case 'blush':
      texte('year', annee, 83, 545, 95, 38, 31, '#932e43', 'serif', '#ffccbf', 4);
      texte('discipline', 'DISCIPLINE', 82, 506, 146, 43, 22, '#32191a', 'roman', '#ffccbf', 4);
      texte('manifesting', 'manifesting', 447, 739, 116, 28, 19, '#ad2452', 'simple', '#ffded8');
      texte('era', 'in my nerdy pretty\ngirl era', 373, 825, 218, 61, 21, '#371f25', 'roman', '#f9d1c5', 3);
      break;
    case 'golden':
      textes.push({ cle: 'ballons', nom: 'Année dorée', couleur: '#daba65', x: 290, y: 637,
        largeur: 163, hauteur: 450, echelle: 1.08 });
      texte('worked', 'it all worked out', 107, 451, 198, 35, 23, '#fff6e3', 'roman');
      texte('screen', 'LESS SCREEN TIME', 156, 591, 117, 24, 11, '#372f29', 'machine', '#e3dfce', -3);
      texte('priority', 'MAKE YOURSELF\nA PRIORITY', 475, 461, 200, 45, 17, '#261815', 'machine', '#fff9ee', -2);
      texte('win', 'the year i get\neverything i want.', 178, 886, 132, 59, 14, '#fff3ec', 'roman', '#490f13');
      texte('ask', 'Ask for more.\nThe universe is not\non a budget.', 364, 1019, 118, 94, 12, '#963534', 'script', '#ead6be', -2);
      texte('success', 'SUCCESS', 241, 1052, 142, 28, 19, '#372a20', 'roman', '#fffdfa');
      break;
    case 'nocturne': {
      const blanc = '#fff3e7';
      texte('year', annee, 183, 446, 123, 58, 45, blanc, 'roman');
      texte('wish', 'the year i get\neverything i want.', 258, 698, 265, 85, 29, blanc, 'roman');
      texte('career', 'CAREER & BUSINESS', 459, 89, 120, 22, 10, blanc, 'simple');
      texte('health', 'HEALTH', 135, 206, 80, 20, 12, blanc, 'simple');
      texte('business', 'BUSINESS\nWOMEN', 459, 222, 113, 62, 16, '#ebccbd', 'roman', '#341619');
      texte('life', 'LIFESTYLE', 223, 319, 71, 20, 10, blanc, 'simple');
      texte('freedom', 'FINANCIAL FREEDOM', 539, 477, 115, 22, 10, blanc, 'simple');
      texte('debt', 'I am\ndebt-free', 555, 612, 77, 34, 11, blanc, 'roman');
      texte('circle', 'SOCIAL CIRCLE', 455, 685, 110, 22, 11, blanc, 'simple');
      texte('growth', 'PERSONAL GROWTH', 179, 850, 124, 22, 11, blanc, 'simple');
      texte('her', 'Become her.\nNo excuses.', 63, 1002, 114, 42, 13, blanc, 'roman');
      texte('adventure', 'ADVENTURE', 349, 1000, 98, 21, 11, blanc, 'simple');
      break;
    }
    case 'lucky': {
      const ivoire = '#fff8ed', vin = '#500815';
      texte('year', annee, 270, 164, 120, 47, 46, vin, 'signature', ivoire, 2);
      texte('luck', 'LUCKY\nLUCKY\nLUCKY', 356, 167, 57, 55, 17, ivoire, 'roman', vin);
      texte('smart', 'I am intelligent.', 290, 205, 79, 24, 10, '#19121c', 'roman', '#ffedf9');
      texte('era', 'A NEW ERA\nOF ME.', 462, 100, 54, 75, 12, '#23100e', 'roman', '#e4d6c6');
      texte('discipline', 'DISCIPLINE', 30, 30, 57, 20, 9, ivoire, 'roman');
      texte('favor', 'LA FAVORITA\nDE DIOS', 91, 101, 69, 37, 11, ivoire, 'simple');
      texte('power', 'Tengo el poder\nde crear la vida\nque quiero.', 573, 49, 51, 57, 9, ivoire, 'serif');
      texte('money', 'I AM A\nmoney magnet', 166, 170, 72, 34, 12, ivoire, 'signature');
      texte('desire', 'TODO LO QUE\nDESEO YA\nES MÍO', 27, 312, 52, 45, 9, ivoire, 'roman');
      texte('speak', 'I SPEAK\nEnglish fluently', 131, 310, 54, 30, 8, ivoire, 'roman');
      texte('abundance', 'ABUNDANCE', 297, 325, 63, 23, 9, ivoire, 'roman', vin);
      texte('blessed', 'Blessed.', 431, 274, 65, 26, 17, ivoire, 'signature');
      texte('glory', 'TODO LLEGA\nA MI VIDA CON\nGOZO Y GLORIA', 575, 311, 50, 51, 7, '#21100d', 'simple', ivoire);
      break;
    }
    case 'victory':
      texte('success', 'I DID IT', 239, 177, 229, 63, 54, '#fffdf8', 'roman');
      texte('year', annee, 154, 216, 112, 36, 34, '#ff879c', 'roman');
      texte('mine', 'is my year', 154, 240, 110, 22, 18, '#ffffff', 'roman');
      texte('life', 'MORE LIFE\nMORE LOVE', 338, 268, 155, 60, 25, '#fff9ea', 'roman');
      break;
    case 'pink':
      texte('born', 'Born to win', 301, 39, 183, 27, 24, '#ffffff', 'serif', '#770e22');
      texte('headline', 'VISION\nBOARD', 300, 167, 162, 76, 35, '#bb385f', 'roman', '#fffbf6', -2);
      texte('year', annee, 300, 217, 70, 24, 21, '#fff6f5', 'roman', '#b73458', 3);
      texte('desire', 'everything i want,\neven more.', 281, 300, 146, 47, 17, '#85364c', 'serif', '#fff8fa', -3);
      texte('world', 'the world is yours', 510, 86, 132, 23, 15, '#652035', 'serif', '#ffabc6');
      texte('comfort', 'Step out of your\ncomfort zone.', 144, 177, 96, 35, 12, '#23141c', 'simple', '#fffafa');
      break;
    case 'myyear':
      texte('year', annee, 295, 173, 169, 88, 59, '#0f0610', 'roman', '#ffe4fb');
      texte('mine', 'is my year', 295, 230, 169, 52, 31, '#180d17', 'signature', '#ffe4fb');
      texte('dream', 'God put that dream\nin your heart\nfor a reason.', 327, 24, 88, 48, 10, '#231917', 'roman', '#dbc8bb');
      break;
    case 'balance':
      texte('year', annee, 300, 171, 160, 53, 48, '#eeeeee', 'argent');
      texte('care', 'SELFCARE.', 112, 118, 88, 18, 14, '#423520', 'roman', '#fffdf3');
      texte('living', 'I am living\nmy dream life', 281, 65, 87, 30, 11, '#21181a', 'roman', '#fce5ea');
      texte('girl', 'girl,\nyou totally\ngot this.', 509, 56, 76, 53, 13, '#141111', 'simple', '#fff8f1');
      texte('peace', 'Prioritize\nyour peace.', 433, 196, 74, 30, 12, '#ffefe3', 'roman', '#77523d');
      texte('discipline', 'Discipline\n& consistency', 215, 228, 86, 35, 13, '#201419', 'serif', '#fff7fa');
      texte('english', 'I speak English fluently', 61, 256, 116, 17, 10, '#21422e', 'roman', '#e3efda');
      break;
    case 'pop':
    case 'hopes': {
      const pop = id === 'pop';
      const y = pop ? 125 : 167;
      texte('vision', pop ? 'VISION' : 'vision', 304, y, 233, 60, 51, '#241822', 'decoupe', undefined, -2);
      texte('board', pop ? 'BOARD' : 'board', 292, y + 62, 202, 59, 52, '#241822', 'decoupe', undefined, 2);
      texte('year', annee, 313, y + 112, 100, 34, 30, '#241822', 'decoupe');
      if (pop) {
        texte('want', 'i always\nget what\nI want', 530, 118, 66, 59, 15, '#ffabd1', 'serif', '#192531');
        texte('mind', 'healthy Body\nhealthy Mind\nhealthy Soul', 92, 143, 63, 51, 10, '#9c3e68', 'serif', '#ffdae4');
        texte('faith', 'GOD IS\nBIGGER', 454, 36, 65, 49, 15, '#b74b82', 'simple', '#fff8f5');
      } else {
        texte('hopes', 'HOPES &\nDREAMS', 103, 76, 97, 45, 18, '#732632', 'simple', '#fff9e9', -5);
        texte('books', 'MORE BOOKS\nLESS SCREENS', 172, 151, 77, 36, 10, '#50251d', 'roman', '#e9d1c3');
        texte('study', 'pretty girls\nstudy hard', 123, 350, 123, 48, 21, '#782232', 'signature', '#fffaf1', -6);
        texte('universe', 'The universe\nis on my side.', 308, 351, 84, 36, 12, '#8e3728', 'roman', '#fff8ed');
        texte('family', 'My family is happy\nand healthy', 407, 325, 128, 34, 14, '#392718', 'serif', '#f6ebdf');
      }
      break;
    }
    case 'manifest':
      texte('year', annee, 300, 171, 179, 60, 56, '#ffffff', 'roman');
      texte('belong', 'TUDO ISSO PERTENCE A MIM', 300, 209, 224, 18, 13, '#ffffff', 'roman');
      texte('life', 'Eu estou\ncriando a vida\ndos meus sonhos.', 78, 71, 74, 58, 10, '#2c1f16', 'roman', '#f9eee0');
      texte('love', 'Ame a vida\nque você tem,\nconstrua a vida\nque você sonha.', 246, 43, 82, 86, 12, '#cc4568', 'simple', '#fff7ed');
      texte('dream', 'I am manifesting\nmy dream life', 207, 249, 95, 51, 12, '#27171a', 'roman', '#ffe6eb');
      texte('money', 'Financially\nindependent', 380, 268, 105, 36, 15, '#ffffff', 'roman');
      texte('show', 'eu vou\nnesse show', 506, 258, 69, 45, 13, '#181322', 'roman', '#d2c8f6');
      texte('want', 'EU QUERO\nEU ATRAIO\nEU TENHO', 48, 263, 65, 47, 10, '#622b2d', 'roman', '#fee3e5');
      break;
  }
  return textes;
}
