import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  Modal, StyleSheet, Platform, KeyboardAvoidingView,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useColors } from '../lib/ThemeContext';
import { RADIUS, SPACING } from '../lib/theme';
import type { BillWithSplits } from '../lib/types';
import { useCategories, usePersons, useStoreActions } from '../store/billStore';
import { WebContainer } from './UI';
import * as Haptics from '../lib/haptics';

const DEFAULT_CATEGORIES = ['Food', 'Travel', 'Shopping', 'Entertainment', 'Utilities', 'Medical', 'Rent', 'Other'];
const DEFAULT_PERSONS = ['Me'];
const DEFAULT_CASHBACKS = [0, 1, 5, 10];

interface Props {
  visible: boolean;
  onClose: () => void;
  editBill?: BillWithSplits | null;  /* null/undefined = add mode, object = edit mode */
  upiApps: string[];
  onUpiAppsChange: (apps: string[]) => void;
}

export default function BillFormModal({ visible, onClose, editBill, upiApps, onUpiAppsChange }: Props) {
  const C = useColors();
  const categories = useCategories();
  const persons = usePersons();
  const { saveBill, addCategory, addPerson } = useStoreActions();

  const isEdit = !!editBill;

  /* form state */
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [cashbackOpts, setCashbackOpts] = useState<number[]>(DEFAULT_CASHBACKS);
  const [cashbackPct, setCashbackPct] = useState<number>(0);
  const [newCashback, setNewCashback] = useState('');
  const [date, setDate] = useState(new Date());
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().split('T')[0]);
  const [showDate, setShowDate] = useState(false);
  const [selCat, setSelCat] = useState('');
  const [payType, setPayType] = useState<'Credit Card' | 'UPI'>('Credit Card');
  const [selUpi, setSelUpi] = useState('');
  const [selPers, setSelPers] = useState<string[]>([]);
  const [newCat, setNewCat] = useState('');
  const [newPer, setNewPer] = useState('');
  const [newUpi, setNewUpi] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  /* Pre-fill when editing */
  useEffect(() => {
    if (visible) {
      if (editBill) {
        setDesc(editBill.desc);
        setAmount(String(editBill.amount));
        setCashbackPct(0);
        setDate(new Date(editBill.date + 'T00:00'));
        setDateStr(editBill.date);
        setSelCat(editBill.category);
        setPayType(editBill.pay_type);
        setSelUpi(editBill.upi_app || '');
        setSelPers(editBill.splits.map(s => s.person_name));
      } else {
        const today = new Date();
        setDesc(''); setAmount(''); setCashbackPct(0); setDate(today); setDateStr(isoDate(today));
        setSelCat(''); setPayType('Credit Card'); setSelUpi(''); setSelPers([]);
      }
      setNewCat(''); setNewPer(''); setNewUpi(''); setNewCashback(''); setError('');
    }
  }, [visible, editBill]);

  function isoDate(d: Date) {
    return d.toISOString().split('T')[0];
  }

  function togglePer(name: string) {
    setSelPers(prev => prev.includes(name) ? prev.filter(p => p !== name) : [...prev, name]);
    Haptics.select();
  }

  const rawAmt = parseFloat(amount) || 0;
  const netAmt = Math.max(0, Math.round((rawAmt * (100 - cashbackPct)) / 100 * 100) / 100);
  const cashbackSaved = Math.round((rawAmt - netAmt) * 100) / 100;

  function handleAddCashback() {
    const v = parseFloat(newCashback);
    if (isNaN(v) || v < 0 || v >= 100) {
      setError('Enter a cashback % between 0 and 99');
      return;
    }
    setError('');
    if (!cashbackOpts.includes(v)) {
      setCashbackOpts(prev => [...prev, v].sort((a, b) => a - b));
    }
    setCashbackPct(v);
    setNewCashback('');
    Haptics.select();
  }

  async function handleSave() {
    const finalCat = selCat || newCat.trim();
    const finalPers = selPers.length ? selPers : (newPer.trim() ? [newPer.trim()] : []);
    if (!desc.trim()) { setError('Enter a description'); return; }
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { setError('Enter a valid amount'); return; }
    const finalAmt = Math.max(0, Math.round((amt * (100 - cashbackPct)) / 100 * 100) / 100);
    if (finalAmt <= 0) { setError('Net amount after cashback must be greater than 0'); return; }
    if (Platform.OS === 'web' && !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      setError('Enter a valid date (YYYY-MM-DD)');
      return;
    }
    if (!finalCat) { setError('Select or enter a category'); return; }
    if (!finalPers.length) { setError('Select or enter at least one person'); return; }
    if (payType === 'UPI' && !selUpi) { setError('Select a UPI app'); return; }

    const share = Math.floor(finalAmt / finalPers.length);
    const rem = finalAmt - share * finalPers.length;
    const splits = finalPers.map((p, i) => ({ person_name: p, amount: share + (i === 0 ? rem : 0) }));

    const billData = {
      desc: desc.trim(), amount: finalAmt, category: finalCat,
      date: Platform.OS === 'web' ? dateStr : isoDate(date), pay_type: payType,
      upi_app: payType === 'UPI' ? selUpi : null,
      paid: editBill?.paid ?? false,
      is_recurring: editBill?.is_recurring ?? false,
      recurrence: editBill?.recurrence ?? null,
      next_due: editBill?.next_due ?? null,
    };

    setSaving(true);
    setError('');
    try {
      await saveBill(billData, splits, editBill?.id);
      Haptics.success();
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Failed to save. Try again.');
      Haptics.error();
    } finally { setSaving(false); }
  }

  async function handleAddCat() {
    const v = newCat.trim();
    if (!v) return;
    setError('');
    const existing = categories.find(c => c.name.toLowerCase() === v.toLowerCase());
    if (existing) {
      setSelCat(existing.name);
      setNewCat('');
      return;
    }
    try {
      await addCategory(v);
      setSelCat(v);
      setNewCat('');
    } catch (e: any) {
      setError(e?.message || 'Could not add category');
    }
  }

  async function handleAddPer() {
    const v = newPer.trim();
    if (!v) return;
    setError('');
    const existing = persons.find(p => p.name.toLowerCase() === v.toLowerCase());
    if (existing) {
      if (!selPers.includes(existing.name)) setSelPers(prev => [...prev, existing.name]);
      setNewPer('');
      return;
    }
    try {
      await addPerson(v);
      setSelPers(prev => [...prev, v]);
      setNewPer('');
    } catch (e: any) {
      setError(e?.message || 'Could not add person');
    }
  }

  function handleAddUpi() {
    const v = newUpi.trim();
    if (!v) return;
    if (!upiApps.includes(v)) onUpiAppsChange([...upiApps, v]);
    setSelUpi(v); setNewUpi('');
  }

  const s = styles(C);
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
        {/* Header */}
        <View style={s.hdr}>
          <Text style={s.title}>{isEdit ? 'Edit bill' : 'Add bill'}</Text>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 60 }}>
          <WebContainer maxWidth={560}>
          {error ? <View style={s.errBox}><Text style={s.errTxt}>{error}</Text></View> : null}

          {/* Description */}
          <Text style={s.lbl}>Description</Text>
          <TextInput style={s.input} value={desc} onChangeText={setDesc} placeholder="e.g. Dinner at Novotel" placeholderTextColor={C.text3} />

          {/* Amount */}
          <Text style={s.lbl}>Amount (₹)</Text>
          <TextInput style={s.input} value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="0" placeholderTextColor={C.text3} />

          {/* Cashback % */}
          <Text style={s.lbl}>Cashback (%) <Text style={s.hint}>· deducted before splitting</Text></Text>
          <View style={s.chips}>
            {cashbackOpts.map(pct => (
              <TouchableOpacity
                key={pct}
                onPress={() => { setCashbackPct(pct); Haptics.select(); }}
                style={[s.chip, cashbackPct === pct && s.chipSel]}
              >
                <Text style={[s.chipTxt, cashbackPct === pct && s.chipTxtSel]}>{pct}%</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={s.addRow}>
            <TextInput
              style={[s.input, { flex: 1, marginBottom: 0 }]}
              value={newCashback}
              onChangeText={setNewCashback}
              keyboardType="numeric"
              placeholder="Custom % (e.g. 2)"
              placeholderTextColor={C.text3}
              onSubmitEditing={handleAddCashback}
            />
            <TouchableOpacity style={s.addBtn} onPress={handleAddCashback}><Text style={s.addBtnTxt}>Add</Text></TouchableOpacity>
          </View>
          {rawAmt > 0 && cashbackPct > 0 && (
            <View style={{ backgroundColor: C.greenBg, borderRadius: RADIUS.md, padding: 10, marginTop: 6, borderWidth: 0.5, borderColor: C.greenBorder }}>
              <Text style={{ color: C.green, fontSize: 13, fontWeight: '600' }}>
                Cashback ({cashbackPct}%): -₹{cashbackSaved}  →  Net amount to split: ₹{netAmt}
              </Text>
            </View>
          )}

          {/* Date */}
          <Text style={s.lbl}>Date <Text style={s.hint}>· type YYYY-MM-DD or pick from calendar</Text></Text>
          {Platform.OS === 'web' ? (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 4 }}>
              <TextInput
                style={[s.input, { flex: 1, marginBottom: 0 }]}
                value={dateStr}
                onChangeText={(txt) => {
                  setDateStr(txt);
                  if (/^\d{4}-\d{2}-\d{2}$/.test(txt)) {
                    const parsed = new Date(txt + 'T00:00:00');
                    if (!isNaN(parsed.getTime())) setDate(parsed);
                  }
                }}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={C.text3}
              />
              {React.createElement('input', {
                type: 'date',
                value: /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : isoDate(date),
                onChange: (e: any) => {
                  const v = e?.target?.value;
                  if (v) {
                    setDateStr(v);
                    const parsed = new Date(v + 'T00:00:00');
                    if (!isNaN(parsed.getTime())) setDate(parsed);
                  }
                },
                style: {
                  backgroundColor: C.surface1,
                  color: C.text,
                  border: `1px solid ${C.border2}`,
                  borderRadius: RADIUS.md,
                  padding: '10px 12px',
                  fontSize: 14,
                  cursor: 'pointer',
                  colorScheme: C.bg === '#060911' ? 'dark' : 'light',
                },
              })}
            </View>
          ) : (
            <>
              <TouchableOpacity style={s.input} onPress={() => setShowDate(true)}>
                <Text style={{ color: C.text, fontSize: 15 }}>{date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
              </TouchableOpacity>
              {showDate && (
                <DateTimePicker value={date} mode="date" display="default" onChange={(_, d) => { setShowDate(false); if (d) setDate(d); }} maximumDate={new Date()} />
              )}
            </>
          )}

          {/* Category */}
          <Text style={s.lbl}>Category <Text style={s.hint}>· tap again to deselect</Text></Text>
          <View style={s.chips}>
            {[...DEFAULT_CATEGORIES, ...categories.map(c => c.name), ...(selCat ? [selCat] : [])]
              .filter((v, i, a) => a.indexOf(v) === i)
              .map(name => (
                <TouchableOpacity key={name} onPress={() => { setSelCat(selCat === name ? '' : name); Haptics.select(); }}
                  style={[s.chip, selCat === name && s.chipSel]}>
                  <Text style={[s.chipTxt, selCat === name && s.chipTxtSel]}>{name}</Text>
                </TouchableOpacity>
              ))}
          </View>
          <View style={s.addRow}>
            <TextInput style={[s.input, { flex: 1, marginBottom: 0 }]} value={newCat} onChangeText={setNewCat} placeholder="New category" placeholderTextColor={C.text3} onSubmitEditing={handleAddCat} />
            <TouchableOpacity style={s.addBtn} onPress={handleAddCat}><Text style={s.addBtnTxt}>Add</Text></TouchableOpacity>
          </View>

          {/* Payment type */}
          <Text style={s.lbl}>Payment type</Text>
          <View style={s.chips}>
            {(['Credit Card', 'UPI'] as const).map(p => (
              <TouchableOpacity key={p} onPress={() => { setPayType(p); setSelUpi(''); Haptics.select(); }} style={[s.chip, payType === p && s.chipSel]}>
                <Text style={[s.chipTxt, payType === p && s.chipTxtSel]}>{p === 'Credit Card' ? 'CC' : 'UPI'}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* UPI app */}
          {payType === 'UPI' && (
            <>
              <Text style={s.lbl}>UPI app</Text>
              <View style={s.chips}>
                {upiApps.map(u => (
                  <TouchableOpacity key={u} onPress={() => { setSelUpi(selUpi === u ? '' : u); Haptics.select(); }} style={[s.chip, selUpi === u && s.chipSel]}>
                    <Text style={[s.chipTxt, selUpi === u && s.chipTxtSel]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={s.addRow}>
                <TextInput style={[s.input, { flex: 1, marginBottom: 0 }]} value={newUpi} onChangeText={setNewUpi} placeholder="New UPI app" placeholderTextColor={C.text3} />
                <TouchableOpacity style={s.addBtn} onPress={handleAddUpi}><Text style={s.addBtnTxt}>Add</Text></TouchableOpacity>
              </View>
            </>
          )}

          {/* Persons */}
          <Text style={s.lbl}>Persons <Text style={s.hint}>· tap to include in split</Text></Text>
          <View style={s.chips}>
            {[...DEFAULT_PERSONS, ...persons.map(p => p.name), ...selPers]
              .filter((v, i, a) => a.indexOf(v) === i)
              .map(name => (
                <TouchableOpacity key={name} onPress={() => togglePer(name)} style={[s.chip, selPers.includes(name) && s.chipSel]}>
                  <Text style={[s.chipTxt, selPers.includes(name) && s.chipTxtSel]}>{name}</Text>
                </TouchableOpacity>
              ))}
          </View>
          <View style={s.addRow}>
            <TextInput style={[s.input, { flex: 1, marginBottom: 0 }]} value={newPer} onChangeText={setNewPer} placeholder="New person" placeholderTextColor={C.text3} onSubmitEditing={handleAddPer} />
            <TouchableOpacity style={s.addBtn} onPress={handleAddPer}><Text style={s.addBtnTxt}>Add</Text></TouchableOpacity>
          </View>

          {error ? <View style={[s.errBox, { marginTop: 14, marginBottom: 0 }]}><Text style={s.errTxt}>{error}</Text></View> : null}

          {/* Cancel & Save buttons */}
          <View style={s.btnRow}>
            <TouchableOpacity style={s.cancelBtn} onPress={onClose} disabled={saving}>
              <Text style={s.cancelTxt}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={s.saveTxt}>{saving ? 'Saving...' : isEdit ? 'Update' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
          </WebContainer>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = (C: any) => StyleSheet.create({
  hdr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: SPACING.lg, borderBottomWidth: 0.5, borderBottomColor: C.border, backgroundColor: C.surface },
  title: { fontSize: 16, fontWeight: '700', color: C.text },
  lbl: { fontSize: 12, color: C.text2, fontWeight: '600', marginTop: 14, marginBottom: 5 },
  hint: { fontSize: 10, color: C.text3, fontWeight: '400' },
  input: { backgroundColor: C.surface1, borderRadius: RADIUS.md, padding: 12, fontSize: 15, color: C.text, marginBottom: 4, borderWidth: 0.5, borderColor: C.border, justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: C.border2, backgroundColor: C.surface },
  chipSel: { backgroundColor: C.text, borderColor: C.text },
  chipTxt: { fontSize: 13, color: C.text2 },
  chipTxtSel: { color: C.bg },
  addRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 4 },
  addBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADIUS.md, backgroundColor: C.accent },
  addBtnTxt: { color: '#fff', fontSize: 13, fontWeight: '600' },
  errBox: { backgroundColor: C.dangerBg, borderRadius: RADIUS.md, padding: 10, marginBottom: 12 },
  errTxt: { color: C.danger, fontSize: 13 },
  btnRow: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: { flex: 1, backgroundColor: C.danger, borderRadius: RADIUS.md, padding: 16, alignItems: 'center' },
  cancelTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
  saveBtn: { flex: 1, backgroundColor: C.accent, borderRadius: RADIUS.md, padding: 16, alignItems: 'center' },
  saveTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
