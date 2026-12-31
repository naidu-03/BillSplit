import { supabase } from './supabase';
import type { Bill, BillWithSplits, Category, Person, Budget, BillEdit, DateRange } from './types';

/* ── BILLS ── */
export async function fetchBills(range: DateRange): Promise<BillWithSplits[]> {
  const { data, error } = await supabase
    .from('bills').select('*, bill_splits(*)')
    .gte('date', range.from).lte('date', range.to)
    .order('date', { ascending: false });
  if (error) throw error;
  return (data || []).map((b: any) => ({ ...b, splits: b.bill_splits || [] }));
}

export async function fetchBillsForMonth(year: number, month: number): Promise<BillWithSplits[]> {
  const m    = String(month).padStart(2, '0');
  const last = new Date(year, month, 0).getDate();
  return fetchBills({ from: `${year}-${m}-01`, to: `${year}-${m}-${last}` });
}

export async function searchBills(query: string, range: DateRange): Promise<BillWithSplits[]> {
  const { data, error } = await supabase
    .from('bills').select('*, bill_splits(*)')
    .gte('date', range.from).lte('date', range.to)
    .ilike('desc', `%${query}%`)
    .order('date', { ascending: false });
  if (error) throw error;
  return (data || []).map((b: any) => ({ ...b, splits: b.bill_splits || [] }));
}

export async function addBill(
  bill: Omit<Bill, 'id' | 'user_id' | 'created_at'>,
  splits: { person_name: string; amount: number }[]
): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not logged in');
  const { data: newBill, error } = await supabase
    .from('bills').insert({ ...bill, user_id: user.id }).select().single();
  if (error) throw error;
  if (splits.length > 0) {
    const { error: se } = await supabase.from('bill_splits')
      .insert(splits.map(s => ({ bill_id: newBill.id, ...s, paid: bill.paid ?? false })));
    if (se) throw se;
  }
  return newBill.id;
}

export async function updateBill(
  id: string,
  bill: Partial<Omit<Bill, 'id' | 'user_id' | 'created_at'>>,
  splits: { person_name: string; amount: number }[]
): Promise<void> {
  const { error } = await supabase.from('bills').update(bill).eq('id', id);
  if (error) throw error;
  await supabase.from('bill_splits').delete().eq('bill_id', id);
  if (splits.length > 0) {
    const { error: se } = await supabase.from('bill_splits')
      .insert(splits.map(s => ({ bill_id: id, ...s, paid: bill.paid ?? false })));
    if (se) throw se;
  }
}

export async function toggleBillPaid(id: string, paid: boolean): Promise<void> {
  const { error } = await supabase.from('bills').update({ paid }).eq('id', id);
  if (error) throw error;
  const { error: se } = await supabase.from('bill_splits').update({ paid }).eq('bill_id', id);
  if (se) throw se;
}

export async function toggleSplitPaid(
  splitId: string,
  billId: string,
  paid: boolean,
  billPaid: boolean
): Promise<void> {
  const { error } = await supabase.from('bill_splits').update({ paid }).eq('id', splitId);
  if (error) throw error;
  const { error: be } = await supabase.from('bills').update({ paid: billPaid }).eq('id', billId);
  if (be) throw be;
}

export async function deleteBill(id: string): Promise<void> {
  const { data } = await supabase.from('bills').select('photo_url').eq('id', id).single();
  if (data?.photo_url) {
    const path = data.photo_url.split('/').slice(-2).join('/');
    await supabase.storage.from('bill-photos').remove([path]);
  }
  const { error } = await supabase.from('bills').delete().eq('id', id);
  if (error) throw error;
}

/* ── PHOTO ATTACHMENTS ── */
export async function uploadBillPhoto(billId: string, localUri: string): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not logged in');
  const ext = localUri.split('.').pop() || 'jpg';
  const filename = `${user.id}/${billId}.${ext}`;
  const blob = await (await fetch(localUri)).blob();
  const { error: ue } = await supabase.storage.from('bill-photos')
    .upload(filename, blob, { upsert: true, contentType: `image/${ext}` });
  if (ue) throw ue;
  const { data: { publicUrl } } = supabase.storage.from('bill-photos').getPublicUrl(filename);
  await supabase.from('bills').update({ photo_url: publicUrl }).eq('id', billId);
  return publicUrl;
}

/* ── RECURRING ── */
export async function fetchDueRecurringBills(): Promise<BillWithSplits[]> {
  const today = new Date().toISOString().split('T')[0];
  const { data, error } = await supabase
    .from('bills').select('*, bill_splits(*)').eq('is_recurring', true).lte('next_due', today);
  if (error) throw error;
  return (data || []).map((b: any) => ({ ...b, splits: b.bill_splits || [] }));
}

export async function triggerNextOccurrence(billId: string): Promise<void> {
  const { error } = await supabase.rpc('create_next_occurrence', { bill_id: billId });
  if (error) throw error;
}

/* ── EDIT HISTORY ── */
export async function fetchBillEdits(billId: string): Promise<BillEdit[]> {
  const { data, error } = await supabase
    .from('bill_edits').select('*').eq('bill_id', billId).order('edited_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/* ── BUDGETS ── */
export async function fetchBudgets(): Promise<Budget[]> {
  const { data, error } = await supabase.from('budgets').select('*').order('category');
  if (error) throw error;
  return data || [];
}

export async function upsertBudget(category: string, amount: number): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not logged in');
  const { error } = await supabase.from('budgets').upsert(
    { user_id: user.id, category, amount, period: 'monthly' },
    { onConflict: 'user_id,category,period' }
  );
  if (error) throw error;
}

export async function deleteBudget(id: string): Promise<void> {
  const { error } = await supabase.from('budgets').delete().eq('id', id);
  if (error) throw error;
}

/* ── CATEGORIES ── */
export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('*').order('name');
  if (error) throw error;
  return data || [];
}

export async function addCategory(name: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not logged in');
  const { error } = await supabase.from('categories').insert({ name, user_id: user.id });
  if (error) throw error;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}

/* ── PERSONS ── */
export async function fetchPersons(): Promise<Person[]> {
  const { data, error } = await supabase.from('persons').select('*').order('name');
  if (error) throw error;
  return data || [];
}

export async function addPerson(name: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not logged in');
  const { error } = await supabase.from('persons').insert({ name, user_id: user.id });
  if (error) throw error;
}

export async function deletePerson(id: string): Promise<void> {
  const { error } = await supabase.from('persons').delete().eq('id', id);
  if (error) throw error;
}
