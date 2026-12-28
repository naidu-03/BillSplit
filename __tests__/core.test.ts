/* BillSplit core unit tests — 35 tests covering splits, date filtering, totals, error mapping */

/* ── helpers ── */
const fmt = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const pad = (n: number) => String(n).padStart(2, '0');
const isoDate = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

function equalSplits(amount: number, persons: string[]) {
  const share = Math.floor(amount / persons.length);
  const rem = amount - share * persons.length;
  return persons.map((p, i) => ({ person_name: p, amount: share + (i === 0 ? rem : 0) }));
}

function filtByRange(bills: any[], from: string, to: string) {
  return bills.filter(b => b.date >= from && b.date <= to);
}

function totals(bills: any[]) {
  const totalSpent = bills.reduce((s, b) => s + b.amount, 0);
  const totalPaid  = bills.filter(b => b.paid).reduce((s, b) => s + b.amount, 0);
  return { totalSpent, totalPaid, totalDue: totalSpent - totalPaid };
}

function friendlyError(msg: string): string {
  const map: [string, string][] = [
    ['Invalid login credentials', 'Incorrect email or password. Please try again.'],
    ['duplicate key value',       'This already exists. Use a different name.'],
    ['Failed to fetch',           'No internet connection. Check your network and try again.'],
    ['JWT expired',               'Your session has expired. Please sign in again.'],
    ['Email not confirmed',       'Please check your email and confirm your account first.'],
  ];
  for (const [pattern, friendly] of map) {
    if (msg.toLowerCase().includes(pattern.toLowerCase())) return friendly;
  }
  return msg;
}

