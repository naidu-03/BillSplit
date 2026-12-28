import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/ThemeContext';
import { SPACING, RADIUS, glossyCard } from '../lib/theme';
import { useCategories, usePersons, useStoreActions } from '../store/billStore';
import type { ThemeMode } from '../lib/ThemeContext';
import { confirmAction } from '../lib/confirm';
import { WebContainer } from './UI';

export default function SettingsScreen() {
  const { colors: C, mode, setMode } = useTheme();
  const categories = useCategories();
  const persons = usePersons();
  const { addCategory, removeCategory, addPerson, removePerson } = useStoreActions();

  const [newCat, setNewCat] = useState('');
  const [newPerson, setNewPerson] = useState('');
  const [err, setErr] = useState<string | null>(null);

  async function handleAddCat() {
    const name = newCat.trim();
    if (!name) return;
    setErr(null);
    try {
      await addCategory(name);
      setNewCat('');
    } catch (e: any) {
      setErr(e?.message || 'Could not add category');
    }
  }

  async function handleAddPerson() {
    const name = newPerson.trim();
    if (!name) return;
    setErr(null);
    try {
      await addPerson(name);
      setNewPerson('');
    } catch (e: any) {
      setErr(e?.message || 'Could not add person');
    }
  }

  function signOut() {
    confirmAction('Sign out', 'Are you sure you want to sign out?', () => {
      supabase.auth.signOut();
    });
  }

  function confirmDelete(label: string, onConfirm: () => void) {
    confirmAction(`Remove ${label}?`, 'This cannot be undone.', onConfirm);
  }

  const s = StyleSheet.create({
    section: { ...glossyCard(C), borderRadius: RADIUS.lg, marginBottom: 16, overflow: 'hidden' },
    sHeader: { fontSize: 11, color: C.text3, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '600', padding: SPACING.md, paddingBottom: 6 },
    row: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, borderTopWidth: 0.5, borderTopColor: C.border },
    rowLabel: { flex: 1, fontSize: 15, color: C.text },
    modeBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, borderWidth: 1, marginLeft: 6 },
    delBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.dangerBg, alignItems: 'center', justifyContent: 'center' },
    addRow: { flexDirection: 'row', gap: 8, padding: SPACING.md, borderTopWidth: 0.5, borderTopColor: C.border },
    addInput: { flex: 1, backgroundColor: C.surface1, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: C.text, borderWidth: 1, borderColor: C.border2 },
    addBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.md, backgroundColor: C.accent, justifyContent: 'center' },
    addBtnTxt: { color: '#fff', fontSize: 13, fontWeight: '600' },
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={{ backgroundColor: C.surface, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
        <WebContainer style={{ padding: SPACING.lg }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>Settings</Text>
        </WebContainer>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 80 }}>
        <WebContainer>
          {err ? (
            <View style={{ backgroundColor: C.dangerBg, borderRadius: RADIUS.md, padding: 10, marginBottom: 12 }}>
              <Text style={{ color: C.danger, fontSize: 13 }}>{err}</Text>
            </View>
          ) : null}

          {/* Theme */}
          <Text style={s.sHeader}>Appearance</Text>
          <View style={s.section}>
            <View style={[s.row, { borderTopWidth: 0 }]}>
              <Text style={s.rowLabel}>Theme</Text>
              {(['system', 'light', 'dark'] as ThemeMode[]).map(m => (
                <TouchableOpacity key={m} style={[s.modeBtn, { borderColor: mode === m ? C.text : C.border2, backgroundColor: mode === m ? C.text : C.surface }]} onPress={() => setMode(m)}>
                  <Text style={{ fontSize: 12, color: mode === m ? C.bg : C.text2, textTransform: 'capitalize' }}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Categories */}
          <Text style={s.sHeader}>Categories ({categories.length})</Text>
          <View style={s.section}>
            {categories.map((cat, i) => (
              <View key={cat.id} style={[s.row, i === 0 && { borderTopWidth: 0 }]}>
                <Text style={s.rowLabel}>{cat.name}</Text>
                <TouchableOpacity style={s.delBtn} onPress={() => confirmDelete(cat.name, () => removeCategory(cat.id))}>
                  <Text style={{ color: C.danger, fontSize: 14 }}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
            <View style={[s.addRow, categories.length === 0 && { borderTopWidth: 0 }]}>
              <TextInput
                style={s.addInput}
                value={newCat}
                onChangeText={setNewCat}
                placeholder="Add new category..."
                placeholderTextColor={C.text3}
                onSubmitEditing={handleAddCat}
              />
              <TouchableOpacity style={s.addBtn} onPress={handleAddCat}>
                <Text style={s.addBtnTxt}>+ Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Persons */}
          <Text style={s.sHeader}>Persons ({persons.length})</Text>
          <View style={s.section}>
            {persons.map((p, i) => (
              <View key={p.id} style={[s.row, i === 0 && { borderTopWidth: 0 }]}>
                <Text style={s.rowLabel}>{p.name}</Text>
                <TouchableOpacity style={s.delBtn} onPress={() => confirmDelete(p.name, () => removePerson(p.id))}>
                  <Text style={{ color: C.danger, fontSize: 14 }}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
            <View style={[s.addRow, persons.length === 0 && { borderTopWidth: 0 }]}>
              <TextInput
                style={s.addInput}
                value={newPerson}
                onChangeText={setNewPerson}
                placeholder="Add person to split with..."
                placeholderTextColor={C.text3}
                onSubmitEditing={handleAddPerson}
              />
              <TouchableOpacity style={s.addBtn} onPress={handleAddPerson}>
                <Text style={s.addBtnTxt}>+ Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Sign out */}
          <TouchableOpacity style={{ backgroundColor: C.dangerBg, borderRadius: RADIUS.md, padding: 16, alignItems: 'center', borderWidth: 0.5, borderColor: C.danger + '44' }} onPress={signOut}>
            <Text style={{ color: C.danger, fontSize: 15, fontWeight: '700' }}>Sign out</Text>
          </TouchableOpacity>
        </WebContainer>
      </ScrollView>
    </SafeAreaView>
  );
}
