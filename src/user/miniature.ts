export interface Photo {
  objectifId?: string;
  nom: string;
  url?: string;
  x: number;
  y: number;
  angle: number;
  taille?: number;
  plan?: number;
  caseId?: number;
  police?: string;
  couleurTexte?: string;
  type?: 'texte' | 'sticker' | 'forme';
}

// Une seule image pour tout le tableau, aux proportions de l’éditeur.
export async function creerMiniature(photos: Photo[], largeur: number, hauteur: number, annee = '') {
  return (await dessinerTableau(photos, largeur, hauteur, annee, 640)).toDataURL('image/jpeg', 0.8);
}

export async function dessinerTableau(photos: Photo[], largeur: number, hauteur: number, annee: string, resolution: number) {
  const toile = document.createElement('canvas');
  const echelle = resolution / Math.max(largeur, hauteur);
  toile.width = Math.round(largeur * echelle);
  toile.height = Math.round(hauteur * echelle);
  const dessin = toile.getContext('2d');
  if (!dessin) throw new Error('Canvas indisponible');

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
      dessin.strokeStyle = '#888';
      dessin.strokeRect(x + 7, y + 7, cote, cote);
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
  return toile;
}

// Réutilise la disposition de l’éditeur avec les photos intégrées au SVG.
export async function miniatureModele(svg: SVGSVGElement, photos: Photo[]) {
  return (await dessinerModele(svg, photos, 600)).toDataURL('image/jpeg', 0.82);
}

export async function dessinerModele(svg: SVGSVGElement, photos: Photo[], resolution: number) {
  const copie = svg.cloneNode(true) as SVGSVGElement;
  const hauteur = svg.viewBox.baseVal.height;
  const echelle = resolution / Math.max(600, hauteur);
  copie.setAttribute('width', String(Math.round(600 * echelle)));
  copie.setAttribute('height', String(Math.round(hauteur * echelle)));
  copie.querySelectorAll('[data-edition]').forEach(element => element.remove());
  await Promise.all(Array.from(copie.querySelectorAll('image'), async image => {
    const index = image.getAttribute('data-index');
    if (index !== null) {
      image.setAttribute('href', photos[Number(index)].url!);
      return;
    }
    // Un SVG utilisé comme image ne peut pas charger les planches externes.
    const reponse = await fetch(image.getAttribute('href')!);
    if (!reponse.ok) throw new Error('Illustration du thème indisponible');
    const fichier = await reponse.blob();
    const url = await new Promise<string>((resolve, reject) => {
      const lecteur = new FileReader();
      lecteur.onload = () => resolve(String(lecteur.result));
      lecteur.onerror = () => reject(lecteur.error);
      lecteur.readAsDataURL(fichier);
    });
    image.setAttribute('href', url);
  }));
  const image = new Image();
  const source = new Blob([new XMLSerializer().serializeToString(copie)], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(source);
  try {
    image.src = url;
    await image.decode();
  } finally { URL.revokeObjectURL(url); }
  const toile = document.createElement('canvas');
  toile.width = Math.round(600 * echelle);
  toile.height = Math.round(hauteur * echelle);
  toile.getContext('2d')!.drawImage(image, 0, 0, toile.width, toile.height);
  return toile;
}
