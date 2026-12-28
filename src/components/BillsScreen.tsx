import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, RefreshControl, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../lib/ThemeContext';
import { RADIUS, SPACING, fmt, catStyle } from '../lib/theme';
import { useBills, useTotals, useDateRange, useStoreActions, useStoreLoading, useIsOffline } from '../store/billStore';
import type { BillWithSplits, DateRange } from '../lib/types';
import BillFormModal from './BillFormModal';
import DateRangeSheet from './DateRangeSheet';
import { OfflineBanner, StatCard, Tag, SectionHeader, SkeletonCard } from './UI';
import * as Haptics from '../lib/haptics';

const UPI_APPS_KEY = 'upiApps';
const DEFAULT_UPI = ['GPay', 'PhonePe', 'Paytm', 'BHIM', 'Cred'];

export default function BillsScreen() {
  const C = useColors();
  const bills = useBills();
  const { totalSpent, totalPaid, totalDue } = useTotals();
  const dateRange = useDateRange();
  const { togglePaid, removeBill, setDateRange } = useStoreActions();
  const { loading, refreshing } = useStoreLoading();
  const { loadAll } = useStoreActions();
  const isOffline = useIsOffline();

  const [filter, setFilter] = useState<'all' | 'CC' | 'UPI' | 'paid' | 'due'>('all');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editBill, setEditBill] = useState<BillWithSplits | null>(null);
  const [showDR, setShowDR] = useState(false);
  const [upiApps, setUpiApps] = useState(DEFAULT_UPI);

  /* ── open add (blank) ── */
  function openAdd() { setEditBill(null); setShowForm(true); Haptics.tapLight(); }

  /* ── open edit (pre-filled) ── */
  function openEdit(bill: BillWithSplits) { setEditBill(bill); setShowForm(true); Haptics.tapLight(); }

  function closeForm() { setShowForm(false); setEditBill(null); }

  function handleDelete(id: string, desc: string) {
    Alert.alert('Delete bill', `Remove "${desc}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { removeBill(id); Haptics.tapMedium(); } },
    ]);
  }

  const filtered = bills.filter(b => {
    if (filter === 'CC' && b.pay_type !== 'Credit Card') return false;
    if (filter === 'UPI' && b.pay_type !== 'UPI') return false;
    if (filter === 'paid' && !b.paid) return false;
    if (filter === 'due' && b.paid) return false;
    if (query) {
      const q = query.toLowerCase();
      return b.desc.toLowerCase().includes(q) || b.category.toLowerCase().includes(q) ||
        b.splits.some(s => s.person_name.toLowerCase().includes(q));
    }
    return true;
  });

  const s = styles(C);

  function renderBill({ item: b }: { item: BillWithSplits }) {
    const cs = catStyle(b.category);
    const payLabel = b.pay_type === 'UPI' ? (b.upi_app || 'UPI') : 'CC';
    return (
      <View style={[s.card, b.paid && s.cardPaid]}>
        <View style={s.cardTop}>
          <View style={[s.avatar, { backgroundColor: cs.bg }]}>
            <Text style={[s.avatarTxt, { color: cs.text }]}>{b.category.slice(0, 2)}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.cardDesc} numberOfLines={1}>{b.desc}</Text>
            <Text style={s.cardSub}>{b.splits.map(s => s.person_name).join(' · ')}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.cardAmt}>{fmt(b.amount)}</Text>
            <Text style={[s.cardPay, b.pay_type === 'Credit Card' ? s.payCC : s.payUPI]}>{payLabel}</Text>
          </View>
        </View>
        <View style={s.cardBot}>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
            {b.splits.map(sp => (
              <View key={sp.person_name} style={s.splitTag}>
                <Text style={s.splitTxt}>{sp.person_name}: {fmt(sp.amount)}</Text>
              </View>
            ))}
            <View style={[s.statusTag, { backgroundColor: b.paid ? C.greenBg : C.orangeBg }]}>
              <Text style={[s.statusTxt, { color: b.paid ? C.green : C.orange }]}>{b.paid ? '✓ Paid' : '⏳ Due'}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 5 }}>
            {/* Paid toggle */}
            <TouchableOpacity onPress={() => { togglePaid(b.id, b.paid); Haptics.tapLight(); }}
              style={[s.iconBtn, { backgroundColor: b.paid ? C.greenBg : C.orangeBg, borderColor: b.paid ? C.greenBorder : C.orangeBorder }]}>
              <Text style={{ fontSize: 13, color: b.paid ? C.green : C.orange }}>{b.paid ? '✓' : '⏳'}</Text>
            </TouchableOpacity>
            {/* Edit */}
            <TouchableOpacity onPress={() => openEdit(b)} style={[s.iconBtn, { backgroundColor: C.accentBg, borderColor: C.accent + '44' }]}>
              <Text style={{ fontSize: 12, color: C.accent }}>✎</Text>
            </TouchableOpacity>
            {/* Delete */}
            <TouchableOpacity onPress={() => handleDelete(b.id, b.desc)} style={[s.iconBtn, { backgroundColor: C.dangerBg, borderColor: C.danger + '44' }]}>
              <Text style={{ fontSize: 12, color: C.danger }}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  const drLabel = `${new Date(dateRange.from + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${new Date(dateRange.to + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      {isOffline && <OfflineBanner />}

      {/* Topbar */}
      <View style={s.tb}>
        <Text style={s.tbTitle}>Bills</Text>
        <TouchableOpacity style={s.drPill} onPress={() => setShowDR(true)}>
          <Text style={s.drTxt}>📅 {drLabel}</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={s.searchRow}>
        <View style={s.searchWrap}>
          <Text style={{ color: C.text3, marginRight: 6 }}>⌕</Text>
          <TextInput style={s.searchInp} placeholder="Search bills in this range..." placeholderTextColor={C.text3} value={query} onChangeText={setQuery} />
        </View>
      </View>

      {/* Filter chips */}
      <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingBottom: 8 }}>
        {(['all', 'CC', 'UPI', 'paid', 'due'] as const).map(f => (
          <TouchableOpacity key={f} onPress={() => { setFilter(f); Haptics.select(); }}
            style={[s.chip, filter === f && s.chipOn]}>
            <Text style={[s.chipTxt, filter === f && s.chipTxtOn]}>{f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={b => b.id}
        renderItem={renderBill}
        contentContainerStyle={{ padding: 12, paddingBottom: 100 }}
        ListHeaderComponent={
          <View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <StatCard label="Total spent" value={fmt(totalSpent)} />
              <StatCard label="Bills" value={String(filtered.length)} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              <StatCard label="✓ Paid" value={fmt(totalPaid)} variant="green" />
              <StatCard label="⏳ Due" value={fmt(totalDue)} variant="orange" />
            </View>
            <SectionHeader label="All bills" />
          </View>
        }
        ListEmptyComponent={loading ? <SkeletonCard /> : <Text style={{ textAlign: 'center', padding: 24, color: C.text3 }}>No bills match</Text>}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}
      />

      {/* FAB */}
      <TouchableOpacity style={[s.fab, { backgroundColor: C.text }]} onPress={openAdd}>
        <Text style={{ color: '#fff', fontSize: 26, lineHeight: 30 }}>+</Text>
      </TouchableOpacity>

      {/* Add / Edit form */}
      <BillFormModal
        visible={showForm}
        onClose={closeForm}
        editBill={editBill}
        upiApps={upiApps}
        onUpiAppsChange={setUpiApps}
      />

      {/* Date range picker */}
      <DateRangeSheet visible={showDR} current={dateRange} onClose={() => setShowDR(false)} onApply={(r: DateRange) => { setDateRange(r); setShowDR(false); }} />
    </SafeAreaView>
  );
}

const styles = (C: any) => StyleSheet.create({
  tb: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.lg, backgroundColor: C.surface, borderBottomWidth: 0.5, borderBottomColor: C.border },
  tbTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  drPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border2, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 11 },
  drTxt: { fontSize: 11, color: C.text, fontWeight: '500' },
  searchRow: { padding: SPACING.sm, paddingHorizontal: 14 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 0.5, borderColor: C.border },
  searchInp: { flex: 1, fontSize: 13, color: C.text },
  chip: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, borderWidth: 1, borderColor: C.border2, backgroundColor: C.surface },
  chipOn: { backgroundColor: C.text, borderColor: C.text },
  chipTxt: { fontSize: 12, color: C.text2 },
  chipTxtOn: { color: '#fff' },
  card: { backgroundColor: C.surface, borderRadius: RADIUS.md, marginBottom: 8, borderWidth: 0.5, borderColor: C.border, overflow: 'hidden' },
  cardPaid: { opacity: 0.65 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', padding: 10, paddingBottom: 5, gap: 8 },
  avatar: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarTxt: { fontSize: 10, fontWeight: '700' },
  cardDesc: { fontSize: 12, fontWeight: '600', color: C.text, marginBottom: 1 },
  cardSub: { fontSize: 10, color: C.text2 },
  cardAmt: { fontSize: 13, fontWeight: '700', color: C.danger, marginBottom: 1 },
  cardPay: { fontSize: 10, fontWeight: '600' },
  payCC: { color: '#6d4bc0' },
  payUPI: { color: '#1a6ef5' },
  cardBot: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingBottom: 8, gap: 5 },
  splitTag: { backgroundColor: C.surface1, borderRadius: 9, paddingHorizontal: 6, paddingVertical: 1 },
  splitTxt: { fontSize: 10, color: C.text2 },
  statusTag: { borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 },
  statusTxt: { fontSize: 10, fontWeight: '600' },
  iconBtn: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', bottom: 80, right: 16, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