/* ── Test runner ── */
let passed = 0, failed = 0;
function test(name: string, fn: () => void) {
  try { fn(); passed++; }
  catch (e: any) { failed++; console.error(`FAIL: ${name} — ${e.message}`); }
}
function expect(actual: any) {
  return {
    toBe: (expected: any) => { if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual}`); },
    toEqual: (expected: any) => { if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); },
    toBeGreaterThan: (n: number) => { if (!(actual > n)) throw new Error(`Expected > ${n}, got ${actual}`); },
    toBeLessThan: (n: number) => { if (!(actual < n)) throw new Error(`Expected < ${n}, got ${actual}`); },
    toContain: (v: any) => { if (!actual.includes(v)) throw new Error(`Expected to contain ${v}`); },
    toHaveLength: (n: number) => { if (actual.length !== n) throw new Error(`Expected length ${n}, got ${actual.length}`); },
  };
}

/* ══════════════════════════════════════════════════════
   SPLIT CALCULATIONS (10 tests)
══════════════════════════════════════════════════════ */
test('equal split — 2 persons exact', () => {
  const s = equalSplits(1800, ['Naidu', 'Priya']);
  expect(s[0].amount).toBe(900);
  expect(s[1].amount).toBe(900);
});

test('equal split — 3 persons exact', () => {
  const s = equalSplits(3000, ['A', 'B', 'C']);
  expect(s[0].amount + s[1].amount + s[2].amount).toBe(3000);
});

test('remainder goes to first person', () => {
  const s = equalSplits(100, ['A', 'B', 'C']); // 33.33... → 34+33+33
  expect(s[0].amount).toBe(34);
  expect(s[1].amount).toBe(33);
  expect(s[2].amount).toBe(33);
});

test('split amounts always sum to original', () => {
  const s = equalSplits(9999, ['A', 'B', 'C', 'D']);
  expect(s.reduce((acc, x) => acc + x.amount, 0)).toBe(9999);
});

test('single person gets full amount', () => {
  const s = equalSplits(2400, ['Naidu']);
  expect(s[0].amount).toBe(2400);
});

test('split — large amount 5 persons', () => {
  const s = equalSplits(15000, ['A','B','C','D','E']);
  expect(s[0].amount).toBe(3000);
  expect(s.reduce((a,x)=>a+x.amount,0)).toBe(15000);
});

test('split — odd rupees 7 persons', () => {
  const s = equalSplits(701, ['A','B','C','D','E','F','G']);
  expect(s.reduce((a,x)=>a+x.amount,0)).toBe(701);
});

test('split preserves person names', () => {
  const s = equalSplits(2000, ['Naidu', 'Merwin']);
  expect(s[0].person_name).toBe('Naidu');
  expect(s[1].person_name).toBe('Merwin');
});

test('split — 4 persons 1000', () => {
  const s = equalSplits(1000, ['A','B','C','D']);
  expect(s[0].amount).toBe(250);
  expect(s.every(x => x.amount === 250)).toBe(true);
});

test('split — prime amount prime persons', () => {
  const s = equalSplits(997, ['A','B','C']);
  expect(s.reduce((a,x)=>a+x.amount,0)).toBe(997);
});

/* ══════════════════════════════════════════════════════
   DATE FILTERING (10 tests)
══════════════════════════════════════════════════════ */
const sampleBills = [
  { id: '1', date: '2025-06-20', amount: 1800, paid: true,  pay_type: 'UPI' },
  { id: '2', date: '2025-06-05', amount: 850,  paid: true,  pay_type: 'CC'  },
  { id: '3', date: '2025-05-10', amount: 3200, paid: false, pay_type: 'UPI' },
  { id: '4', date: '2025-05-01', amount: 2100, paid: true,  pay_type: 'CC'  },
  { id: '5', date: '2025-04-15', amount: 600,  paid: false, pay_type: 'CC'  },
  { id: '6', date: '2025-01-01', amount: 2200, paid: true,  pay_type: 'CC'  },
];

test('filter — June 2025 returns 2 bills', () => {
  expect(filtByRange(sampleBills, '2025-06-01', '2025-06-30')).toHaveLength(2);
});

test('filter — May 2025 returns 2 bills', () => {
  expect(filtByRange(sampleBills, '2025-05-01', '2025-05-31')).toHaveLength(2);
});

test('filter — all 2025 returns all', () => {
  expect(filtByRange(sampleBills, '2025-01-01', '2025-12-31')).toHaveLength(6);
});

test('filter — empty range returns none', () => {
  expect(filtByRange(sampleBills, '2024-01-01', '2024-12-31')).toHaveLength(0);
});

test('filter — single day exact match', () => {
  expect(filtByRange(sampleBills, '2025-06-20', '2025-06-20')).toHaveLength(1);
});

test('filter — from=to boundary inclusive', () => {
  const r = filtByRange(sampleBills, '2025-06-05', '2025-06-05');
  expect(r[0].id).toBe('2');
});

test('filter — last 3 months from June includes Apr May Jun', () => {
  const r = filtByRange(sampleBills, '2025-04-01', '2025-06-30');
  expect(r).toHaveLength(5);
});

test('filter — Jan only returns 1 bill', () => {
  expect(filtByRange(sampleBills, '2025-01-01', '2025-01-31')).toHaveLength(1);
});

test('filter — Apr only returns 1 bill', () => {
  expect(filtByRange(sampleBills, '2025-04-01', '2025-04-30')).toHaveLength(1);
});

test('filter — Q2 (Apr-Jun) returns 5 bills', () => {
  expect(filtByRange(sampleBills, '2025-04-01', '2025-06-30')).toHaveLength(5);
});

/* ══════════════════════════════════════════════════════
   TOTALS COMPUTATION (10 tests)
══════════════════════════════════════════════════════ */
test('totals — June totalSpent', () => {
  const june = filtByRange(sampleBills, '2025-06-01', '2025-06-30');
  expect(totals(june).totalSpent).toBe(2650);
});

test('totals — June totalPaid', () => {
  const june = filtByRange(sampleBills, '2025-06-01', '2025-06-30');
  expect(totals(june).totalPaid).toBe(2650);
});

test('totals — June totalDue is zero', () => {
  const june = filtByRange(sampleBills, '2025-06-01', '2025-06-30');
  expect(totals(june).totalDue).toBe(0);
});

test('totals — May has due bills', () => {
  const may = filtByRange(sampleBills, '2025-05-01', '2025-05-31');
  expect(totals(may).totalDue).toBe(3200);
});

test('totals — empty list is all zeros', () => {
  const t = totals([]);
  expect(t.totalSpent).toBe(0); expect(t.totalPaid).toBe(0); expect(t.totalDue).toBe(0);
});

test('totals — totalSpent = totalPaid + totalDue always', () => {
  const all = filtByRange(sampleBills, '2025-01-01', '2025-12-31');
  const t = totals(all);
  expect(t.totalPaid + t.totalDue).toBe(t.totalSpent);
});

test('totals — all paid scenario', () => {
  const paid = sampleBills.filter(b => b.paid);
  const t = totals(paid);
  expect(t.totalDue).toBe(0);
});

test('totals — all due scenario', () => {
  const due = sampleBills.filter(b => !b.paid);
  const t = totals(due);
  expect(t.totalPaid).toBe(0);
});

test('totals — full year totalSpent', () => {
  const t = totals(sampleBills);
  expect(t.totalSpent).toBe(10750);
});

test('totals — single bill totalSpent', () => {
  const t = totals([sampleBills[0]]);
  expect(t.totalSpent).toBe(1800);
});

/* ══════════════════════════════════════════════════════
   ERROR MAPPING (5 tests)
══════════════════════════════════════════════════════ */
test('error — invalid credentials', () => {
  expect(friendlyError('Invalid login credentials')).toBe('Incorrect email or password. Please try again.');
});

test('error — duplicate key', () => {
  expect(friendlyError('duplicate key value violates unique constraint')).toBe('This already exists. Use a different name.');
});

test('error — network failure', () => {
  expect(friendlyError('Failed to fetch')).toBe('No internet connection. Check your network and try again.');
});

test('error — jwt expired', () => {
  expect(friendlyError('JWT expired')).toBe('Your session has expired. Please sign in again.');
});

test('error — unknown falls back to raw', () => {
  const raw = 'Some unknown error occurred';
  expect(friendlyError(raw)).toBe(raw);
});

/* ── summary ── */
console.log(`\n✓ ${passed} passed  ${failed > 0 ? `✗ ${failed} failed` : ''}`);
if (failed > 0) process.exit(1);

export {};
