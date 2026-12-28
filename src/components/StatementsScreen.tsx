import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../lib/ThemeContext';
import { SPACING, fmt, catStyle } from '../lib/theme';
import { useBillStore, useStoreActions } from '../store/billStore';
import type { DateRange } from '../lib/types';
import { StatCard, WebContainer } from './UI';
import DateRangeSheet from './DateRangeSheet';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

export default function StatementsScreen() {
  const C = useColors();
  const BILLS = useBillStore(s => s.bills);
  const { loadAll } = useStoreActions();
  const refreshing = useBillStore(s => s.refreshing);
  const now = new Date(); const y = now.getFullYear(); const m = String(now.getMonth() + 1).padStart(2, '0');
  const [range, setRange] = useState<DateRange>({ from: `${y}-${m}-01`, to: `${y}-${m}-${new Date(y, now.getMonth() + 1, 0).getDate()}` });
  const [showDR, setShowDR] = useState(false);
  const [filter, setFilter] = useState('all');

  let list = BILLS.filter(b => b.date >= range.from && b.date <= range.to).sort((a, b) => b.date.localeCompare(a.date));
  if (filter === 'cc') list = list.filter(b => b.pay_type === 'Credit Card');
  if (filter === 'upi') list = list.filter(b => b.pay_type === 'UPI');
  if (filter === 'paid') list = list.filter(b => b.paid);
  if (filter === 'due') list = list.filter(b => !b.paid);

  const total = list.reduce((s, b) => s + b.amount, 0);
  const paid = list.filter(b => b.paid).reduce((s, b) => s + b.amount, 0);

  async function exportCSV() {
    const header = 'Description,Category,Date,Amount,Payment,UPI App,Persons,Paid\n';
    const rows = list.map(b => `"${b.desc.replace(/"/g, '""')}","${b.category}","${b.date}",${b.amount},"${b.pay_type}","${b.upi_app || ''}","${b.splits.map(s => `${s.person_name}:${s.amount}`).join('; ')}",${b.paid}`).join('\n');
    const csv = header + rows;
    if (Platform.OS === 'web') {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `BillSplit_Statements_${range.from}_to_${range.to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const path = FileSystem.cacheDirectory + 'BillSplit_Statements.csv';
    await FileSystem.writeAsStringAsync(path, csv, { encoding: FileSystem.EncodingType.UTF8 });
    await Sharing.shareAsync(path, { mimeType: 'text/csv' });
  }

  const drLabel = `${new Date(range.from + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${new Date(range.to + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={{ backgroundColor: C.surface, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
        <WebContainer style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.lg }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>Statements</Text>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TouchableOpacity onPress={() => setShowDR(true)} style={{ borderWidth: 1, borderColor: C.border2, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 11 }}>
              <Text style={{ fontSize: 11, color: C.text }}>📅 {drLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={exportCSV} style={{ paddingHorizontal: 10, height: 30, borderRadius: 15, borderWidth: 0.5, borderColor: C.border2, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 }}>
              <Text style={{ color: C.text2, fontSize: 12, fontWeight: '600' }}>↓ CSV</Text>
            </TouchableOpacity>
          </View>
        </WebContainer>
      </View>
      <WebContainer style={{ flexDirection: 'row', gap: 6, padding: SPACING.sm, paddingHorizontal: 14 }}>
        {['All', 'CC', 'UPI', 'Paid', 'Due'].map(f => (
          <TouchableOpacity key={f} onPress={() => setFilter(f.toLowerCase())} style={{ paddingHorizontal: 11, paddingVertical: 4, borderRadius: 20, borderWidth: 1, borderColor: filter === f.toLowerCase() ? C.text : C.border2, backgroundColor: filter === f.toLowerCase() ? C.text : C.surface }}>
            <Text style={{ fontSize: 11, color: filter === f.toLowerCase() ? C.bg : C.text2 }}>{f}</Text>
          </TouchableOpacity>
        ))}
      </WebContainer>
      <FlatList
        data={list}
        keyExtractor={b => b.id}
        contentContainerStyle={{ paddingBottom: 80 }}
        ListHeaderComponent={
          <WebContainer style={{ padding: 12, backgroundColor: C.surface1, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <StatCard label="Total" value={fmt(total)} />
              <StatCard label="Bills" value={String(list.length)} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <StatCard label="✓ Paid" value={fmt(paid)} variant="green" />
              <StatCard label="⏳ Due" value={fmt(total - paid)} variant="orange" />
            </View>
          </WebContainer>
        }
        ListEmptyComponent={<Text style={{ textAlign: 'center', padding: 24, color: C.text3 }}>No statements in this range</Text>}
        renderItem={({ item: b }) => {
          const cs = catStyle(b.category);
          return (
            <WebContainer style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: C.surface, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: cs.bg, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Text style={{ fontSize: 9, fontWeight: '700', color: cs.text }}>{b.category.slice(0, 2)}</Text></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: C.text }} numberOfLines={1}>{b.desc}</Text>
                <Text style={{ fontSize: 10, color: C.text3, marginTop: 1 }}>{b.date} · {b.category} · {b.splits.map(s => s.person_name).join(', ')}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: b.paid ? C.green : C.danger }}>{fmt(b.amount)}</Text>
                <View style={{ flexDirection: 'row', gap: 3, marginTop: 2 }}>
                  <View style={{ backgroundColor: b.pay_type === 'Credit Card' ? '#f0eeff' : '#eaf0fe', borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1 }}><Text style={{ fontSize: 9, fontWeight: '600', color: b.pay_type === 'Credit Card' ? '#6d4bc0' : '#1a6ef5' }}>{b.pay_type === 'Credit Card' ? 'CC' : (b.upi_app || 'UPI')}</Text></View>
                  <View style={{ backgroundColor: b.paid ? C.greenBg : C.orangeBg, borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1 }}><Text style={{ fontSize: 9, fontWeight: '600', color: b.paid ? C.green : C.orange }}>{b.paid ? '✓' : '⏳'}</Text></View>
                </View>
              </View>
            </WebContainer>
          );
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}
      />
      <DateRangeSheet visible={showDR} current={range} onClose={() => setShowDR(false)} onApply={r => { setRange(r); setShowDR(false); }} />
    </SafeAreaView>
  );
}
