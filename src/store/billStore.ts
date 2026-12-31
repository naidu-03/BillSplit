import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import type { BillWithSplits, Category, Person, DateRange } from '../lib/types';
import {
  fetchBills, fetchCategories, fetchPersons,
  toggleBillPaid as dbTogglePaid,
  toggleSplitPaid as dbToggleSplitPaid,
  addBill as dbAdd, updateBill as dbUpdate, deleteBill as dbDelete,
  addCategory as dbAddCat, deleteCategory as dbDelCat,
  addPerson as dbAddPer, deletePerson as dbDelPer,
} from '../lib/db';
import { friendlyError } from '../lib/errors';

function totals(bills: BillWithSplits[]) {
  const totalSpent = bills.reduce((s, b) => s + b.amount, 0);
  const totalPaid  = bills.filter(b => b.paid).reduce((s, b) => s + b.amount, 0);
  return { totalSpent, totalPaid, totalDue: totalSpent - totalPaid };
}

function defaultRange(): DateRange {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const last = new Date(y, now.getMonth() + 1, 0).getDate();
  return { from: `${y}-${m}-01`, to: `${y}-${m}-${last}` };
}

interface BillStore {
  bills: BillWithSplits[];
  categories: Category[];
  persons: Person[];
  loading: boolean;
  refreshing: boolean;
  isOffline: boolean;
  error: string | null;
  dateRange: DateRange;
  totalSpent: number;
  totalPaid: number;
  totalDue: number;
  setDateRange: (r: DateRange) => void;
  loadAll: (pull?: boolean) => Promise<void>;
  togglePaid: (id: string, current: boolean) => Promise<void>;
  toggleSplitPaid: (billId: string, splitId: string, currentPaid: boolean) => Promise<void>;
  saveBill: (bill: any, splits: any[], editId?: string) => Promise<void>;
  removeBill: (id: string) => Promise<void>;
  addCategory: (name: string) => Promise<void>;
  removeCategory: (id: string) => Promise<void>;
  addPerson: (name: string) => Promise<void>;
  removePerson: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useBillStore = create<BillStore>()(
  subscribeWithSelector((set, get) => ({
    bills: [], categories: [], persons: [],
    loading: false, refreshing: false, isOffline: false, error: null,
    dateRange: defaultRange(),
    totalSpent: 0, totalPaid: 0, totalDue: 0,

    setDateRange: (r) => { set({ dateRange: r }); get().loadAll(); },

    loadAll: async (pull = false) => {
      const { bills, dateRange } = get();
      if (pull) set({ refreshing: true });
      else if (!bills.length) set({ loading: true });
      try {
        const [b, c, p] = await Promise.all([
          fetchBills(dateRange), fetchCategories(), fetchPersons(),
        ]);
        set({ bills: b, categories: c, persons: p, isOffline: false, error: null, ...totals(b) });
      } catch (err) {
        set({ isOffline: true, error: friendlyError(err) });
      } finally { set({ loading: false, refreshing: false }); }
    },

    togglePaid: async (id, current) => {
      const next = !current;
      set(s => {
        const bills = s.bills.map(b => b.id === id
          ? { ...b, paid: next, splits: b.splits.map(sp => ({ ...sp, paid: next })) }
          : b);
        return { bills, ...totals(bills) };
      });
      try { await dbTogglePaid(id, next); }
      catch (err) {
        await get().loadAll();
        set({ error: friendlyError(err) });
      }
    },

    toggleSplitPaid: async (billId, splitId, currentPaid) => {
      const next = !currentPaid;
      let nextBillPaid = next;
      set(s => {
        const bills = s.bills.map(b => {
          if (b.id !== billId) return b;
          const splits = b.splits.map(sp => sp.id === splitId ? { ...sp, paid: next } : sp);
          nextBillPaid = splits.length > 0 && splits.every(sp => sp.paid ?? false);
          return { ...b, splits, paid: nextBillPaid };
        });
        return { bills, ...totals(bills) };
      });
      try { await dbToggleSplitPaid(splitId, billId, next, nextBillPaid); }
      catch (err) {
        await get().loadAll();
        set({ error: friendlyError(err) });
      }
    },

    saveBill: async (bill, splits, editId) => {
      try {
        if (editId) await dbUpdate(editId, bill, splits);
        else await dbAdd(bill, splits);
        await get().loadAll();
      } catch (err) { set({ error: friendlyError(err) }); throw err; }
    },

    removeBill: async (id) => {
      set(s => { const bills = s.bills.filter(b => b.id !== id); return { bills, ...totals(bills) }; });
      try { await dbDelete(id); }
      catch (err) { await get().loadAll(); set({ error: friendlyError(err) }); throw err; }
    },

    addCategory: async (name) => {
      await dbAddCat(name);
      set({ categories: await fetchCategories() });
    },
    removeCategory: async (id) => {
      await dbDelCat(id);
      set(s => ({ categories: s.categories.filter(c => c.id !== id) }));
    },
    addPerson: async (name) => {
      await dbAddPer(name);
      set({ persons: await fetchPersons() });
    },
    removePerson: async (id) => {
      await dbDelPer(id);
      set(s => ({ persons: s.persons.filter(p => p.id !== id) }));
    },
    clearError: () => set({ error: null }),
  }))
);

export const useBills        = () => useBillStore(s => s.bills);
export const useCategories   = () => useBillStore(s => s.categories);
export const usePersons      = () => useBillStore(s => s.persons);
export const useTotals       = () => useBillStore(useShallow(s => ({ totalSpent: s.totalSpent, totalPaid: s.totalPaid, totalDue: s.totalDue })));
export const useDateRange    = () => useBillStore(s => s.dateRange);
export const useStoreLoading = () => useBillStore(useShallow(s => ({ loading: s.loading, refreshing: s.refreshing })));
export const useIsOffline    = () => useBillStore(s => s.isOffline);
export const useStoreActions = () => useBillStore(useShallow(s => ({
  loadAll: s.loadAll, togglePaid: s.togglePaid, toggleSplitPaid: s.toggleSplitPaid, saveBill: s.saveBill,
  removeBill: s.removeBill, addCategory: s.addCategory, removeCategory: s.removeCategory,
  addPerson: s.addPerson, removePerson: s.removePerson,
  setDateRange: s.setDateRange, clearError: s.clearError,
})));
