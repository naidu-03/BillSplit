import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../lib/ThemeContext';
import { SPACING, fmt, glossyCard } from '../lib/theme';
import { useBillStore, useStoreActions } from '../store/billStore';
import type { DateRange } from '../lib/types';
import { SectionHeader, StatCard, WebContainer } from './UI';
import DateRangeSheet from './DateRangeSheet';
import * as Haptics from '../lib/haptics';

export default function PersonsScreen() {
  const C = useColors();
  const BILLS = useBillStore(s => s.bills);
  const { loadAll, toggleSplitPaid } = useStoreActions();
  const refreshing = useBillStore(s => s.refreshing);
  const now = new Date(); const y = now.getFullYear(); const m = String(now.getMonth() + 1).padStart(2, '0');
  const [range, setRange] = useState<DateRange>({ from: `${y}-${m}-01`, to: `${y}-${m}-${new Date(y, now.getMonth() + 1, 0).getDate()}` });
  const [showDR, setShowDR] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const list = BILLS.filter(b => b.date >= range.from && b.date <= range.to);
  const pm: Record<string, { total: number; paid: number; due: number; bills: typeof list }> = {};
  list.forEach(b => {
    b.splits.forEach(s => {
      if (!pm[s.person_name]) pm[s.person_name] = { total: 0, paid: 0, due: 0, bills: [] };
      const isSpPaid = s.paid ?? b.paid;
      pm[s.person_name].total += s.amount;
      if (isSpPaid) pm[s.person_name].paid += s.amount;
      else pm[s.person_name].due += s.amount;
      if (!pm[s.person_name].bills.find(x => x.id === b.id)) pm[s.person_name].bills.push(b);
    });
  });

  const sorted = Object.entries(pm).sort((a, b) => b[1].total - a[1].total);
  const totalSplit = sorted.reduce((s, [, d]) => s + d.total, 0);
  const totalPaid = sorted.reduce((s, [, d]) => s + d.paid, 0);
  const totalDue = sorted.reduce((s, [, d]) => s + d.due, 0);
  const drLabel = `${new Date(range.from + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${new Date(range.to + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={{ backgroundColor: C.surface, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
        <WebContainer style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.lg }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>Persons</Text>
          <TouchableOpacity onPress={() => setShowDR(true)} style={{ borderWidth: 1, borderColor: C.border2, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 11 }}>
            <Text style={{ fontSize: 11, color: C.text }}>📅 {drLabel}</Text>
          </TouchableOpacity>
        </WebContainer>
      </View>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 80 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}>
        <WebContainer>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <StatCard label="Total split" value={fmt(totalSplit)} />
            <StatCard label="People" value={String(sorted.length)} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <StatCard label="✓ Settled" value={fmt(totalPaid)} variant="green" />
            <StatCard label="⏳ Pending" value={fmt(totalDue)} variant="orange" />
          </View>

          <SectionHeader label="Splits by person" />
          {!sorted.length && <Text style={{ textAlign: 'center', padding: 24, color: C.text3 }}>No data in this range</Text>}
          {sorted.map(([name, d]) => {
            const isO = expanded === name;
            return (
              <View key={name} style={{ ...glossyCard(C), borderRadius: 16, marginBottom: 10, overflow: 'hidden' }}>
                <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }} onPress={() => setExpanded(isO ? null : name)}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.accentBg, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: C.accent }}>{name.slice(0, 2).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>{name}</Text>
                    <Text style={{ fontSize: 11, color: C.text3, marginTop: 1 }}>
                      {d.bills.length} bill{d.bills.length === 1 ? '' : 's'}
                      {d.due > 0 ? ` · ${fmt(d.due)} due` : ' · All settled'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: d.due > 0 ? C.danger : C.green }}>{fmt(d.total)}</Text>
                  <Text style={{ color: C.text3, fontSize: 14, marginLeft: 6 }}>{isO ? '▲' : '▼'}</Text>
                </TouchableOpacity>
                {isO && d.bills.sort((a, b) => b.date.localeCompare(a.date)).map(b => {
                  const split = b.splits.find(s => s.person_name === name);
                  const isSpPaid = split?.paid ?? b.paid;
                  return (
                    <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderTopWidth: 0.5, borderTopColor: C.border }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: C.text }} numberOfLines={1}>{b.desc}</Text>
                        <Text style={{ fontSize: 10, color: C.text3 }}>{b.date} · {b.category}</Text>
                      </View>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: isSpPaid ? C.green : C.danger }}>{fmt(split?.amount || 0)}</Text>
                      <TouchableOpacity
                        onPress={() => { if (split?.id) { toggleSplitPaid(b.id, split.id, isSpPaid); Haptics.tapLight(); } }}
                        style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: isSpPaid ? C.greenBorder : C.orangeBorder, backgroundColor: isSpPaid ? C.greenBg : C.orangeBg }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: isSpPaid ? C.green : C.orange }}>{isSpPaid ? 'Paid' : 'Due'}</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            );
          })}
        </WebContainer>
      </ScrollView>
      <DateRangeSheet visible={showDR} current={range} onClose={() => setShowDR(false)} onApply={r => { setRange(r); setShowDR(false); }} />
    </SafeAreaView>
  );
}
