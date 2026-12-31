export interface Bill {
  id: string;
  user_id: string;
  desc: string;
  amount: number;
  category: string;
  date: string;           // YYYY-MM-DD
  pay_type: 'Credit Card' | 'UPI';
  upi_app?: string | null;
  paid: boolean;
  photo_url?: string | null;
  is_recurring?: boolean;
  recurrence?: 'monthly' | 'weekly' | null;
  next_due?: string | null;
  created_at: string;
}

export interface BillSplit {
  id: string;
  bill_id: string;
  person_name: string;
  amount: number;
  paid?: boolean;
}

export interface BillWithSplits extends Bill {
  splits: BillSplit[];
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
}

export interface Person {
  id: string;
  user_id: string;
  name: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  period: 'monthly' | 'weekly';
}

export interface DateRange {
  from: string;  // YYYY-MM-DD
  to: string;    // YYYY-MM-DD
}

export interface BillEdit {
  id: string;
  bill_id: string;
  edited_at: string;
  field: string;
  old_value: string | null;
  new_value: string | null;
}
