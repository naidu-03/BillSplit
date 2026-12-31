import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../lib/ThemeContext';
import { SPACING, fmt, catStyle, glossyCard } from '../lib/theme';
import { useBillStore, useStoreActions } from '../store/billStore';
import { fetchBills } from '../lib/db';
import type { BillWithSplits } from '../lib/types';
import { StatCard, WebContainer, SectionHeader } from './UI';
import BillFormModal from './BillFormModal';
import * as Haptics from '../lib/haptics';

const DEFAULT_UPI = ['GPay', 'PhonePe', 'Paytm', 'BHIM', 'Cred'];

export default function HomeScreen() {
  const C = useColors();
  const storeBills = useBillStore(s => s.bills);
  const { loadAll, togglePaid } = useStoreActions();
  const refreshing = useBillStore(s => s.refreshing);
  const [allBills, setAllBills] = useState<BillWithSplits[] | null>(null);
  const [selYear, setSelYear] = useState(() => new Date().getFullYear());
  const [aTab, setATab] = useState<'year' | 'compare' | 'predict'>('year');
  const [selMon, setSelMon] = useState<{ y: number; m: number } | null>(null);
  const [hpf, setHpf] = useState('all');
  const [yrSel, setYrSel] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [upiApps, setUpiApps] = useState(DEFAULT_UPI);

  const now = new Date();
  const isCurrentYear = selYear === now.getFullYear();
  const refMonth = isCurrentYear ? now.getMonth() : 11;

  const loadHomeBills = useCallback(async () => {
    const from = `${selYear - 1}-01-01`;
    const to = `${selYear}-12-31`;
    try {
      const data = await fetchBills({ from, to });
      setAllBills(data);
    } catch {
      // keep existing or fallback to storeBills
    }
  }, [selYear]);

  useEffect(() => {
    loadHomeBills();
  }, [storeBills, loadHomeBills]);

  const BILLS = allBills ?? storeBills;
  const mBills = (y: number, m: number) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const f = `${y}-${pad(m + 1)}-01`;
    const t = `${y}-${pad(m + 1)}-${pad(new Date(y, m + 1, 0).getDate())}`;
    return BILLS.filter(b => b.date >= f && b.date <= t);
  };

  const last12 = () => {
    const a = [];
    for (let i = 11; i >= 0; i--) { const d = new Date(selYear, refMonth - i, 1); a.push({ y: d.getFullYear(), m: d.getMonth(), lbl: d.toLocaleDateString('en-IN', { month: 'short' }) }); }
    return a;
  };

  const activeYear  = selMon ? selMon.y : selYear;
  const activeMonth = selMon ? selMon.m : refMonth;
  const activeMonthLabel = new Date(activeYear, activeMonth, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

  const cur = mBills(activeYear, activeMonth);
  const curT = cur.reduce((s, b) => s + b.amount, 0);
  const curPaid = cur.filter(b => b.paid).reduce((s, b) => s + b.amount, 0);
  const curCC = cur.filter(b => b.pay_type === 'Credit Card').reduce((s, b) => s + b.amount, 0);
  const curUPI = cur.filter(b => b.pay_type === 'UPI').reduce((s, b) => s + b.amount, 0);
  const prevD = new Date(activeYear, activeMonth - 1, 1);
  const prevT = mBills(prevD.getFullYear(), prevD.getMonth()).reduce((s, b) => s + b.amount, 0);
  const pct = prevT > 0 ? Math.round(((curT - prevT) / prevT) * 100) : 0;

  const mons = last12();
  const mTots = mons.map(m => mBills(m.y, m.m).reduce((s, b) => s + b.amount, 0));
  const mMax = Math.max(...mTots, 1);

  const s = StyleSheet.create({
    hero: {
      backgroundColor: '#0f172a',
      borderRadius: 18,
      padding: 18,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.14)',
      borderTopColor: 'rgba(255,255,255,0.28)',
      ...(Platform.OS === 'web'
        ? {
            backgroundImage: 'linear-gradient(135deg, rgba(30, 58, 138, 0.72) 0%, rgba(15, 23, 42, 0.92) 55%, rgba(17, 24, 39, 0.96) 100%)',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 14px 36px rgba(15, 23, 42, 0.45), inset 0 1px 0 rgba(255,255,255,0.24)',
          }
        : {}),
    },
    heroLbl: { fontSize: 11, color: 'rgba(255,255,255,0.65)', marginBottom: 3, fontWeight: '600' },
    heroAmt: { fontSize: 30, fontWeight: '800', color: '#fff', letterSpacing: -1 },
    heroCh: { fontSize: 12, fontWeight: '600', marginTop: 3 },
    bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 60, marginTop: 12 },
    atabs: { flexDirection: 'row', gap: 6, marginBottom: 12 },
    atab: { flex: 1, padding: 8, borderRadius: 18, borderWidth: 1, borderColor: C.border2, backgroundColor: C.surface1, alignItems: 'center' },
    atab_on: { borderColor: C.accent, backgroundColor: C.accentBg },
    yrBox: { ...glossyCard(C), borderRadius: 16, padding: 14, marginBottom: 10 },
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={{ backgroundColor: C.surface, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
        <WebContainer style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.lg }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>Home</Text>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.border2, borderRadius: 20, backgroundColor: C.surface1, overflow: 'hidden' }}>
              <TouchableOpacity onPress={() => { setSelYear(y => y - 1); setSelMon(null); setYrSel(null); }} style={{ paddingVertical: 5, paddingHorizontal: 9 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: C.text2 }}>{'<'}</Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 12, fontWeight: '700', color: C.text, paddingHorizontal: 8 }}>{selYear}</Text>
              <TouchableOpacity onPress={() => { setSelYear(y => y + 1); setSelMon(null); setYrSel(null); }} style={{ paddingVertical: 5, paddingHorizontal: 9 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: C.text2 }}>{'>'}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => setShowForm(true)} style={{ backgroundColor: C.accent, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 12 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#fff' }}>+ Add Bill</Text>
            </TouchableOpacity>
          </View>
        </WebContainer>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 80 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { loadAll(true); loadHomeBills(); }} />}>
        <WebContainer>
        {/* Hero */}
        <View style={s.hero}>
          <Text style={s.heroLbl}>{selMon ? `Total in ${activeMonthLabel}` : isCurrentYear ? 'Total this month' : `Total in Dec ${selYear}`}</Text>
          <Text style={s.heroAmt}>{fmt(curT)}</Text>
          {prevT > 0 && <Text style={[s.heroCh, { color: pct > 0 ? '#f5605a' : '#3ecf72' }]}>{pct > 0 ? '▲' : '▼'} {Math.abs(pct)}% vs last month</Text>}
          {/* 12-month mini bar chart */}
          <View style={s.bar}>
            {mons.map((m, i) => {
              const t = mTots[i]; const h = Math.max(t > 0 ? 3 : 1, Math.round((t / mMax) * 54));
              const isCur = m.y === selYear && m.m === refMonth;
              const isSel = selMon && selMon.y === m.y && selMon.m === m.m;
              return (
                <TouchableOpacity key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}
                  onPress={() => t > 0 && setSelMon(isSel ? null : { y: m.y, m: m.m })}>
                  <View style={{ width: '100%', height: h, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: isSel ? '#fff' : isCur ? '#4d9ef8' : t > 0 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.1)' }} />
                  <Text style={{ fontSize: 7, color: isCur || isSel ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.35)', marginTop: 2 }}>{m.lbl}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Stat cards */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <StatCard label="✓ Paid" value={fmt(curPaid)} variant="green" />
          <StatCard label="⏳ Due" value={fmt(curT - curPaid)} variant="orange" />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          <StatCard label="CC spend" value={fmt(curCC)} />
          <StatCard label="UPI spend" value={fmt(curUPI)} />
        </View>

        {/* Recent Bills */}
        {(selMon ? cur : BILLS.filter(b => b.date.startsWith(String(selYear)))).length > 0 && (
          <View style={{ marginBottom: 14 }}>
            <SectionHeader label={selMon ? `Bills in ${activeMonthLabel}` : `Recent bills (${selYear})`} />
            <View style={{ ...glossyCard(C), borderRadius: 16, overflow: 'hidden' }}>
              {(selMon ? [...cur] : BILLS.filter(b => b.date.startsWith(String(selYear)))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map((b, i) => {
                const cs = catStyle(b.category);
                return (
                  <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderTopWidth: i === 0 ? 0 : 0.5, borderTopColor: C.border }}>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: cs.bg, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: cs.text }}>{b.category.slice(0, 2)}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ fontSize: 13, fontWeight: '600', color: C.text }} numberOfLines={1}>{b.desc}</Text>
                      <Text style={{ fontSize: 10, color: C.text3 }}>{b.date} · {b.splits.map(sp => sp.person_name).join(', ') || b.category}</Text>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: b.paid ? C.green : C.danger }}>{fmt(b.amount)}</Text>
                    <TouchableOpacity
                      onPress={() => { togglePaid(b.id, b.paid); Haptics.tapLight(); }}
                      style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: b.paid ? C.greenBg : C.orangeBg }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: b.paid ? C.green : C.orange }}>{b.paid ? 'Paid' : 'Due'}</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Analytics */}
        <View style={{ borderTopWidth: 0.5, borderTopColor: C.border, marginBottom: 12 }} />
        <Text style={{ fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 12 }}>Analytics</Text>
        <View style={s.atabs}>
          {(['year', 'compare', 'predict'] as const).map(t => (
            <TouchableOpacity key={t} style={[s.atab, aTab === t && s.atab_on]} onPress={() => setATab(t)}>
              <Text style={{ fontSize: 11, color: aTab === t ? C.text : C.text2, fontWeight: aTab === t ? '700' : '400' }}>
                {t === 'year' ? 'Year review' : t === 'compare' ? 'Compare' : 'Predictions'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {aTab === 'year' && (() => {
          const yrB = BILLS.filter(b => b.date >= `${selYear}-01-01` && b.date <= `${selYear}-12-31`);
          const yrT = yrB.reduce((s, b) => s + b.amount, 0);
          const yrMonTots = Array.from({ length: 12 }, (_, mIdx) => mBills(selYear, mIdx).reduce((s, b) => s + b.amount, 0));
          const active = yrMonTots.filter(v => v > 0);
          const avg = active.length ? Math.round(yrT / active.length) : 0;
          const ycm: Record<string, number> = {};
          yrB.forEach(b => { ycm[b.category] = (ycm[b.category] || 0) + b.amount; });
          const topC = Object.entries(ycm).sort((a, b) => b[1] - a[1])[0];
          return (
            <View>
              <View style={s.yrBox}>
                <Text style={{ fontSize: 9, color: C.text3, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '600', marginBottom: 8 }}>{selYear} — Monthly spend</Text>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 80 }}>
                  {mons.map((m, i) => { const t = mTots[i]; const h = Math.max(t > 0 ? 3 : 1, Math.round((t / mMax) * 74)); const isCur = m.y === selYear && m.m === refMonth; const isSel = yrSel === i;
                    return <TouchableOpacity key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }} onPress={() => t > 0 && setYrSel(yrSel === i ? null : i)}>
                      <View style={{ width: '100%', height: h, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: isSel ? C.text : isCur ? C.accent : t > 0 ? C.border2 : C.surface2 }} />
                      <Text style={{ fontSize: 7, color: isCur || isSel ? '#1a6ef5' : C.text3, marginTop: 2 }}>{m.lbl}</Text>
                    </TouchableOpacity>;
                  })}
                </View>
                {yrSel !== null && <Text style={{ fontSize: 11, color: C.text2, marginTop: 6 }}>{mons[yrSel].lbl}: {fmt(mTots[yrSel])} · {mBills(mons[yrSel].y, mons[yrSel].m).length} bills</Text>}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <StatCard label="Year total" value={fmt(yrT)} />
                <StatCard label="Monthly avg" value={fmt(avg)} />
              </View>
              {topC && (() => { const cs = catStyle(topC[0]); return (
                <View style={[s.yrBox]}>
                  <Text style={{ fontSize: 9, color: C.text3, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '600', marginBottom: 8 }}>Top category this year</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: cs.bg, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 11, fontWeight: '700', color: cs.text }}>{topC[0].slice(0, 2)}</Text></View>
                    <View style={{ flex: 1 }}><Text style={{ fontSize: 14, fontWeight: '700', color: C.text }}>{topC[0]}</Text><Text style={{ fontSize: 11, color: C.text3 }}>{yrT > 0 ? Math.round(topC[1] / yrT * 100) : 0}% of year</Text></View>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: C.danger }}>{fmt(topC[1])}</Text>
                  </View>
                </View>); })()}
            </View>);
        })()}

        {aTab === 'compare' && (() => {
          const curB = mBills(now.getFullYear(), now.getMonth());
          const prevD2 = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          const prevB = mBills(prevD2.getFullYear(), prevD2.getMonth());
          const cT = curB.reduce((s, b) => s + b.amount, 0);
          const pT = prevB.reduce((s, b) => s + b.amount, 0);
          const p2 = pT > 0 ? Math.round(((cT - pT) / pT) * 100) : 0;
          const cLbl = new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
          const pLbl = new Date(prevD2.getFullYear(), prevD2.getMonth(), 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
          const pcm: Record<string, number> = {}; prevB.forEach(b => { pcm[b.category] = (pcm[b.category] || 0) + b.amount; });
          const ccm: Record<string, number> = {}; curB.forEach(b => { ccm[b.category] = (ccm[b.category] || 0) + b.amount; });
          const allC = [...new Set([...Object.keys(pcm), ...Object.keys(ccm)])].sort((a, b) => (ccm[b] || 0) - (ccm[a] || 0));
          const mxC = Math.max(...allC.map(c => Math.max(pcm[c] || 0, ccm[c] || 0)), 1);
          return (
            <View>
              <View style={{ flexDirection: 'row', backgroundColor: C.surface, borderRadius: 12, padding: 14, borderWidth: 0.5, borderColor: C.border, marginBottom: 8, alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1, alignItems: 'center' }}><Text style={{ fontSize: 11, color: C.text3, marginBottom: 3 }}>{pLbl}</Text><Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>{fmt(pT)}</Text><Text style={{ fontSize: 10, color: C.text3 }}>{prevB.length} bills</Text></View>
                <Text style={{ fontSize: 16, color: C.border2 }}>→</Text>
                <View style={{ flex: 1, alignItems: 'center' }}><Text style={{ fontSize: 11, color: C.text3, marginBottom: 3 }}>{cLbl}</Text><Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>{fmt(cT)}</Text><Text style={{ fontSize: 10, color: C.text3 }}>{curB.length} bills</Text></View>
              </View>
              {pT > 0 && cT > 0 && <View style={{ backgroundColor: p2 > 0 ? '#fdecea' : '#edf7f0', borderRadius: 10, padding: 10, marginBottom: 8, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: p2 > 0 ? C.danger : C.green }}>{p2 > 0 ? '▲' : '▼'} {Math.abs(p2)}% {p2 > 0 ? 'more' : 'less'} than {pLbl} · {fmt(Math.abs(cT - pT))} difference</Text>
              </View>}
              <View style={[s.yrBox]}>
                <Text style={{ fontSize: 9, color: C.text3, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '600', marginBottom: 10 }}>By category</Text>
                {allC.map(cat => { const cs = catStyle(cat); const prev = pcm[cat] || 0; const cur2 = ccm[cat] || 0; if (!prev && !cur2) return null;
                  return <View key={cat} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <Text style={{ fontSize: 11, color: C.text2, width: 80 }}>{cat}</Text>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={{ height: 6, backgroundColor: C.surface2, borderRadius: 3, overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, backgroundColor: cs.text, opacity: 0.38, width: `${Math.round((prev / mxC) * 100)}%` as any }} /></View>
                      <View style={{ height: 6, backgroundColor: C.surface2, borderRadius: 3, overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, backgroundColor: cs.text, width: `${Math.round((cur2 / mxC) * 100)}%` as any }} /></View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}><Text style={{ fontSize: 10, color: C.text3 }}>{prev > 0 ? fmt(prev) : '—'}</Text><Text style={{ fontSize: 10, color: C.text3 }}>{cur2 > 0 ? fmt(cur2) : '—'}</Text></View>
                  </View>;
                })}
              </View>
            </View>);
        })()}

        {aTab === 'predict' && (() => {
          const cur2 = mBills(now.getFullYear(), now.getMonth());
          const spent = cur2.reduce((s, b) => s + b.amount, 0);
          const day = now.getDate(); const totalD = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); const dLeft = totalD - day;
          const rate = day > 0 ? Math.round(spent / day) : 0; const projRem = rate * dLeft; const proj = spent + projRem;
          let s3 = 0, c3 = 0;
          for (let i = 1; i <= 3; i++) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); const t = mBills(d.getFullYear(), d.getMonth()).reduce((s, b) => s + b.amount, 0); if (t > 0) { s3 += t; c3++; } }
          const avg3 = c3 > 0 ? Math.round(s3 / c3) : 0; const vs = avg3 > 0 ? Math.round(((proj - avg3) / avg3) * 100) : 0;
          return (
            <View>
              <View style={{ backgroundColor: '#111', borderRadius: 12, padding: 16, marginBottom: 10, alignItems: 'center' }}>
                <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 3 }}>Projected month total</Text>
                <Text style={{ fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -1 }}>{fmt(proj)}</Text>
                {avg3 > 0 && <Text style={{ fontSize: 12, fontWeight: '600', marginTop: 3, color: vs > 0 ? '#f5605a' : '#3ecf72' }}>{vs > 0 ? '▲' : '▼'} {Math.abs(vs)}% vs 3-month avg</Text>}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <StatCard label="Spent so far" value={fmt(spent)} />
                <StatCard label="Days left" value={String(dLeft)} />
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <StatCard label="Daily rate" value={fmt(rate)} />
                {avg3 > 0 && <StatCard label="3-month avg" value={fmt(avg3)} />}
              </View>
              <View style={[s.yrBox]}>
                <Text style={{ fontSize: 9, color: C.text3, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '600', padding: 2, marginBottom: 6 }}>Breakdown</Text>
                {[['Spent this month', fmt(spent), C.text], ['Projected remaining', fmt(projRem), C.text2], ['Month-end projection', fmt(proj), '#1a6ef5'], avg3 ? ['3-month average', fmt(avg3), C.text3] : null].filter(Boolean).map(([l, v, c]: any) => (
                  <View key={l} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 0.5, borderTopColor: C.border }}>
                    <Text style={{ fontSize: 13, color: C.text2 }}>{l}</Text><Text style={{ fontSize: 13, fontWeight: '600', color: c }}>{v}</Text>
                  </View>
                ))}
              </View>
            </View>);
        })()}
        </WebContainer>
      </ScrollView>
      <BillFormModal
        visible={showForm}
        onClose={() => setShowForm(false)}
        editBill={null}
        upiApps={upiApps}
        onUpiAppsChange={setUpiApps}
      />
    </SafeAreaView>
  );
}
