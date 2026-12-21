export interface Photo {
  nom: string;
  url?: string;
  x: number;
  y: number;
  angle: number;
  taille?: number;
  plan?: number;
  caseId?: number;
  type?: 'texte' | 'sticker' | 'forme';
}

// Une seule image pour tout le tableau, aux proportions de l’éditeur.
export async function creerMiniature(photos: Photo[], largeur: number, hauteur: number, annee = '') {
  const toile = document.createElement('canvas');
  const echelle = 640 / Math.max(largeur, hauteur);
  toile.width = Math.round(largeur * echelle);
  toile.height = Math.round(hauteur * echelle);
  const dessin = toile.getContext('2d');
  if (!dessin) return undefined;

  dessin.scale(echelle, echelle);
  dessin.fillStyle = '#FFFFFF';
  dessin.fillRect(0, 0, largeur, hauteur);
  dessin.fillStyle = '#F2D8DD';
  for (let x = 10; x < largeur; x += 20) {
    for (let y = 10; y < hauteur; y += 20) dessin.fillRect(x, y, 2, 2);
  }

  const base = Math.min(largeur * 0.27, 220, window.innerHeight * 0.30);
  for (const photo of [...photos].sort((a,b) => (a.plan ?? 0) - (b.plan ?? 0))) {
    const carte = Math.max(32, base * (photo.taille ?? 100) / 100);
    const cote = carte - 14;
    const x = (largeur - carte) * photo.x / 100;
    const y = (hauteur - cote - 27) * photo.y / 100;
    if (!photo.type) {
    dessin.save();
    dessin.fillStyle = '#FFFFFF';
    dessin.shadowColor = '#39272144';
    dessin.shadowBlur = 5;
    dessin.fillRect(x, y, carte, cote + 27);
    dessin.restore();
    }

    const image = new Image();
    if (photo.url) {
      image.src = photo.url;
      await image.decode().catch(() => undefined);
    }
    if (!image.naturalWidth) {
      dessin.fillStyle = '#F2D8DD';
      dessin.fillRect(x + 7, y + 7, cote, cote);
      continue;
    }

    const ratio = cote / Math.max(image.naturalWidth, image.naturalHeight);
    const w = image.naturalWidth * ratio;
    const h = image.naturalHeight * ratio;
    dessin.save();
    dessin.translate(x + carte / 2, y + 7 + cote / 2);
    dessin.rotate(photo.angle * Math.PI / 180);
    dessin.drawImage(image, -w / 2, -h / 2, w, h);
    dessin.restore();
  }
  if (annee) {
    dessin.fillStyle = '#790E25';
    dessin.font = 'italic 28px Georgia';
    dessin.fillText(annee, 16, 36);
  }
  return toile.toDataURL('image/jpeg', 0.8);
}

// Réutilise la disposition de l’éditeur avec les photos intégrées au SVG.
export async function miniatureModele(svg: SVGSVGElement, photos: Photo[]) {
  const copie = svg.cloneNode(true) as SVGSVGElement;
  copie.setAttribute('width', '600');
  const hauteur = svg.viewBox.baseVal.height;
  copie.setAttribute('height', String(hauteur));
  copie.querySelectorAll('[data-edition]').forEach(element => element.remove());
  copie.querySelectorAll('image').forEach(image => {
    image.setAttribute('href', photos[Number(image.getAttribute('data-index'))].url!);
  });
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copie));
  await image.decode();
  const toile = document.createElement('canvas');
  toile.width = hauteur < 600 ? 600 : 400;
  toile.height = toile.width * hauteur / 600;
  toile.getContext('2d')!.drawImage(image, 0, 0, toile.width, toile.height);
  return toile.toDataURL('image/jpeg', 0.82);
}
