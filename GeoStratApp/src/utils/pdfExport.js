/**
 * pdfExport.js
 * Génération du rapport PDF géologique.
 * L'image est encodée en base64 et intégrée directement dans le HTML.
 * Les points colorés avec notation Munsell sont dessinés via Canvas dans le HTML.
 */

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

// Convertir une URI locale en base64 data URL
async function uriToBase64DataUrl(uri) {
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    // Détecter le type mime depuis l'extension
    const ext = uri.split('.').pop().toLowerCase();
    const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
    return `data:${mime};base64,${base64}`;
  } catch (e) {
    return null;
  }
}

export async function exportToPDF(layers, imageUri, metadata = {}) {
  const date = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
  const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  // Encoder l'image en base64 pour l'intégrer dans le HTML
  let imageDataUrl = null;
  if (imageUri) {
    imageDataUrl = await uriToBase64DataUrl(imageUri);
  }

  // Tableau des résultats
  const rowsHtml = layers.map(layer => `
    <tr>
      <td style="text-align:center;font-weight:700">${layer.id}</td>
      <td style="text-align:center">
        <div style="width:28px;height:28px;border-radius:6px;background:${layer.hex};
          border:1px solid rgba(0,0,0,0.15);margin:auto"></div>
      </td>
      <td class="mono">${layer.munsell.notation}</td>
      <td>${layer.munsell.name}</td>
      <td style="text-align:center">${layer.munsell.value}</td>
      <td style="text-align:center">${layer.munsell.chroma}</td>
      <td style="text-align:center;font-weight:700;color:#0F6E56">${layer.surfacePct}%</td>
      <td class="mono" style="font-size:9px">${layer.rgb.r}, ${layer.rgb.g}, ${layer.rgb.b}</td>
      <td style="text-align:center">${layer.munsell.confidence}%</td>
    </tr>
  `).join('');

  // Barre de couleurs proportionnelle (top 10)
  const colorBarHtml = layers.slice(0, 15).map(l =>
    `<div style="flex:${l.surfacePct};background:${l.hex};height:100%"></div>`
  ).join('');

  // Données JSON pour le canvas JS (points sur l'image)
  const layersJson = JSON.stringify(layers.map(l => ({
    hex: l.hex,
    notation: l.munsell.notation,
    value: l.munsell.value,
    surfacePct: l.surfacePct,
    depthPct: l.depthPct,
  })));

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Rapport GeoStrat Munsell</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1a1a2e; padding: 24px; font-size: 11px; }
  .header { display:flex; align-items:center; justify-content:space-between; border-bottom:2.5px solid #1D9E75; padding-bottom:12px; margin-bottom:16px; }
  .header h1 { font-size:22px; font-weight:800; color:#0F6E56; }
  .header .sub { font-size:11px; color:#666; margin-top:3px; }
  .badge { background:#1D9E75; color:white; padding:3px 9px; border-radius:4px; font-size:9px; font-weight:800; letter-spacing:0.5px; }
  .section { font-size:13px; font-weight:700; color:#0F6E56; margin:16px 0 8px; border-left:3px solid #1D9E75; padding-left:8px; }
  .meta-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-bottom:14px; }
  .meta-card { background:#f5faf8; border:1px solid #c9e8dd; border-radius:6px; padding:8px 10px; }
  .meta-card .lbl { font-size:9px; color:#0F6E56; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; }
  .meta-card .val { font-size:12px; font-weight:600; color:#1a1a2e; margin-top:2px; }

  /* Zone image + annotations */
  .img-wrap { position:relative; display:inline-block; width:100%; margin-bottom:4px; }
  .img-wrap img { width:100%; height:auto; display:block; border-radius:6px; border:1px solid #ddd; }
  #annotCanvas { position:absolute; top:0; left:0; width:100%; height:100%; }

  /* Barre couleurs */
  .color-bar { display:flex; height:14px; border-radius:6px; overflow:hidden; margin-bottom:14px; border:1px solid rgba(0,0,0,0.08); }

  /* Stats */
  .stats { display:flex; gap:10px; margin-bottom:12px; }
  .stat { flex:1; background:#f5faf8; border-radius:8px; padding:10px; text-align:center; border:1px solid #c9e8dd; }
  .stat .n { font-size:22px; font-weight:800; color:#0F6E56; }
  .stat .l { font-size:9px; color:#666; margin-top:2px; text-transform:uppercase; letter-spacing:0.3px; }

  /* Tableau */
  table { width:100%; border-collapse:collapse; }
  th { background:#0F6E56; color:white; padding:6px 5px; text-align:left; font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:0.3px; }
  td { padding:5px 5px; border-bottom:1px solid #eee; vertical-align:middle; font-size:10px; }
  tr:nth-child(even) td { background:#f9f9f9; }
  .mono { font-family:'Courier New',monospace; font-size:11px; font-weight:700; }

  .note { background:#fff9e6; border:1px solid #f0d060; border-radius:6px; padding:8px 10px; margin-top:14px; font-size:9px; color:#856404; line-height:1.5; }
  .footer { margin-top:16px; border-top:1px solid #ddd; padding-top:8px; font-size:9px; color:#aaa; display:flex; justify-content:space-between; }
</style>
</head>
<body>

<div class="header">
  <div>
    <h1>🪨 GeoStrat Munsell</h1>
    <div class="sub">Rapport d'analyse chromatique — K-means CIELAB</div>
  </div>
  <div style="text-align:right">
    <div class="badge">CIELAB ΔE · K-MEANS</div>
    <div style="font-size:9px;color:#999;margin-top:5px">${date} — ${time}</div>
  </div>
</div>

<div class="section">Métadonnées du relevé</div>
<div class="meta-grid">
  <div class="meta-card"><div class="lbl">Localisation</div><div class="val">${metadata.location || '—'}</div></div>
  <div class="meta-card"><div class="lbl">Opérateur</div><div class="val">${metadata.operator || '—'}</div></div>
  <div class="meta-card"><div class="lbl">Date terrain</div><div class="val">${metadata.fieldDate || date}</div></div>
  <div class="meta-card"><div class="lbl">Formation</div><div class="val">${metadata.formation || '—'}</div></div>
  <div class="meta-card"><div class="lbl">Âge estimé</div><div class="val">${metadata.age || '—'}</div></div>
  <div class="meta-card"><div class="lbl">Azimut</div><div class="val">${metadata.azimuth || '—'}</div></div>
</div>

${imageDataUrl ? `
<div class="section">Photo annotée de la coupe</div>
<div class="img-wrap">
  <img id="coupe-img" src="${imageDataUrl}" alt="Coupe stratigraphique" crossorigin="anonymous" />
  <canvas id="annotCanvas"></canvas>
</div>
` : ''}

<div class="section">Composition chromatique</div>
<div class="color-bar">${colorBarHtml}</div>

<div class="stats">
  <div class="stat"><div class="n">${layers.length}</div><div class="l">Couleurs détectées</div></div>
  <div class="stat"><div class="n">${Math.round(layers.reduce((a,b) => a + b.munsell.confidence, 0) / layers.length)}%</div><div class="l">Confiance moy.</div></div>
  <div class="stat"><div class="n">${[...new Set(layers.map(l => l.munsell.hue))].length}</div><div class="l">Teintes distinctes</div></div>
  <div class="stat"><div class="n">${layers[0]?.surfacePct || 0}%</div><div class="l">1ère couleur</div></div>
</div>

<div class="section">Résultats — Notation Munsell (triés par surface)</div>
<table>
  <thead>
    <tr>
      <th>#</th><th>Couleur</th><th>Munsell</th><th>Lithologie</th>
      <th>V</th><th>C</th><th>Surface</th><th>RVB</th><th>Conf.</th>
    </tr>
  </thead>
  <tbody>${rowsHtml}</tbody>
</table>

${metadata.notes ? `
<div class="section">Observations de terrain</div>
<div style="background:#f9f9f9;border-radius:6px;padding:10px;font-size:11px;line-height:1.6;border:1px solid #eee">${metadata.notes}</div>
` : ''}

<div class="note">
  ⚠️ Valeurs Munsell calculées par correspondance CIELAB ΔE (CIE76) · Algorithme K-means++ ·
  Pour une mesure certifiée, valider avec un colorimètre de terrain (ASTM D1535-14).
</div>

<div class="footer">
  <span>GeoStrat Munsell v1.0</span>
  <span>RGB → XYZ → CIELAB D65 → Table Munsell Renotation</span>
</div>

<script>
// Dessiner les points annotés sur l'image via Canvas
(function() {
  const img = document.getElementById('coupe-img');
  const canvas = document.getElementById('annotCanvas');
  if (!img || !canvas) return;

  const layers = ${layersJson};

  function draw() {
    const W = img.offsetWidth;
    const H = img.offsetHeight;
    if (W === 0 || H === 0) { setTimeout(draw, 100); return; }

    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Pour chaque couleur, placer un point à sa profondeur moyenne
    // et à une position X calculée pour éviter les chevauchements
    const cols = Math.ceil(Math.sqrt(layers.length));
    
    layers.forEach((layer, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      
      // Position X : répartie en colonnes égales
      const x = (col + 0.5) * (W / cols);
      // Position Y : profondeur moyenne du cluster
      const y = (layer.depthPct / 100) * H;

      // Rayon du point proportionnel au % de surface
      const r = Math.max(18, Math.min(36, layer.surfacePct * 1.2));

      // Cercle coloré
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = layer.hex;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Halo sombre pour lisibilité
      ctx.beginPath();
      ctx.arc(x, y, r + 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Texte Munsell dans le cercle
      const textColor = layer.value < 5 ? '#ffffff' : '#000000';
      const fontSize = Math.max(7, Math.min(10, r * 0.45));
      ctx.font = 'bold ' + fontSize + 'px monospace';
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layer.notation, x, y - fontSize * 0.3);

      // % de surface en dessous
      ctx.font = (fontSize - 1) + 'px sans-serif';
      ctx.fillText(layer.surfacePct + '%', x, y + fontSize * 0.8);
    });
  }

  if (img.complete) {
    draw();
  } else {
    img.onload = draw;
  }
  // Relancer au cas où offsetWidth=0 au premier passage
  setTimeout(draw, 300);
})();
</script>

</body>
</html>`;

  try {
    const { uri } = await Print.printToFileAsync({ html, base64: false, width: 595, height: 842 });
    return uri;
  } catch (e) {
    throw new Error('Erreur génération PDF: ' + e.message);
  }
}

export async function sharePDF(uri) {
  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Partage non disponible sur cet appareil');
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Partager le rapport GeoStrat',
    UTI: 'com.adobe.pdf',
  });
}
