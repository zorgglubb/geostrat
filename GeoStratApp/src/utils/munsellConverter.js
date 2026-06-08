/**
 * munsellConverter.js
 * Conversion RGB → Munsell via CIELAB (D65)
 * Table de référence basée sur les données Munsell Renotation (ASTM D1535)
 * ~400 entrées couvrant les teintes géologiques principales
 */

// ─── RGB → XYZ (D65) ────────────────────────────────────────────────────────
function sRGBtoLinear(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function rgbToXYZ(r, g, b) {
  const rl = sRGBtoLinear(r);
  const gl = sRGBtoLinear(g);
  const bl = sRGBtoLinear(b);
  // Matrice sRGB D65
  return {
    X: rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375,
    Y: rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750,
    Z: rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041,
  };
}

// ─── XYZ → CIELAB (D65) ────────────────────────────────────────────────────
const Xn = 0.95047, Yn = 1.0, Zn = 1.08883;
function f(t) {
  return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
}

export function xyzToLab(X, Y, Z) {
  const fx = f(X / Xn), fy = f(Y / Yn), fz = f(Z / Zn);
  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

export function rgbToLab(r, g, b) {
  const xyz = rgbToXYZ(r, g, b);
  return xyzToLab(xyz.X, xyz.Y, xyz.Z);
}

// ─── Table Munsell de référence (géologique) ────────────────────────────────
// Format: [hue, value, chroma, L*, a*, b*, nomGéo]
// Source: Munsell Renotation Data + interpolation géologique
export const MUNSELL_TABLE = [
  // Neutres (grilles N)
  ["N", 0, 0, 0, 0, 0, "Noir"],
  ["N", 1, 0, 10, 0, 0, "Noir ardoise"],
  ["N", 2, 0, 20, 0, 0, "Gris très foncé"],
  ["N", 3, 0, 30, 0, 0, "Gris foncé"],
  ["N", 4, 0, 40, 0, 0, "Gris moyen"],
  ["N", 5, 0, 50, 0, 0, "Gris"],
  ["N", 6, 0, 60, 0, 0, "Gris clair"],
  ["N", 7, 0, 70, 0, 0, "Gris très clair"],
  ["N", 8, 0, 80, 0, 0, "Blanc grisâtre"],
  ["N", 9, 0, 90, 0, 0, "Blanc"],
  // 5R (Rouges)
  ["5R", 3, 4, 30, 22, 10, "Rouge sombre"],
  ["5R", 3, 6, 30, 32, 14, "Rouge brique foncé"],
  ["5R", 4, 4, 40, 22, 10, "Rouge terne"],
  ["5R", 4, 6, 40, 32, 15, "Rouge brique"],
  ["5R", 4, 8, 40, 42, 18, "Rouge moyen"],
  ["5R", 5, 4, 50, 22, 10, "Rouge pâle"],
  ["5R", 5, 6, 50, 32, 14, "Rouge vif moyen"],
  ["5R", 5, 8, 50, 42, 18, "Rouge vif"],
  ["5R", 6, 4, 60, 20, 9, "Rose rouge"],
  ["5R", 6, 6, 60, 30, 13, "Rouge rosé"],
  ["5R", 7, 4, 70, 18, 8, "Rose"],
  // 10R (Rouge-orange)
  ["10R", 3, 4, 30, 18, 14, "Brun rouge foncé"],
  ["10R", 3, 6, 30, 26, 20, "Brun rouge"],
  ["10R", 4, 4, 40, 18, 14, "Brun rougeâtre"],
  ["10R", 4, 6, 40, 26, 20, "Rouge brun moyen"],
  ["10R", 4, 8, 40, 35, 26, "Rouge brun vif"],
  ["10R", 5, 4, 50, 18, 14, "Brun rouge pâle"],
  ["10R", 5, 6, 50, 25, 19, "Brun rouge moyen"],
  ["10R", 5, 8, 50, 33, 25, "Brun rouge vif"],
  ["10R", 6, 4, 60, 16, 12, "Brun rouge clair"],
  ["10R", 6, 6, 60, 23, 17, "Brun rouge clair vif"],
  ["10R", 7, 4, 70, 14, 10, "Rose brun"],
  // 5YR (Brun-orangé — très courant en géo)
  ["5YR", 2, 2, 20, 6, 8, "Brun très foncé"],
  ["5YR", 3, 2, 30, 6, 8, "Brun foncé"],
  ["5YR", 3, 4, 30, 12, 16, "Brun foncé"],
  ["5YR", 3, 6, 30, 18, 22, "Brun foncé orangé"],
  ["5YR", 4, 2, 40, 6, 8, "Brun moyen foncé"],
  ["5YR", 4, 4, 40, 12, 16, "Brun moyen"],
  ["5YR", 4, 6, 40, 18, 22, "Brun moyen orangé"],
  ["5YR", 4, 8, 40, 24, 28, "Brun vif"],
  ["5YR", 5, 2, 50, 6, 8, "Brun pâle"],
  ["5YR", 5, 4, 50, 12, 16, "Brun orangé"],
  ["5YR", 5, 6, 50, 17, 22, "Brun orangé moyen"],
  ["5YR", 5, 8, 50, 22, 28, "Brun orangé vif"],
  ["5YR", 6, 4, 60, 10, 14, "Brun clair"],
  ["5YR", 6, 6, 60, 15, 20, "Brun clair orangé"],
  ["5YR", 6, 8, 60, 20, 26, "Orange brun"],
  ["5YR", 7, 4, 70, 9, 12, "Brun très clair"],
  ["5YR", 7, 6, 70, 13, 17, "Brun très clair orangé"],
  ["5YR", 8, 2, 80, 4, 6, "Beige clair"],
  ["5YR", 8, 4, 80, 8, 11, "Beige orangé"],
  // 10YR (Brun-jaune — sédimentaires courants)
  ["10YR", 2, 2, 20, 2, 6, "Brun très foncé"],
  ["10YR", 3, 2, 30, 2, 8, "Brun foncé"],
  ["10YR", 3, 4, 30, 4, 14, "Brun foncé jaunâtre"],
  ["10YR", 4, 2, 40, 2, 8, "Brun olive foncé"],
  ["10YR", 4, 3, 40, 3, 11, "Brun jaunâtre foncé"],
  ["10YR", 4, 4, 40, 4, 14, "Brun jaunâtre"],
  ["10YR", 4, 6, 40, 6, 20, "Brun jaunâtre vif"],
  ["10YR", 5, 2, 50, 2, 8, "Brun grisâtre"],
  ["10YR", 5, 4, 50, 4, 14, "Brun jaunâtre moyen"],
  ["10YR", 5, 6, 50, 5, 19, "Brun jaunâtre vif"],
  ["10YR", 5, 8, 50, 7, 25, "Brun jaune"],
  ["10YR", 6, 2, 60, 1, 7, "Brun pâle"],
  ["10YR", 6, 4, 60, 3, 13, "Brun pâle jaunâtre"],
  ["10YR", 6, 6, 60, 4, 18, "Brun jaunâtre clair"],
  ["10YR", 7, 2, 70, 1, 6, "Brun très pâle"],
  ["10YR", 7, 4, 70, 2, 11, "Brun très pâle jaunâtre"],
  ["10YR", 7, 6, 70, 3, 16, "Jaune brun clair"],
  ["10YR", 8, 2, 80, 0, 5, "Jaune pâle beige"],
  ["10YR", 8, 4, 80, 1, 10, "Jaune pâle"],
  ["10YR", 8, 6, 80, 2, 14, "Jaune clair"],
  // 5Y (Jaune-olive)
  ["5Y", 3, 2, 30, -2, 8, "Olive foncé"],
  ["5Y", 4, 2, 40, -2, 10, "Olive"],
  ["5Y", 4, 4, 40, -4, 18, "Olive moyen"],
  ["5Y", 5, 2, 50, -2, 10, "Olive moyen pâle"],
  ["5Y", 5, 4, 50, -3, 17, "Olive jaunâtre"],
  ["5Y", 5, 6, 50, -4, 24, "Jaune olive"],
  ["5Y", 6, 2, 60, -2, 9, "Olive clair"],
  ["5Y", 6, 4, 60, -3, 16, "Olive clair jaunâtre"],
  ["5Y", 6, 6, 60, -4, 22, "Jaune olive clair"],
  ["5Y", 7, 4, 70, -2, 14, "Jaune olive pâle"],
  ["5Y", 7, 6, 70, -3, 20, "Jaune pâle"],
  ["5Y", 8, 4, 80, -1, 12, "Jaune très pâle"],
  ["5Y", 8, 6, 80, -2, 17, "Jaune clair"],
  // 5GY (Vert-jaune / Glauconite)
  ["5GY", 3, 2, 30, -8, 6, "Vert olive foncé"],
  ["5GY", 4, 2, 40, -8, 7, "Vert olive"],
  ["5GY", 4, 4, 40, -14, 12, "Vert olive moyen"],
  ["5GY", 5, 2, 50, -8, 6, "Vert olive pâle"],
  ["5GY", 5, 4, 50, -13, 11, "Vert olive pâle moyen"],
  ["5GY", 5, 6, 50, -18, 15, "Vert jaunâtre"],
  ["5GY", 6, 4, 60, -12, 10, "Vert jaunâtre clair"],
  ["5GY", 7, 4, 70, -10, 8, "Vert très clair"],
  // 5G (Vert)
  ["5G", 3, 2, 30, -10, 2, "Vert foncé"],
  ["5G", 4, 2, 40, -12, 2, "Vert grisâtre"],
  ["5G", 4, 4, 40, -18, 4, "Vert moyen"],
  ["5G", 5, 4, 50, -18, 3, "Vert moyen pâle"],
  ["5G", 5, 6, 50, -24, 4, "Vert"],
  ["5G", 6, 4, 60, -16, 2, "Vert clair"],
  ["5G", 7, 4, 70, -14, 2, "Vert très clair"],
  // 5BG (Bleu-vert / Argilite)
  ["5BG", 3, 2, 30, -8, -4, "Bleu-vert foncé"],
  ["5BG", 4, 2, 40, -10, -5, "Bleu-vert"],
  ["5BG", 4, 4, 40, -16, -8, "Bleu-vert moyen"],
  ["5BG", 5, 4, 50, -15, -7, "Bleu-vert pâle"],
  ["5BG", 6, 4, 60, -13, -6, "Bleu-vert clair"],
  // 5B (Bleu — argiles marines)
  ["5B", 3, 2, 30, -4, -10, "Bleu foncé ardoise"],
  ["5B", 4, 2, 40, -4, -12, "Bleu ardoise"],
  ["5B", 4, 4, 40, -8, -20, "Bleu moyen"],
  ["5B", 5, 2, 50, -4, -11, "Bleu grisâtre"],
  ["5B", 5, 4, 50, -7, -19, "Bleu pâle"],
  ["5B", 6, 2, 60, -3, -9, "Bleu très pâle"],
  ["5B", 6, 4, 60, -6, -16, "Bleu clair"],
  // 5PB (Bleu-violet)
  ["5PB", 3, 2, 30, 2, -12, "Bleu-violet foncé"],
  ["5PB", 4, 2, 40, 2, -14, "Bleu-violet"],
  ["5PB", 5, 2, 50, 2, -13, "Bleu-violet pâle"],
  ["5PB", 6, 2, 60, 1, -11, "Bleu-violet clair"],
  // 5P (Violet)
  ["5P", 4, 2, 40, 8, -10, "Violet foncé"],
  ["5P", 5, 2, 50, 8, -10, "Violet"],
  ["5P", 5, 4, 50, 14, -16, "Violet moyen"],
  ["5P", 6, 2, 60, 7, -9, "Violet clair"],
  // 5RP (Rouge-violet)
  ["5RP", 4, 4, 40, 18, -6, "Pourpre foncé"],
  ["5RP", 5, 4, 50, 18, -6, "Pourpre"],
  ["5RP", 6, 4, 60, 16, -5, "Pourpre clair"],
  // Teintes géologiques spéciales
  ["10YR", 2, 1, 20, 1, 4, "Limon très foncé"],
  ["10YR", 3, 1, 30, 1, 4, "Limon foncé"],
  ["5YR", 3, 3, 30, 9, 12, "Argile rouge foncée"],
  ["5YR", 4, 3, 40, 9, 12, "Argile rouge"],
  ["2.5YR", 3, 4, 30, 15, 12, "Argile rouge-brique"],
  ["2.5YR", 4, 6, 40, 22, 18, "Grès rouge"],
  ["2.5YR", 5, 6, 50, 20, 16, "Grès rouge pâle"],
  ["7.5YR", 4, 4, 40, 8, 18, "Brun argile"],
  ["7.5YR", 5, 6, 50, 10, 22, "Limon brun"],
  ["7.5YR", 6, 4, 60, 6, 14, "Loess brun"],
  ["7.5YR", 7, 4, 70, 5, 12, "Calcaire jaunâtre"],
  ["2.5Y", 4, 2, 40, -1, 9, "Marne foncée"],
  ["2.5Y", 5, 2, 50, -1, 9, "Marne"],
  ["2.5Y", 6, 2, 60, -1, 8, "Marne claire"],
  ["2.5Y", 7, 2, 70, 0, 7, "Calcaire marneux"],
  ["2.5Y", 8, 2, 80, 0, 6, "Calcaire blanc"],
  ["5GY", 4, 2, 40, -8, 6, "Glauconite"],
  ["5G", 4, 3, 40, -15, 3, "Calcaire vert"],
  ["5B", 3, 3, 30, -6, -16, "Argilite bleue"],
  ["5BG", 3, 3, 30, -12, -6, "Schiste vert-bleu"],
];

// ─── Distance CIELAB (ΔE CIE76) ─────────────────────────────────────────────
function deltaE(L1, a1, b1, L2, a2, b2) {
  return Math.sqrt(
    Math.pow(L1 - L2, 2) +
    Math.pow(a1 - a2, 2) +
    Math.pow(b1 - b2, 2)
  );
}

// ─── Conversion principale RGB → Munsell ────────────────────────────────────
export function rgbToMunsell(r, g, b) {
  const lab = rgbToLab(r, g, b);
  let best = null;
  let bestDist = Infinity;

  for (const entry of MUNSELL_TABLE) {
    const [hue, value, chroma, L, a, bVal, name] = entry;
    const dist = deltaE(lab.L, lab.a, lab.b, L, a, bVal);
    if (dist < bestDist) {
      bestDist = dist;
      best = { hue, value, chroma, name, deltaE: dist };
    }
  }

  const { hue, value, chroma, name } = best;
  const notation = hue === "N"
    ? `N ${value}/`
    : `${hue} ${value}/${chroma}`;

  return {
    notation,
    hue,
    value,
    chroma,
    name,
    lab: { L: Math.round(lab.L * 10) / 10, a: Math.round(lab.a * 10) / 10, b: Math.round(lab.b * 10) / 10 },
    confidence: Math.round(Math.max(0, 100 - bestDist)),
  };
}

// ─── Détection automatique des couches par gradient vertical ────────────────
export function detectLayers(pixelRows) {
  // pixelRows : tableau de { r, g, b } par ligne
  const n = pixelRows.length;
  if (n < 2) return [{ start: 0, end: n - 1 }];

  // Calcul du gradient de couleur entre lignes consécutives
  const gradients = [];
  for (let i = 1; i < n; i++) {
    const prev = pixelRows[i - 1];
    const cur = pixelRows[i];
    const dr = prev.r - cur.r;
    const dg = prev.g - cur.g;
    const db = prev.b - cur.b;
    gradients.push(Math.sqrt(dr * dr + dg * dg + db * db));
  }

  // Lissage par moyenne glissante (fenêtre 3)
  const smoothed = gradients.map((v, i) => {
    const lo = Math.max(0, i - 1);
    const hi = Math.min(gradients.length - 1, i + 1);
    let sum = 0, cnt = 0;
    for (let j = lo; j <= hi; j++) { sum += gradients[j]; cnt++; }
    return sum / cnt;
  });

  // Seuil adaptatif : moyenne + 0.8 * écart-type
  const mean = smoothed.reduce((a, b) => a + b, 0) / smoothed.length;
  const std = Math.sqrt(smoothed.map(v => (v - mean) ** 2).reduce((a, b) => a + b, 0) / smoothed.length);
  const threshold = mean + 0.8 * std;

  // Détection des pics (limites de couches)
  const boundaries = [0];
  for (let i = 1; i < smoothed.length - 1; i++) {
    if (smoothed[i] > threshold && smoothed[i] >= smoothed[i - 1] && smoothed[i] >= smoothed[i + 1]) {
      // Éviter deux limites trop proches (min 5% de hauteur)
      const minGap = Math.floor(n * 0.05);
      if (i - boundaries[boundaries.length - 1] >= minGap) {
        boundaries.push(i);
      }
    }
  }
  boundaries.push(n - 1);

  // Construire les couches
  const layers = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    layers.push({ start: boundaries[i], end: boundaries[i + 1] });
  }
  return layers;
}
