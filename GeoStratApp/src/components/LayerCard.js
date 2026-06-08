import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

export default function LayerCard({ layer }) {
  const [expanded, setExpanded] = useState(false);
  const { id, hex, munsell, rgb, surfacePct, depthPct } = layer;
  const textColor = munsell.value < 5 ? '#fff' : '#222';

  return (
    <TouchableOpacity style={styles.card} onPress={() => setExpanded(e => !e)} activeOpacity={0.85}>
      <View style={styles.row}>

        {/* Swatch avec % de surface */}
        <View style={[styles.swatch, { backgroundColor: hex }]}>
          <Text style={[styles.swatchPct, { color: textColor }]}>{surfacePct}%</Text>
          <Text style={[styles.swatchRank, { color: textColor }]}>#{id}</Text>
        </View>

        {/* Infos */}
        <View style={styles.info}>
          <Text style={styles.munsell}>{munsell.notation}</Text>
          <Text style={styles.name}>{munsell.name}</Text>

          {/* Barre de surface proportionnelle */}
          <View style={styles.barWrap}>
            <View style={[styles.barFill, { width: `${Math.min(surfacePct, 100)}%`, backgroundColor: hex }]} />
          </View>

          <View style={styles.badges}>
            <View style={[styles.badge, styles.surfaceBadge]}>
              <Text style={styles.surfaceBadgeText}>◼ {surfacePct}% surface</Text>
            </View>
            <View style={[styles.badge, styles.confBadge(munsell.confidence)]}>
              <Text style={[styles.badgeText, styles.confText(munsell.confidence)]}>
                {munsell.confidence}% conf.
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.chevron}>{expanded ? '▲' : '▼'}</Text>
      </View>

      {/* Détails */}
      {expanded && (
        <View style={styles.details}>
          <View style={styles.detailGrid}>
            <DetailItem label="Teinte (H)" value={munsell.hue} />
            <DetailItem label="Clarté (V)" value={munsell.value} />
            <DetailItem label="Saturation (C)" value={munsell.chroma} />
            <DetailItem label="L* CIELAB" value={munsell.lab?.L?.toFixed(1)} />
            <DetailItem label="a*" value={munsell.lab?.a?.toFixed(1)} />
            <DetailItem label="b*" value={munsell.lab?.b?.toFixed(1)} />
            <DetailItem label="R" value={rgb.r} />
            <DetailItem label="G" value={rgb.g} />
            <DetailItem label="B" value={rgb.b} />
            <DetailItem label="% surface" value={surfacePct + '%'} />
            <DetailItem label="Prof. moy." value={depthPct + '%'} />
            <DetailItem label="Hex" value={hex.toUpperCase()} />
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}

function DetailItem({ label, value }) {
  return (
    <View style={styles.detailItem}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value ?? '—'}</Text>
    </View>
  );
}

const confBadge = (conf) => ({ backgroundColor: conf >= 70 ? '#e8f5f0' : conf >= 40 ? '#fff9e6' : '#fdecea' });
const confText = (conf) => ({ color: conf >= 70 ? '#0F6E56' : conf >= 40 ? '#856404' : '#b91c1c' });

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginBottom: 8, backgroundColor: '#fff', borderRadius: 12, padding: 12, elevation: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3 },
  row: { flexDirection: 'row', alignItems: 'center' },
  swatch: { width: 52, height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12, borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.1)' },
  swatchPct: { fontSize: 14, fontWeight: '800' },
  swatchRank: { fontSize: 9, opacity: 0.7 },
  info: { flex: 1 },
  munsell: { fontSize: 16, fontWeight: '700', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', color: '#1a1a2e' },
  name: { fontSize: 12, color: '#666', marginTop: 1 },
  barWrap: { height: 5, backgroundColor: '#eee', borderRadius: 3, marginTop: 6, marginBottom: 5, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  badges: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  badge: { borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
  surfaceBadge: { backgroundColor: '#f0f0f0' },
  surfaceBadgeText: { fontSize: 10, color: '#444', fontWeight: '700' },
  badgeText: { fontSize: 10, fontWeight: '600' },
  confBadge,
  confText,
  chevron: { fontSize: 11, color: '#aaa', marginLeft: 4 },
  details: { marginTop: 10, borderTopWidth: 0.5, borderTopColor: '#eee', paddingTop: 10 },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  detailItem: { width: '30%', backgroundColor: '#f7f7f7', borderRadius: 6, padding: 6 },
  detailLabel: { fontSize: 9, color: '#999', textTransform: 'uppercase', letterSpacing: 0.3 },
  detailValue: { fontSize: 12, fontWeight: '600', color: '#1a1a2e', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
});
