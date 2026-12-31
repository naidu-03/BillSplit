import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, RefreshControl, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../lib/ThemeContext';
import { RADIUS, SPACING, fmt, catStyle, glossyCard } from '../lib/theme';
import { useBills, useTotals, useDateRange, useDatePinned, useStoreActions, useStoreLoading, useIsOffline, useBillStore, shiftRangeMonth } from '../store/billStore';
import type { BillWithSplits, DateRange } from '../lib/types';
import BillFormModal from './BillFormModal';
import DateRangeSheet from './DateRangeSheet';
import { OfflineBanner, StatCard, Tag, SectionHeader, SkeletonCard, WebContainer, DateRangePill } from './UI';
import { confirmAction } from '../lib/confirm';
import * as Haptics from '../lib/haptics';

const UPI_APPS_KEY = 'upiApps';
const DEFAULT_UPI = ['GPay', 'PhonePe', 'Paytm', 'BHIM', 'Cred'];

export default function BillsScreen() {
  const C = useColors();
  const bills = useBills();
  const { totalSpent, totalPaid, totalDue } = useTotals();
  const dateRange = useDateRange();
  const datePinned = useDatePinned();
  const { togglePaid, toggleSplitPaid, removeBill, setDateRange, toggleDatePinned, loadAll, clearError } = useStoreActions();
  const { loading, refreshing } = useStoreLoading();
  const isOffline = useIsOffline();
  const storeError = useBillStore(s => s.error);

  const [filter, setFilter] = useState<'all' | 'CC' | 'UPI' | 'paid' | 'due'>('all');
  const [upiFilter, setUpiFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'high' | 'low'>('newest');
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
    confirmAction('Delete bill', `Remove "${desc}"?`, () => {
      removeBill(id);
      Haptics.tapMedium();
    });
  }

  const filtered = bills.filter(b => {
    if (filter === 'CC' && b.pay_type !== 'Credit Card') return false;
    if (filter === 'UPI') {
      if (b.pay_type !== 'UPI') return false;
      if (upiFilter !== 'all' && (b.upi_app || 'UPI') !== upiFilter) return false;
    }
    if (filter === 'paid' && !b.paid) return false;
    if (filter === 'due' && b.paid) return false;
    if (query) {
      const q = query.toLowerCase();
      return b.desc.toLowerCase().includes(q) || b.category.toLowerCase().includes(q) ||
        b.splits.some(s => s.person_name.toLowerCase().includes(q));
    }
    return true;
  }).sort((a, b) => {
    if (sortBy === 'high') return b.amount - a.amount;
    if (sortBy === 'low') return a.amount - b.amount;
    return b.date.localeCompare(a.date);
  });

  const upiFilterApps = Array.from(new Set([
    ...upiApps,
    ...bills.filter(b => b.pay_type === 'UPI' && b.upi_app).map(b => b.upi_app as string),
  ]));
  const filtSpent = filtered.reduce((sum, b) => sum + b.amount, 0);
  const filtPaid = filtered.filter(b => b.paid).reduce((sum, b) => sum + b.amount, 0);
  const filtDue = filtSpent - filtPaid;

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
            <Text style={s.cardSub} numberOfLines={1}>
              {new Date(b.date + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              {b.splits.length ? ` · ${b.splits.map(s => s.person_name).join(' · ')}` : ''}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.cardAmt}>{fmt(b.amount)}</Text>
            <Text style={[s.cardPay, b.pay_type === 'Credit Card' ? s.payCC : s.payUPI]}>{payLabel}</Text>
          </View>
        </View>
        <View style={s.cardBot}>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
            {b.splits.map(sp => {
              const isSpPaid = sp.paid ?? b.paid;
              return (
                <TouchableOpacity
                  key={sp.id || sp.person_name}
                  onPress={() => { if (sp.id) { toggleSplitPaid(b.id, sp.id, isSpPaid); Haptics.tapLight(); } }}
                  style={[s.splitTag, isSpPaid && { backgroundColor: C.greenBg, borderWidth: 0.5, borderColor: C.greenBorder }]}
                >
                  <Text style={[s.splitTxt, isSpPaid && { color: C.green, fontWeight: '600' }]}>
                    {sp.person_name}: {fmt(sp.amount)} {isSpPaid ? '✓' : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              onPress={() => { togglePaid(b.id, b.paid); Haptics.tapLight(); }}
              style={[s.statusTag, { backgroundColor: b.paid ? C.greenBg : C.orangeBg, borderWidth: 1, borderColor: b.paid ? C.greenBorder : C.orangeBorder }]}
            >
              <Text style={[s.statusTxt, { color: b.paid ? C.green : C.orange }]}>{b.paid ? 'Paid' : 'Due'}</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
            {/* Paid toggle */}
            <TouchableOpacity onPress={() => { togglePaid(b.id, b.paid); Haptics.tapLight(); }}
              style={{ paddingHorizontal: 10, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, backgroundColor: b.paid ? C.greenBg : C.orangeBg, borderColor: b.paid ? C.greenBorder : C.orangeBorder }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: b.paid ? C.green : C.orange }}>{b.paid ? 'Paid' : 'Due'}</Text>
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
      {storeError ? (
        <WebContainer style={{ paddingHorizontal: 14, paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.dangerBg, borderRadius: RADIUS.md, padding: 10 }}>
            <Text style={{ color: C.danger, fontSize: 12, flex: 1 }}>{storeError}</Text>
            <TouchableOpacity onPress={clearError}><Text style={{ color: C.danger, fontWeight: '700', paddingLeft: 8 }}>✕</Text></TouchableOpacity>
          </View>
        </WebContainer>
      ) : null}

      {/* Topbar */}
      <View style={{ backgroundColor: C.surface, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
        <WebContainer style={s.tb}>
          <Text style={s.tbTitle}>Bills</Text>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <DateRangePill
              label={drLabel}
              onOpen={() => setShowDR(true)}
              onPrev={() => setDateRange(shiftRangeMonth(dateRange, -1))}
              onNext={() => setDateRange(shiftRangeMonth(dateRange, 1))}
              pinned={datePinned}
              onTogglePin={toggleDatePinned}
            />
            <TouchableOpacity onPress={openAdd} style={{ backgroundColor: C.accent, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 12 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#fff' }}>+ Add Bill</Text>
            </TouchableOpacity>
          </View>
        </WebContainer>
      </View>

      {/* Search */}
      <WebContainer style={s.searchRow}>
        <View style={s.searchWrap}>
          <Text style={{ color: C.text3, marginRight: 6 }}>⌕</Text>
          <TextInput style={s.searchInp} placeholder="Search bills in this range..." placeholderTextColor={C.text3} value={query} onChangeText={setQuery} />
        </View>
      </WebContainer>

      {/* Filter & Sort chips */}
      <WebContainer style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingBottom: 8, alignItems: 'center' }}>
        {(['all', 'CC', 'UPI', 'paid', 'due'] as const).map(f => (
          <TouchableOpacity key={f} onPress={() => { setFilter(f); if (f !== 'UPI') setUpiFilter('all'); Haptics.select(); }}
            style={[s.chip, filter === f && s.chipOn]}>
            <Text style={[s.chipTxt, filter === f && s.chipTxtOn]}>{f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          onPress={() => setSortBy(sortBy === 'newest' ? 'high' : sortBy === 'high' ? 'low' : 'newest')}
          style={[s.chip, { marginLeft: 'auto' }]}
        >
          <Text style={s.chipTxt}>↕ {sortBy === 'newest' ? 'Newest' : sortBy === 'high' ? 'Highest ₹' : 'Lowest ₹'}</Text>
        </TouchableOpacity>
      </WebContainer>

      {/* UPI app sub-filter */}
      {filter === 'UPI' && (
        <WebContainer style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingBottom: 8, alignItems: 'center' }}>
          {['all', ...upiFilterApps].map(app => (
            <TouchableOpacity
              key={app}
              onPress={() => { setUpiFilter(app); Haptics.select(); }}
              style={[s.chip, upiFilter === app && { backgroundColor: C.accent, borderColor: C.accent }]}
            >
              <Text style={[s.chipTxt, upiFilter === app && { color: '#fff', fontWeight: '600' }]}>
                {app === 'all' ? 'All UPI' : app}
              </Text>
            </TouchableOpacity>
          ))}
        </WebContainer>
      )}

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={b => b.id}
        renderItem={({ item }) => <WebContainer>{renderBill({ item })}</WebContainer>}
        contentContainerStyle={{ padding: 12, paddingBottom: 100 }}
        ListHeaderComponent={
          <WebContainer>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <StatCard label="Total spent" value={fmt(filtSpent)} />
              <StatCard label="Bills" value={String(filtered.length)} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              <StatCard label="✓ Paid" value={fmt(filtPaid)} variant="green" />
              <StatCard label="⏳ Due" value={fmt(filtDue)} variant="orange" />
            </View>
            <SectionHeader label="All bills" />
          </WebContainer>
        }
        ListEmptyComponent={loading ? <SkeletonCard /> : <Text style={{ textAlign: 'center', padding: 24, color: C.text3 }}>No bills match</Text>}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}
      />

      {/* FAB (mobile only — web has + Add Bill in topbar) */}
      {Platform.OS !== 'web' && (
        <TouchableOpacity style={[s.fab, { backgroundColor: C.text }]} onPress={openAdd}>
          <Text style={{ color: C.bg, fontSize: 26, lineHeight: 30 }}>+</Text>
        </TouchableOpacity>
      )}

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
  chipTxtOn: { color: C.bg },
  card: { ...glossyCard(C), borderRadius: RADIUS.lg, marginBottom: 10, overflow: 'hidden' },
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
