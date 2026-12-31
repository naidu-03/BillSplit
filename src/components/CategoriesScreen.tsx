import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../lib/ThemeContext';
import { SPACING, fmt, catStyle, glossyCard } from '../lib/theme';
import { useBillStore, useStoreActions, useCategories, shiftRangeMonth } from '../store/billStore';
import { useIndependentDateRange } from '../lib/useIndependentDateRange';
import type { DateRange } from '../lib/types';
import { StatCard, SectionHeader, WebContainer, DateRangePill } from './UI';
import DateRangeSheet from './DateRangeSheet';

export default function CategoriesScreen() {
  const C = useColors();
  const BILLS = useBillStore(s => s.bills);
  const categories = useCategories();
  const { addCategory, removeCategory, loadAll } = useStoreActions();
  const refreshing = useBillStore(s => s.refreshing);
  const { range, setRange, pinned: datePinned, togglePin: toggleDatePinned, bills: scopedBills } = useIndependentDateRange('billsplit_pin_categories', BILLS);
  const [showDR, setShowDR] = useState(false);
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  let list = scopedBills;
  if (filter === 'cc') list = list.filter(b => b.pay_type === 'Credit Card');
  if (filter === 'upi') list = list.filter(b => b.pay_type === 'UPI');

  const total = list.reduce((s, b) => s + b.amount, 0);
  const catMap: Record<string, { total: number; cc: number; upi: number; bills: typeof list }> = {};
  list.forEach(b => {
    if (!catMap[b.category]) catMap[b.category] = { total: 0, cc: 0, upi: 0, bills: [] };
    catMap[b.category].total += b.amount;
    catMap[b.category][b.pay_type === 'Credit Card' ? 'cc' : 'upi'] += b.amount;
    catMap[b.category].bills.push(b);
  });

  const drLabel = `${new Date(range.from + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${new Date(range.to + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={{ backgroundColor: C.surface, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
        <WebContainer style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.lg }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>Categories</Text>
          <DateRangePill
            label={drLabel}
            onOpen={() => setShowDR(true)}
            onPrev={() => setRange(r => shiftRangeMonth(r, -1))}
            onNext={() => setRange(r => shiftRangeMonth(r, 1))}
            pinned={datePinned}
            onTogglePin={toggleDatePinned}
          />
        </WebContainer>
      </View>
      <WebContainer style={{ flexDirection: 'row', gap: 6, padding: SPACING.sm, paddingHorizontal: 14 }}>
        {['All', 'CC', 'UPI'].map(f => (
          <TouchableOpacity key={f} onPress={() => setFilter(f.toLowerCase())} style={{ paddingHorizontal: 14, paddingVertical: 4, borderRadius: 20, borderWidth: 1, borderColor: filter === f.toLowerCase() ? C.text : C.border2, backgroundColor: filter === f.toLowerCase() ? C.text : C.surface }}>
            <Text style={{ fontSize: 12, color: filter === f.toLowerCase() ? C.bg : C.text2 }}>{f}</Text>
          </TouchableOpacity>
        ))}
      </WebContainer>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 80 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}>
        <WebContainer>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <StatCard label="Total spent" value={fmt(total)} />
          <StatCard label="Bills" value={String(list.length)} />
        </View>
        <SectionHeader label="Spend by category" right={null} />
        {Object.keys(catMap).length === 0 && <Text style={{ textAlign: 'center', padding: 24, color: C.text3 }}>No data in this range</Text>}
        {Object.entries(catMap).sort((a, b) => b[1].total - a[1].total).map(([cat, d]) => {
          const cs = catStyle(cat); const pct = total > 0 ? Math.round(d.total / total * 100) : 0; const isO = expanded === cat;
          return (
            <View key={cat} style={{ ...glossyCard(C), borderRadius: 16, marginBottom: 10, overflow: 'hidden' }}>
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }} onPress={() => setExpanded(isO ? null : cat)}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: cs.bg, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 10, fontWeight: '700', color: cs.text }}>{cat.slice(0, 2)}</Text></View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: C.text }}>{cat}</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: C.danger }}>{fmt(d.total)}</Text>
                  </View>
                  <View style={{ height: 4, backgroundColor: C.surface2, borderRadius: 2, overflow: 'hidden', marginBottom: 2 }}><View style={{ height: 4, borderRadius: 2, backgroundColor: cs.text, width: `${pct}%` as any }} /></View>
                  <Text style={{ fontSize: 10, color: C.text3 }}>CC: {fmt(d.cc)} · UPI: {fmt(d.upi)} · {d.bills.length} bill{d.bills.length !== 1 ? 's' : ''}</Text>
                </View>
                <Text style={{ color: C.text3, fontSize: 14 }}>{isO ? '▲' : '▼'}</Text>
              </TouchableOpacity>
              {isO && d.bills.sort((a, b) => b.date.localeCompare(a.date)).map(b => (
                <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderTopWidth: 0.5, borderTopColor: C.border }}>
                  <View style={{ flex: 1 }}><Text style={{ fontSize: 12, fontWeight: '600', color: C.text }} numberOfLines={1}>{b.desc}</Text><Text style={{ fontSize: 10, color: C.text3 }}>{b.date} · {b.splits.map(s => s.person_name).join(', ')}</Text></View>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: b.pay_type === 'Credit Card' ? '#6d4bc0' : '#1a6ef5', marginRight: 4 }}>{b.pay_type === 'Credit Card' ? 'CC' : (b.upi_app || 'UPI')}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: C.danger }}>{fmt(b.amount)}</Text>
                </View>
              ))}
            </View>
          );
        })}
        </WebContainer>
      </ScrollView>
      <DateRangeSheet visible={showDR} current={range} onClose={() => setShowDR(false)} onApply={r => { setRange(r); setShowDR(false); }} />
    </SafeAreaView>
  );
}
