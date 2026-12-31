import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BillWithSplits, DateRange } from './types';
import { fetchBills } from './db';
import { defaultRange } from '../store/billStore';

export function useIndependentDateRange(pinKey: string, storeBills: BillWithSplits[]) {
  const [range, setRangeState] = useState<DateRange>(() => defaultRange());
  const [pinned, setPinned] = useState(false);
  const [scopedBills, setScopedBills] = useState<BillWithSplits[] | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(pinKey)
      .then(saved => {
        if (!mounted || !saved) return;
        const parsed = JSON.parse(saved);
        if (parsed?.pinned && parsed?.range?.from && parsed?.range?.to) {
          setPinned(true);
          setRangeState(parsed.range);
        }
      })
      .catch(() => {})
      .finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, [pinKey]);

  const loadForRange = useCallback(async (r: DateRange) => {
    try {
      const data = await fetchBills(r);
      setScopedBills(data);
    } catch {
      setScopedBills(null);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    loadForRange(range);
  }, [ready, range, storeBills, loadForRange]);

  const setRange = useCallback((next: DateRange | ((prev: DateRange) => DateRange)) => {
    setRangeState(prev => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      if (pinned) {
        AsyncStorage.setItem(pinKey, JSON.stringify({ pinned: true, range: resolved })).catch(() => {});
      }
      return resolved;
    });
  }, [pinned, pinKey]);

  const togglePin = useCallback(async () => {
    const next = !pinned;
    if (next) {
      setPinned(true);
      await AsyncStorage.setItem(pinKey, JSON.stringify({ pinned: true, range })).catch(() => {});
    } else {
      const def = defaultRange();
      setPinned(false);
      setRangeState(def);
      await AsyncStorage.removeItem(pinKey).catch(() => {});
    }
  }, [pinned, pinKey, range]);

  const bills = scopedBills ?? storeBills.filter(b => b.date >= range.from && b.date <= range.to);
  return { range, setRange, pinned, togglePin, bills };
}
