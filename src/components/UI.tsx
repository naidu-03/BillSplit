import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { useColors } from '../lib/ThemeContext';
import { RADIUS, SPACING, fmt, catStyle, glossyCard } from '../lib/theme';

/* ── Responsive centered container for web/tablet ── */
export function WebContainer({ children, maxWidth = 960, style }: { children: React.ReactNode; maxWidth?: number; style?: any }) {
  return (
    <View style={[{ width: '100%', maxWidth: Platform.OS === 'web' ? maxWidth : undefined, alignSelf: 'center' }, style]}>
      {children}
    </View>
  );
}

/* ── Date range pill with < > month steppers and optional pin toggle ── */
export function DateRangePill({
  label,
  onOpen,
  onPrev,
  onNext,
  pinned,
  onTogglePin,
}: {
  label: string;
  onOpen: () => void;
  onPrev: () => void;
  onNext: () => void;
  pinned?: boolean;
  onTogglePin?: () => void;
}) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: pinned ? C.accent : C.border2,
        borderRadius: 20,
        backgroundColor: C.surface1,
        overflow: 'hidden',
      }}>
        <TouchableOpacity onPress={onPrev} style={{ paddingVertical: 5, paddingHorizontal: 9 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: C.text2 }}>{'<'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onOpen} style={{ paddingVertical: 5, paddingHorizontal: 6, borderLeftWidth: 0.5, borderRightWidth: 0.5, borderColor: C.border2 }}>
          <Text style={{ fontSize: 11, color: C.text, fontWeight: '500' }}>📅 {label}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onNext} style={{ paddingVertical: 5, paddingHorizontal: 9 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: C.text2 }}>{'>'}</Text>
        </TouchableOpacity>
      </View>
      {onTogglePin && (
        <TouchableOpacity
          onPress={onTogglePin}
          accessibilityLabel={pinned ? 'Unpin date range' : 'Fix date range'}
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: pinned ? C.accent : C.border2,
            backgroundColor: pinned ? C.accent : C.surface1,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 12, opacity: pinned ? 1 : 0.65 }}>📌</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

/* ── Stat card ── */
export function StatCard({ label, value, variant }: { label: string; value: string; variant?: 'default' | 'green' | 'orange' }) {
  const C = useColors();
  const bg = variant === 'green' ? C.greenBg : variant === 'orange' ? C.orangeBg : C.surface1;
  const border = variant === 'green' ? C.greenBorder : variant === 'orange' ? C.orangeBorder : C.border;
  const valColor = variant === 'green' ? C.green : variant === 'orange' ? C.orange : C.text;
  const lblColor = variant === 'green' ? C.green : variant === 'orange' ? C.orange : C.text3;
  return (
    <View style={[
      glossyCard(C),
      { flex: 1, backgroundColor: bg, borderRadius: RADIUS.md, padding: 12, borderColor: border },
    ]}>
      <Text style={{ fontSize: 11, color: lblColor, marginBottom: 3, fontWeight: '600' }}>{label}</Text>
      <Text style={{ fontSize: 21, fontWeight: '800', color: valColor }}>{value}</Text>
    </View>
  );
}

/* ── Category avatar circle ── */
export function CatAvatar({ name, size = 32, scheme }: { name: string; size?: number; scheme?: any }) {
  const cs = catStyle(name, scheme);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: cs.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.33, fontWeight: '700', color: cs.text }}>{name.slice(0, 2)}</Text>
    </View>
  );
}

/* ── Chip filter row ── */
export function ChipRow({ options, selected, onSelect }: { options: string[]; selected: string; onSelect: (v: string) => void }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 6, paddingVertical: 4, paddingHorizontal: 14 }}>
      {options.map(o => {
        const on = selected === o;
        return (
          <TouchableOpacity key={o} onPress={() => onSelect(o)} style={{ paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: on ? C.text : C.border2, backgroundColor: on ? C.text : C.surface }}>
            <Text style={{ fontSize: 12, color: on ? C.bg : C.text2 }}>{o}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/* ── Tag badge ── */
export function Tag({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 }}>
      <Text style={{ fontSize: 10, fontWeight: '600', color }}>{label}</Text>
    </View>
  );
}

/* ── Section header ── */
export function SectionHeader({ label, right }: { label: string; right?: React.ReactNode }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}>
      <Text style={{ fontSize: 10, color: C.text3, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '600' }}>{label}</Text>
      {right}
    </View>
  );
}

/* ── Primary button ── */
export function PrimaryBtn({ label, onPress, loading }: { label: string; onPress: () => void; loading?: boolean }) {
  const C = useColors();
  return (
    <TouchableOpacity onPress={onPress} style={{ backgroundColor: C.text, borderRadius: RADIUS.md, padding: 12, alignItems: 'center', flex: 1 }}>
      {loading ? <ActivityIndicator color={C.bg} /> : <Text style={{ color: C.bg, fontSize: 13, fontWeight: '700' }}>{label}</Text>}
    </TouchableOpacity>
  );
}

/* ── Ghost button ── */
export function GhostBtn({ label, onPress }: { label: string; onPress: () => void }) {
  const C = useColors();
  return (
    <TouchableOpacity onPress={onPress} style={{ backgroundColor: C.surface1, borderRadius: RADIUS.md, padding: 12, alignItems: 'center', flex: 1, borderWidth: 0.5, borderColor: C.border2 }}>
      <Text style={{ color: C.text2, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </TouchableOpacity>
  );
}

/* ── Offline banner ── */
export function OfflineBanner() {
  const C = useColors();
  return (
    <View style={{ backgroundColor: C.orangeBg, padding: 8, alignItems: 'center' }}>
      <Text style={{ fontSize: 12, color: C.orange, fontWeight: '600' }}>No internet connection — showing cached data</Text>
    </View>
  );
}

/* ── Skeleton loader ── */
export function SkeletonCard() {
  const C = useColors();
  return (
    <View style={{ backgroundColor: C.surface, borderRadius: RADIUS.md, padding: 14, marginBottom: 8, borderWidth: 0.5, borderColor: C.border }}>
      <View style={{ height: 12, backgroundColor: C.surface2, borderRadius: 4, width: '60%', marginBottom: 8 }} />
      <View style={{ height: 10, backgroundColor: C.surface2, borderRadius: 4, width: '40%' }} />
    </View>
  );
}
