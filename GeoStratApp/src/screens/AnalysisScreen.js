import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  ScrollView, ActivityIndicator, Alert, Dimensions, Platform
} from 'react-native';
import Svg, { Rect, Text as SvgText, Circle, Line } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import { analyzeImage } from '../utils/imageAnalyzer';
import { exportToPDF, sharePDF } from '../utils/pdfExport';
import LayerCard from '../components/LayerCard';
import MetadataModal from '../components/MetadataModal';

const { width: SCREEN_W } = Dimensions.get('window');
const IMAGE_W = SCREEN_W - 32;
const COLS = 3, ROWS = 6;

export default function AnalysisScreen() {
  const [imageUri, setImageUri] = useState(null);
  const [imageDims, setImageDims] = useState({ width: 1, height: 1 });
  const [layers, setLayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [analyzed, setAnalyzed] = useState(false);
  const [nClusters, setNClusters] = useState(15);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [showMeta, setShowMeta] = useState(false);
  const [metadata, setMetadata] = useState({});
  const [highlightId, setHighlightId] = useState(null);

  const pickImage = useCallback(async (fromCamera) => {
    const permFn = fromCamera
      ? ImagePicker.requestCameraPermissionsAsync
      : ImagePicker.requestMediaLibraryPermissionsAsync;
    const { status } = await permFn();
    if (status !== 'granted') {
      Alert.alert('Permission requise', 'Autorisez l\'accès ' + (fromCamera ? 'à la caméra' : 'à la galerie'));
      return;
    }
    const fn = fromCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await fn({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.9 });
    if (!result.canceled) {
      const asset = result.assets[0];
      setImageUri(asset.uri);
      setImageDims({ width: asset.width || 1, height: asset.height || 1 });
      setLayers([]); setAnalyzed(false); setHighlightId(null);
    }
  }, []);

  const analyze = useCallback(async () => {
    if (!imageUri) return;
    setLoading(true);
    try {
      const result = await analyzeImage(imageUri, nClusters);
      setLayers(result);
      setAnalyzed(true);
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  }, [imageUri, nClusters]);

  const handleExportPDF = useCallback(async () => {
    if (!layers.length) return;
    setExportingPdf(true);
    try {
      const uri = await exportToPDF(layers, imageUri, metadata);
      await sharePDF(uri);
    } catch (e) {
      Alert.alert('Erreur export', e.message);
    } finally {
      setExportingPdf(false);
    }
  }, [layers, imageUri, metadata]);

  const imageDisplayH = imageUri
    ? Math.round(IMAGE_W * (imageDims.height / imageDims.width))
    : 220;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🪨 GeoStrat Munsell</Text>
        <Text style={styles.headerSub}>Analyse chromatique stratigraphique</Text>
      </View>

      {/* Zone image */}
      {!imageUri ? (
        <View style={styles.emptyZone}>
          <Text style={styles.emptyIcon}>📷</Text>
          <Text style={styles.emptyText}>Photo de coupe stratigraphique</Text>
          <Text style={styles.emptyHint}>Les N couleurs les plus représentées{'\n'}sont détectées et annotées sur l'image</Text>
          <View style={styles.btnRow}>
            <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={() => pickImage(true)}>
              <Text style={styles.btnPrimaryText}>📸  Caméra</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={() => pickImage(false)}>
              <Text style={styles.btnSecondaryText}>🖼  Galerie</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.imageWrap, { height: imageDisplayH }]}>
          <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="stretch" />
          {analyzed && layers.length > 0 && (
            <SvgOverlay
              layers={layers}
              containerW={IMAGE_W}
              containerH={imageDisplayH}
              cols={COLS}
              rows={ROWS}
              highlightId={highlightId}
            />
          )}
        </View>
      )}

      {/* Contrôles */}
      {imageUri && (
        <View style={styles.controlsCard}>
          <View style={styles.controlRow}>
            <Text style={styles.controlLabel}>Nombre de couleurs : {nClusters}</Text>
            <View style={styles.stepper}>
              <TouchableOpacity onPress={() => setNClusters(n => Math.max(5, n - 5))} style={styles.stepBtn}>
                <Text style={styles.stepBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.stepVal}>{nClusters}</Text>
              <TouchableOpacity onPress={() => setNClusters(n => Math.min(30, n + 5))} style={styles.stepBtn}>
                <Text style={styles.stepBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.btn, styles.btnPrimary, loading && styles.btnDisabled]}
              onPress={analyze} disabled={loading}
            >
              {loading
                ? <><ActivityIndicator color="#fff" size="small"/><Text style={[styles.btnPrimaryText,{marginLeft:8}]}>Analyse…</Text></>
                : <Text style={styles.btnPrimaryText}>🔬  Analyser</Text>
              }
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, styles.btnSecondary]}
              onPress={() => { setImageUri(null); setLayers([]); setAnalyzed(false); }}>
              <Text style={styles.btnSecondaryText}>🔄  Nouvelle</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Résultats */}
      {analyzed && layers.length > 0 && (
        <>
          {/* Barre proportionnelle */}
          <View style={styles.colorBar}>
            {layers.map(layer => (
              <View key={layer.id} style={[styles.colorBarSeg, { flex: layer.surfacePct, backgroundColor: layer.hex }]} />
            ))}
          </View>

          <View style={styles.resultsHeader}>
            <View>
              <Text style={styles.resultsTitle}>{layers.length} couleurs dominantes</Text>
              <Text style={styles.resultsSub}>Touchez une carte pour la surligner sur l'image</Text>
            </View>
            <View style={styles.actionBtns}>
              <TouchableOpacity style={styles.iconBtn} onPress={() => setShowMeta(true)}>
                <Text style={styles.iconBtnText}>📋</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.iconBtn, styles.iconBtnGreen]}
                onPress={handleExportPDF} disabled={exportingPdf}>
                {exportingPdf
                  ? <ActivityIndicator color="#0F6E56" size="small"/>
                  : <Text style={[styles.iconBtnText,{color:'#0F6E56'}]}>📄 PDF</Text>
                }
              </TouchableOpacity>
            </View>
          </View>

          {layers.map(layer => (
            <TouchableOpacity key={layer.id} onPress={() => setHighlightId(id => id === layer.id ? null : layer.id)}>
              <LayerCard layer={layer} highlighted={highlightId === layer.id} />
            </TouchableOpacity>
          ))}
        </>
      )}

      <MetadataModal
        visible={showMeta}
        metadata={metadata}
        onSave={m => { setMetadata(m); setShowMeta(false); }}
        onClose={() => setShowMeta(false)}
      />
    </ScrollView>
  );
}

