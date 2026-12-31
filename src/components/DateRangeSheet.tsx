import React, { useState, useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, TextInput, Platform } from 'react-native';
import { useColors } from '../lib/ThemeContext';
import { RADIUS, SPACING, glossyCard } from '../lib/theme';
import type { DateRange } from '../lib/types';

const ISO = (d: Date) => d.toISOString().split('T')[0];

interface Props { visible: boolean; current: DateRange; onClose: () => void; onApply: (r: DateRange) => void; }

export default function DateRangeSheet({ visible, current, onClose, onApply }: Props) {
  const C = useColors();
  const [from, setFrom] = useState(current.from);
  const [to, setTo] = useState(current.to);

  useEffect(() => { if (visible) { setFrom(current.from); setTo(current.to); } }, [visible]);

  function setQuick(preset: string) {
    const now = new Date();
    let f: Date, t: Date = now;
    if (preset === 'thisM') { f = new Date(now.getFullYear(), now.getMonth(), 1); t = new Date(now.getFullYear(), now.getMonth() + 1, 0); }
    else if (preset === 'lastM') { f = new Date(now.getFullYear(), now.getMonth() - 1, 1); t = new Date(now.getFullYear(), now.getMonth(), 0); }
    else if (preset === 'thisY') { f = new Date(now.getFullYear(), 0, 1); t = new Date(now.getFullYear(), 11, 31); }
    else if (preset === 'last3') { f = new Date(now.getFullYear(), now.getMonth() - 3, 1); }
    else { f = new Date(now.getFullYear(), now.getMonth() - 6, 1); }
    setFrom(ISO(f!)); setTo(ISO(t));
  }

  const s = styles(C);
  const isWeb = Platform.OS === 'web';

  function renderWebDateInput(val: string, setter: (v: string) => void) {
    return (
      <View style={{ gap: 6 }}>
        <TextInput style={s.inp} value={val} onChangeText={setter} placeholder="YYYY-MM-DD" placeholderTextColor={C.text3} />
        {isWeb && React.createElement('input', {
          type: 'date',
          value: /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '',
          onChange: (e: any) => { if (e?.target?.value) setter(e.target.value); },
          style: {
            backgroundColor: C.surface1,
            color: C.text,
            border: `1px solid ${C.border2}`,
            borderRadius: RADIUS.md,
            padding: '7px 10px',
            fontSize: 13,
            cursor: 'pointer',
            colorScheme: C.bg === '#060911' ? 'dark' : 'light',
          },
        })}
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType={isWeb ? 'fade' : 'slide'} onRequestClose={onClose}>
      <View style={s.backdrop}>
        {!isWeb && <TouchableOpacity style={{ flex: 1 }} onPress={onClose} />}
        <View style={s.sheet}>
          {!isWeb && <View style={s.handle} />}
          <Text style={s.title}>Date range</Text>
          <View style={s.inputRow}>
            <View style={{ flex: 1 }}><Text style={s.lbl}>From</Text>{renderWebDateInput(from, setFrom)}</View>
            <View style={{ flex: 1 }}><Text style={s.lbl}>To</Text>{renderWebDateInput(to, setTo)}</View>
          </View>
          <Text style={s.qLbl}>Quick picks</Text>
          <View style={s.qRow}>
            {[['thisM', 'This month'], ['lastM', 'Last month'], ['thisY', 'This year'], ['last3', 'Last 3 months'], ['last6', 'Last 6 months']].map(([k, l]) => (
              <TouchableOpacity key={k} style={s.qBtn} onPress={() => setQuick(k)}>
                <Text style={s.qTxt}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={s.footer}>
            <TouchableOpacity style={s.cancelBtn} onPress={onClose}><Text style={s.cancelTxt}>Cancel</Text></TouchableOpacity>
            <TouchableOpacity style={s.applyBtn} onPress={() => onApply({ from, to })}><Text style={s.applyTxt}>Apply</Text></TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = (C: any) => StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: Platform.OS === 'web' ? 'center' : 'flex-end',
    alignItems: Platform.OS === 'web' ? 'center' : undefined,
    padding: Platform.OS === 'web' ? 16 : 0,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  sheet: {
    ...(Platform.OS === 'web'
      ? { ...glossyCard(C), width: '100%', maxWidth: 480, borderRadius: 20 }
      : { backgroundColor: C.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18 }),
    padding: SPACING.lg,
  },
  handle: { width: 36, height: 4, backgroundColor: C.border2, borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 12 },
  inputRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  lbl: { fontSize: 12, color: C.text3, marginBottom: 4 },
  inp: { borderWidth: 1, borderColor: C.border2, borderRadius: RADIUS.md, padding: 8, fontSize: 13, color: C.text, backgroundColor: C.surface1 },
  qLbl: { fontSize: 12, color: C.text3, marginBottom: 8 },
  qRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
  qBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, borderWidth: 1, borderColor: C.border2, backgroundColor: C.surface1 },
  qTxt: { fontSize: 12, color: C.text2 },
  footer: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, padding: 13, borderRadius: RADIUS.md, borderWidth: 1, borderColor: C.border2, backgroundColor: C.surface1, alignItems: 'center' },
  cancelTxt: { color: C.text2, fontSize: 14, fontWeight: '600' },
  applyBtn: { flex: 1, padding: 13, borderRadius: RADIUS.md, backgroundColor: C.accent, alignItems: 'center' },
  applyTxt: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
