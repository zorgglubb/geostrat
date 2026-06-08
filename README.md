# 🪨 GeoStrat Munsell

**Application Android pour géologues — analyse chromatique de coupes stratigraphiques avec notation Munsell via CIELAB**

[![Download APK](https://img.shields.io/badge/Download-APK-0F6E56?style=for-the-badge&logo=android)](https://VOTRE-NOM.github.io/geostrat-munsell/geostrat-munsell.apk)
[![GitHub Pages](https://img.shields.io/badge/Site-GitHub%20Pages-1D9E75?style=for-the-badge)](https://VOTRE-NOM.github.io/geostrat-munsell)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

---

## Présentation

GeoStrat Munsell permet au géologue de terrain de :

1. **Photographier** une coupe stratigraphique avec l'appareil photo du téléphone
2. **Analyser** automatiquement les couleurs dominantes (algorithme K-means CIELAB)
3. **Obtenir** la notation Munsell de chaque couleur (conversion RGB → CIELAB → ΔE)
4. **Visualiser** les zones colorées sur la photo (overlay polygones SVG)
5. **Exporter** un rapport PDF complet avec photo annotée et tableau Munsell

## Fonctionnalités

- 📷 Capture photo (caméra ou galerie)
- 🎨 Détection des N couleurs les plus représentées (K-means++ CIELAB)
- 🔬 Notation Munsell précise (table ASTM D1535, ~120 références géologiques)
- 🗺 Overlay polygones semi-transparents sur la photo
- 📊 Barre de couleurs proportionnelle aux surfaces
- 📄 Export PDF (photo annotée + tableau + métadonnées terrain)
- 📋 Saisie métadonnées : GPS, formation, azimut, âge, opérateur

## Pipeline scientifique

```
Photo terrain
    ↓
Android Palette API (couleurs natives)
    ↓
RGB → XYZ (D65) → CIELAB (L*, a*, b*)
    ↓
K-means++ clustering (espace CIELAB)
    ↓
ΔE CIE76 → Table Munsell Renotation (ASTM D1535)
    ↓
Notation H V/C + nom lithologique
```

## Installation rapide

### Télécharger l'APK (recommandé)

1. Téléchargez `geostrat-munsell.apk` depuis la page [Releases](https://github.com/VOTRE-NOM/geostrat-munsell/releases)
2. Sur Android : **Paramètres → Sécurité → Sources inconnues → Autoriser**
3. Ouvrez l'APK et installez

### Compiler depuis les sources

```bash
# Prérequis : Node.js 20+, compte expo.dev
git clone https://github.com/VOTRE-NOM/geostrat-munsell
cd GeoStratApp
npm install
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

## Structure du projet

```
GeoStratApp/
├── App.js
├── app.json
├── eas.json
├── assets/
│   ├── icon.png
│   ├── adaptive-icon.png
│   └── splash.png
└── src/
    ├── screens/
    │   └── AnalysisScreen.js     ← Écran principal + overlay SVG
    ├── components/
    │   ├── LayerCard.js          ← Carte résultat par couleur
    │   └── MetadataModal.js      ← Saisie métadonnées terrain
    └── utils/
        ├── munsellConverter.js   ← RGB → Munsell (CIELAB)
        ├── imageAnalyzer.js      ← K-means + extraction couleurs
        └── pdfExport.js          ← Rapport PDF
```

## Dépendances principales

| Package | Usage |
|---------|-------|
| `expo` ~51 | Framework React Native |
| `react-native-image-colors` | Extraction couleurs natives (Android Palette API) |
| `expo-image-manipulator` | Crop et resize d'images |
| `react-native-svg` | Overlay polygones sur la photo |
| `expo-print` | Génération PDF |
| `expo-image-picker` | Accès caméra et galerie |

## Limitations

- La table Munsell embarquée contient ~120 entrées (vs 3000+ dans la table complète ASTM)
- L'analyse est optimale avec un éclairage uniforme (éviter les ombres portées)
- Android uniquement (iOS possible avec modifications mineures)

## Licence

MIT — Libre d'utilisation pour la recherche géologique

---

*Conversion RGB→Munsell via CIELAB D65 · Table Munsell Renotation (ASTM D1535) · K-means++ clustering*