// ─── Overlay SVG avec polygones transparents ─────────────────────────────────
function SvgOverlay({ layers, containerW, containerH, cols, rows, highlightId }) {
  const cellW = containerW / cols;
  const cellH = containerH / rows;

  // Assigner chaque zone (cellule) à la couche la plus proche par profondeur
  const zoneAssignments = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const depthFrac = (row + 0.5) / rows;
      // Trouver la couche dont la profondeur est la plus proche
      let bestLayer = layers[0];
      let bestDist = Math.abs(layers[0].depthPct/100 - depthFrac);
      for (const l of layers) {
        const d = Math.abs(l.depthPct/100 - depthFrac);
        if (d < bestDist) { bestDist = d; bestLayer = l; }
      }
      zoneAssignments.push({ row, col, layer: bestLayer });
    }
  }

  return (
    <Svg width={containerW} height={containerH} style={StyleSheet.absoluteFill}>
      {zoneAssignments.map(({ row, col, layer }) => {
        const x = col * cellW;
        const y = row * cellH;
        const isHighlighted = highlightId === layer.id;
        const opacity = isHighlighted ? 0.55 : 0.25;
        const textColor = layer.munsell.value < 5 ? '#ffffff' : '#000000';
        const fontSize = Math.min(cellW, cellH) * 0.18;

        return (
          <React.Fragment key={`${row}-${col}`}>
            {/* Polygone coloré transparent */}
            <Rect
              x={x + 1} y={y + 1}
              width={cellW - 2} height={cellH - 2}
              fill={layer.hex}
              fillOpacity={opacity}
              stroke={layer.hex}
              strokeWidth={isHighlighted ? 2 : 1}
              strokeOpacity={0.8}
              rx={3}
            />
            {/* Texte Munsell centré dans la zone */}
            <SvgText
              x={x + cellW / 2}
              y={y + cellH / 2 - fontSize * 0.3}
              fontSize={fontSize}
              fontWeight="bold"
              fill={textColor}
              fillOpacity={0.9}
              textAnchor="middle"
              fontFamily={Platform.OS === 'ios' ? 'Courier' : 'monospace'}
            >
              {layer.munsell.notation}
            </SvgText>
            {/* % de surface */}
            <SvgText
              x={x + cellW / 2}
              y={y + cellH / 2 + fontSize * 1.1}
              fontSize={fontSize * 0.85}
              fill={textColor}
              fillOpacity={0.75}
              textAnchor="middle"
            >
              {layer.surfacePct}%
            </SvgText>
          </React.Fragment>
        );
      })}

      {/* Lignes de grille */}
      {Array.from({length: cols - 1}, (_, i) => (
        <Line key={`v${i}`}
          x1={(i+1)*cellW} y1={0} x2={(i+1)*cellW} y2={containerH}
          stroke="rgba(255,255,255,0.3)" strokeWidth={0.5}
        />
      ))}
      {Array.from({length: rows - 1}, (_, i) => (
        <Line key={`h${i}`}
          x1={0} y1={(i+1)*cellH} x2={containerW} y2={(i+1)*cellH}
          stroke="rgba(255,255,255,0.4)" strokeWidth={1}
        />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f4' },
  content: { paddingBottom: 40 },
  header: { backgroundColor: '#0F6E56', padding: 16, paddingTop: 52 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 2 },
  emptyZone: { margin: 16, backgroundColor: '#fff', borderRadius: 12, padding: 32, alignItems: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: '#c9e8dd' },
  emptyIcon: { fontSize: 48, marginBottom: 8 },
  emptyText: { fontSize: 16, color: '#333', marginBottom: 6, textAlign: 'center', fontWeight: '600' },
  emptyHint: { fontSize: 12, color: '#888', marginBottom: 20, textAlign: 'center', lineHeight: 18 },
  imageWrap: { marginHorizontal: 16, marginTop: 16, borderRadius: 10, overflow: 'hidden', position: 'relative' },
  controlsCard: { margin: 16, backgroundColor: '#fff', borderRadius: 12, padding: 16, elevation: 1 },
  controlRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  controlLabel: { fontSize: 14, color: '#333', fontWeight: '600', flex: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: { width: 34, height: 34, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 20, color: '#0F6E56', lineHeight: 24 },
  stepVal: { fontSize: 18, fontWeight: '700', width: 32, textAlign: 'center', color: '#0F6E56' },
  btnRow: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  btnPrimary: { backgroundColor: '#1D9E75' },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  btnSecondary: { backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#ddd' },
  btnSecondaryText: { color: '#333', fontWeight: '600', fontSize: 15 },
  btnDisabled: { opacity: 0.6 },
  colorBar: { flexDirection: 'row', height: 12, marginHorizontal: 16, marginTop: 16, borderRadius: 6, overflow: 'hidden' },
  colorBarSeg: { height: '100%' },
  resultsHeader: { marginHorizontal: 16, marginTop: 8, marginBottom: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resultsTitle: { fontSize: 16, fontWeight: '700', color: '#0F6E56' },
  resultsSub: { fontSize: 11, color: '#999', marginTop: 1 },
  actionBtns: { flexDirection: 'row', gap: 8 },
  iconBtn: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd' },
  iconBtnGreen: { borderColor: '#1D9E75' },
  iconBtnText: { fontSize: 13, color: '#555' },
});
