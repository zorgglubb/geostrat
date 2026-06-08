/**
 * MetadataModal.js
 * Modal de saisie des métadonnées de terrain (localisation, opérateur, formation, etc.)
 */

import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, StyleSheet, TextInput,
  TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform
} from 'react-native';

const FIELDS = [
  { key: 'location', label: 'Localisation GPS / Lieu-dit', placeholder: 'ex: Falaise de Biarritz, 43.48°N 1.55°W', icon: '📍' },
  { key: 'operator', label: 'Opérateur / Géologue', placeholder: 'Nom et prénom', icon: '👤' },
  { key: 'fieldDate', label: 'Date de terrain', placeholder: 'ex: 02/06/2026', icon: '📅' },
  { key: 'formation', label: 'Formation géologique', placeholder: 'ex: Flysch du Crétacé supérieur', icon: '🗺' },
  { key: 'age', label: 'Âge estimé', placeholder: 'ex: Campanien (~75 Ma)', icon: '⏳' },
  { key: 'azimuth', label: 'Azimut de la coupe', placeholder: 'ex: N120°E', icon: '🧭' },
  { key: 'notes', label: 'Observations de terrain', placeholder: 'Pendage, faciès, fossiles…', icon: '📝', multiline: true },
];

export default function MetadataModal({ visible, metadata, onSave, onClose }) {
  const [form, setForm] = useState({});

  useEffect(() => {
    if (visible) setForm(metadata || {});
  }, [visible, metadata]);

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }));

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>📋 Métadonnées du relevé</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            {FIELDS.map(field => (
              <View key={field.key} style={styles.fieldWrap}>
                <Text style={styles.label}>{field.icon}  {field.label}</Text>
                <TextInput
                  style={[styles.input, field.multiline && styles.inputMulti]}
                  value={form[field.key] || ''}
                  onChangeText={v => update(field.key, v)}
                  placeholder={field.placeholder}
                  placeholderTextColor="#bbb"
                  multiline={field.multiline}
                  numberOfLines={field.multiline ? 3 : 1}
                />
              </View>
            ))}
          </ScrollView>
          <View style={styles.footer}>
            <TouchableOpacity style={styles.saveBtn} onPress={() => onSave(form)}>
              <Text style={styles.saveBtnText}>✅  Enregistrer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f4' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#0F6E56', padding: 16, paddingTop: Platform.OS === 'ios' ? 52 : 16,
  },
  title: { color: '#fff', fontSize: 17, fontWeight: '700' },
  closeBtn: { padding: 4 },
  closeText: { color: 'rgba(255,255,255,0.8)', fontSize: 20 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  fieldWrap: { backgroundColor: '#fff', borderRadius: 10, padding: 12, elevation: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3 },
  label: { fontSize: 12, fontWeight: '600', color: '#0F6E56', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4 },
  input: { fontSize: 14, color: '#1a1a2e', borderBottomWidth: 1, borderBottomColor: '#e0e0e0', paddingVertical: 6 },
  inputMulti: { minHeight: 70, textAlignVertical: 'top', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6, padding: 8, borderBottomWidth: 1 },
  footer: { padding: 16, backgroundColor: '#fff', borderTopWidth: 0.5, borderTopColor: '#ddd' },
  saveBtn: { backgroundColor: '#1D9E75', borderRadius: 12, padding: 14, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
