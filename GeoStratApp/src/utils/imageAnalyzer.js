/**
 * imageAnalyzer.js — extraction couleurs NATIVE via react-native-image-colors
 * + K-means CIELAB pour regrouper les couleurs dominantes
 *
 * react-native-image-colors utilise les APIs natives Android (Palette API)
 * et iOS (UIImageColors) → couleurs RÉELLES, pas de décodage JS.
 *
 * Pour obtenir plus de couleurs, on découpe l'image en zones et on
 * appelle getColors() sur chaque zone.
 */

import * as ImageManipulator from 'expo-image-manipulator';
import { getColors } from 'react-native-image-colors';
import { rgbToMunsell, rgbToLab } from './munsellConverter';

export function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0,2), 16),
    g: parseInt(h.substring(2,4), 16),
    b: parseInt(h.substring(4,6), 16),
  };
}

// Grille de découpage : 3 colonnes x 6 lignes = 18 zones
const COLS = 3;
const ROWS = 6;

export async function analyzeImage(imageUri, nClusters = 20) {
  // Obtenir dimensions originales
  const orig = await ImageManipulator.manipulateAsync(
    imageUri, [],
    { format: ImageManipulator.SaveFormat.JPEG }
  );
  const W = orig.width, H = orig.height;
  const cellW = Math.floor(W / COLS);
  const cellH = Math.floor(H / ROWS);

  const allSamples = [];

  // Extraire les couleurs de chaque zone via Palette API native
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      try {
        // Crop la zone
        const cropped = await ImageManipulator.manipulateAsync(
          imageUri,
          [{
            crop: {
              originX: col * cellW,
              originY: row * cellH,
              width: cellW,
              height: cellH,
            }
          }],
          { format: ImageManipulator.SaveFormat.JPEG, compress: 0.8 }
        );

        // Lire les couleurs natives (Android Palette API)
        const colors = await getColors(cropped.uri, {
          fallback: '#888888',
          cache: false,
          pixelSpacing: 5,
        });

        // Android retourne : dominant, average, vibrant, darkVibrant,
        // lightVibrant, muted, darkMuted, lightMuted
        const colorKeys = [
          'dominant', 'average', 'vibrant', 'darkVibrant',
          'lightVibrant', 'muted', 'darkMuted', 'lightMuted',
          'primary', 'secondary', 'background', 'detail',
        ];

        const depthFrac = (row + 0.5) / ROWS;

        for (const key of colorKeys) {
          const hex = colors[key];
          if (hex && typeof hex === 'string' && hex.startsWith('#')) {
            const rgb = hexToRgb(hex);
            // Filtrer les couleurs aberrantes (trop sombres ou trop claires)
            if (rgb.r + rgb.g + rgb.b > 30 && rgb.r + rgb.g + rgb.b < 740) {
              allSamples.push({ ...rgb, depthFrac });
            }
          }
        }
      } catch(e) {
        // Ignorer les erreurs de zones individuelles
      }
    }
  }

  if (allSamples.length < 5) {
    throw new Error(`Extraction échouée (${allSamples.length} couleurs). Réessayez avec une photo plus lumineuse.`);
  }

  // K-means CIELAB sur les couleurs extraites
  const labPixels = allSamples.map(s => {
    const lab = rgbToLab(s.r, s.g, s.b);
    return [lab.L, lab.a, lab.b, s.r, s.g, s.b, s.depthFrac];
  });

  const k = Math.min(nClusters, Math.floor(allSamples.length / 2));
  const clusters = kMeans(labPixels, k, 30);
  clusters.sort((a, b) => b.size - a.size);

  return clusters
    .filter(c => c.size > 0)
    .map((cluster, index) => {
      const { r, g, b } = cluster.centerRGB;
      return {
        id: index + 1,
        rank: index + 1,
        surfacePct: Math.max(1, Math.round((cluster.size / allSamples.length) * 100)),
        depthPct: Math.round(cluster.avgDepth * 100),
        rgb: { r, g, b },
        hex: rgbToHex(r, g, b),
        munsell: rgbToMunsell(r, g, b),
        pixelCount: cluster.size,
      };
    })
    .filter(c => c.surfacePct >= 1);
}

// ─── K-means++ CIELAB ────────────────────────────────────────────────────────

function kMeans(labPixels, k, maxIter) {
  const n = labPixels.length;
  if (n === 0 || k === 0) return [];
  k = Math.min(k, n);
  const centroids = initKMeansPlusPlus(labPixels, k);
  const assignments = new Int32Array(n);

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      const px = labPixels[i];
      let bestDist = Infinity, bestK = 0;
      for (let j = 0; j < k; j++) {
        const c = centroids[j];
        const d = (px[0]-c[0])**2+(px[1]-c[1])**2+(px[2]-c[2])**2;
        if (d < bestDist) { bestDist = d; bestK = j; }
      }
      if (assignments[i] !== bestK) { assignments[i] = bestK; changed = true; }
    }
    if (!changed) break;

    const sums = Array.from({length:k},()=>[0,0,0,0,0,0,0]);
    const counts = new Int32Array(k);
    for (let i = 0; i < n; i++) {
      const j = assignments[i];
      for (let d = 0; d < 7; d++) sums[j][d] += labPixels[i][d];
      counts[j]++;
    }
    for (let j = 0; j < k; j++) {
      if (counts[j] > 0) centroids[j] = [
        sums[j][0]/counts[j], sums[j][1]/counts[j], sums[j][2]/counts[j]
      ];
    }
  }

  const cd = Array.from({length:k},()=>({size:0,sumR:0,sumG:0,sumB:0,depthSum:0}));
  for (let i = 0; i < n; i++) {
    const j = assignments[i];
    cd[j].size++;
    cd[j].sumR += labPixels[i][3];
    cd[j].sumG += labPixels[i][4];
    cd[j].sumB += labPixels[i][5];
    cd[j].depthSum += labPixels[i][6];
  }

  return cd.map(c => ({
    size: c.size,
    centerRGB: c.size > 0
      ? { r: Math.round(c.sumR/c.size), g: Math.round(c.sumG/c.size), b: Math.round(c.sumB/c.size) }
      : { r: 128, g: 128, b: 128 },
    avgDepth: c.size > 0 ? c.depthSum/c.size : 0.5,
  }));
}

function initKMeansPlusPlus(pixels, k) {
  const n = pixels.length;
  const centroids = [pixels[Math.floor(Math.random()*n)].slice(0,3)];
  for (let c = 1; c < k; c++) {
    const dists = pixels.map(px => {
      let minD = Infinity;
      for (const cent of centroids) {
        const d = (px[0]-cent[0])**2+(px[1]-cent[1])**2+(px[2]-cent[2])**2;
        if (d < minD) minD = d;
      }
      return minD;
    });
    const total = dists.reduce((a,b)=>a+b,0);
    let rand = Math.random()*total, chosen = 0;
    for (let i = 0; i < n; i++) { rand -= dists[i]; if (rand <= 0) { chosen = i; break; } }
    centroids.push(pixels[chosen].slice(0,3));
  }
  return centroids;
}
