import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/ThemeContext';
import { SPACING, RADIUS } from '../lib/theme';
import { useCategories, usePersons, useStoreActions } from '../store/billStore';
import type { ThemeMode } from '../lib/ThemeContext';

export default function SettingsScreen() {
  const { colors: C, mode, setMode } = useTheme();
  const categories = useCategories();
  const persons = usePersons();
  const { addCategory, removeCategory, addPerson, removePerson } = useStoreActions();

  async function signOut() {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => supabase.auth.signOut() },
    ]);
  }

  function confirmDelete(label: string, onConfirm: () => void) {
    Alert.alert(`Remove ${label}?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onConfirm },
    ]);
  }

  const s = StyleSheet.create({
    section: { backgroundColor: C.surface, borderRadius: RADIUS.lg, marginBottom: 16, overflow: 'hidden', borderWidth: 0.5, borderColor: C.border },
    sHeader: { fontSize: 11, color: C.text3, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '600', padding: SPACING.md, paddingBottom: 6 },
    row: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, borderTopWidth: 0.5, borderTopColor: C.border },
    rowLabel: { flex: 1, fontSize: 15, color: C.text },
    modeBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, borderWidth: 1, marginLeft: 6 },
    delBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.dangerBg, alignItems: 'center', justifyContent: 'center' },
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={{ padding: SPACING.lg, backgroundColor: C.surface, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 80 }}>

        {/* Theme */}
        <Text style={s.sHeader}>Appearance</Text>
        <View style={s.section}>
          <View style={s.row}>
            <Text style={s.rowLabel}>Theme</Text>
            {(['system', 'light', 'dark'] as ThemeMode[]).map(m => (
              <TouchableOpacity key={m} style={[s.modeBtn, { borderColor: mode === m ? C.text : C.border2, backgroundColor: mode === m ? C.text : C.surface }]} onPress={() => setMode(m)}>
                <Text style={{ fontSize: 12, color: mode === m ? '#fff' : C.text2, textTransform: 'capitalize' }}>{m}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Categories */}
        <Text style={s.sHeader}>Categories</Text>
        <View style={s.section}>
          {categories.map((cat, i) => (
            <View key={cat.id} style={[s.row, i === 0 && { borderTopWidth: 0 }]}>
              <Text style={s.rowLabel}>{cat.name}</Text>
              <TouchableOpacity style={s.delBtn} onPress={() => confirmDelete(cat.name, () => removeCategory(cat.id))}>
                <Text style={{ color: C.danger, fontSize: 14 }}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Persons */}
        <Text style={s.sHeader}>Persons</Text>
        <View style={s.section}>
          {persons.map((p, i) => (
            <View key={p.id} style={[s.row, i === 0 && { borderTopWidth: 0 }]}>
              <Text style={s.rowLabel}>{p.name}</Text>
              <TouchableOpacity style={s.delBtn} onPress={() => confirmDelete(p.name, () => removePerson(p.id))}>
                <Text style={{ color: C.danger, fontSize: 14 }}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Sign out */}
        <TouchableOpacity style={{ backgroundColor: C.dangerBg, borderRadius: RADIUS.md, padding: 16, alignItems: 'center', borderWidth: 0.5, borderColor: C.danger + '44' }} onPress={signOut}>
          <Text style={{ color: C.danger, fontSize: 15, fontWeight: '700' }}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
