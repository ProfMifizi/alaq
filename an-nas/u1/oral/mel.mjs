// Entrée mono 16 kHz. Sortie du modèle au format [1, 80, frames], temps contigu.
// Les tables partagées sont indépendantes de la prise. Les signaux restent locaux.
const N = 400, PAS = 160, BANDES = 80;
const hann = Float32Array.from({ length: N }, (_, k) => Math.sin(Math.PI * k / N) ** 2);

// FFT mixte 4 × 4 × 5 × 5. On prépare la permutation et les coefficients une fois.
const facteurs = [4, 4, 5, 5];
const ordre = Uint16Array.from({ length: N }, (_, i) => {
  let j = 0;
  for (const r of facteurs) {
    j = j * r + i % r;
    i = Math.floor(i / r);
  }
  return j;
});
function planFFT() {
  let pas = 1;
  return facteurs.map(r => {
    const taille = pas * r;
    const sorties = taille === N ? N / 2 + 1 : taille;
    const cos = new Float64Array(sorties * r), sin = new Float64Array(sorties * r);
    for (let k = 0; k < sorties; ++k) {
      for (let j = 0; j < r; ++j) {
        const angle = -2 * Math.PI * ((j * k) % taille) / taille;
        cos[k * r + j] = Math.cos(angle);
        sin[k * r + j] = Math.sin(angle);
      }
    }
    const etape = { pas, taille, sorties, cos, sin };
    pas = taille;
    return etape;
  });
}
const fft = planFFT();

function calculPuissance(signal, depart, a, b, puissances) {
  for (let i = 0; i < N; ++i) {
    const j = ordre[i];
    a[i] = Math.fround(signal[depart + j] * hann[j]);
    a[i + N] = 0;
  }
  // Les moitiés de chaque tampon contiennent les parties réelle et imaginaire.
  for (let s = 0; s < fft.length; ++s) {
    const { pas, taille, sorties, cos, sin } = fft[s];
    for (let base = 0; base < N; base += taille) {
      let w = 0;
      for (let k = 0; k < sorties; ++k) {
        let re = 0, im = 0;
        for (let i = base + k % pas; i < base + taille; i += pas, ++w) {
          re += a[i] * cos[w] - a[i + N] * sin[w];
          im += a[i] * sin[w] + a[i + N] * cos[w];
        }
        b[base + k] = re;
        b[base + k + N] = im;
      }
    }
    const swap = a;
    a = b;
    b = swap;
  }
  for (let i = 0; i <= N / 2; ++i) {
    const re = Math.fround(a[i]), im = Math.fround(a[i + N]);
    puissances[i] = re * re + im * im;
  }
}

// Échelle de Slaney, 80 triangles d’aire unitaire entre 0 et 8 kHz.
// Chaque triangle est stocké sur ses seules fréquences utiles.
const pente = Math.log(6.4) / 27;
const limite = 15 + Math.log(8) / pente;
const noeuds = Array.from({ length: BANDES + 2 }, (_, i) => {
  const m = i * limite / (BANDES + 1);
  return m < 15 ? 1000 * m / 15 : 1000 * Math.exp((m - 15) * pente);
});
const filtres = Array.from({ length: BANDES }, (_, m) => {
  const gauche = noeuds[m], centre = noeuds[m + 1], droite = noeuds[m + 2];
  const k0 = Math.ceil(gauche / 40);
  const k1 = Math.min(200, Math.floor(droite / 40));
  const poids = new Float32Array(k1 - k0 + 1);
  for (let k = k0; k <= k1; ++k) {
    const f = k * 40;
    const hauteur = f < centre ? (f - gauche) / (centre - gauche) : (droite - f) / (droite - centre);
    poids[k - k0] = 2 * hauteur / (droite - gauche);
  }
  return { k0, poids };
});

// Même arrondi aux échantillons que round() en Python, égalités vers le pair.
function marge(secondes) {
  if (!Number.isFinite(secondes) || secondes < 0) throw new RangeError('Durée de silence invalide');
  const n = secondes * 16000, p = Math.floor(n);
  return n - p === .5 ? p + (p % 2) : Math.round(n);
}

export function mel(x, avant = .16, apres = .20) {
  if (!(x instanceof Float32Array)) throw new TypeError('Signal Float32Array attendu');
  const debut = marge(avant), longueur = debut + x.length + marge(apres);
  const total = Math.floor(longueur / PAS);
  const frames = total - total % 2;
  const data = new Float32Array(BANDES * frames);
  if (!frames) return { data, frames };
  const demi = N / 2;
  const signal = new Float32Array(longueur + N);
  signal.set(x, demi + debut);
  for (let i = 1; i <= demi; ++i) {
    signal[demi - i] = signal[demi + i];
    signal[demi + longueur - 1 + i] = signal[demi + longueur - 1 - i];
  }
  const a = new Float64Array(2 * N), b = new Float64Array(2 * N);
  const puissances = new Float32Array(demi + 1);
  let pic = -10;
  // La dernière trame impaire participe au maximum avant de sortir du tenseur.
  for (let t = 0; t < total; ++t) {
    calculPuissance(signal, t * PAS, a, b, puissances);
    for (let m = 0; m < BANDES; ++m) {
      const { k0, poids } = filtres[m];
      let energie = 0;
      for (let i = 0; i < poids.length; ++i) energie += poids[i] * puissances[k0 + i];
      const niveau = Math.fround(Math.log10(Math.max(1e-10, energie)));
      pic = Math.max(pic, niveau);
      if (t < frames) data[m * frames + t] = niveau;
    }
  }
  const plancher = pic - 8;
  for (let i = 0; i < data.length; ++i) data[i] = 1 + Math.max(data[i], plancher) / 4;
  return { data, frames };
}
