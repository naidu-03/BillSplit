-- ═══════════════════════════════════════════════════════════════════════
--  BillSplit — Complete Database Schema
--  Run in: Supabase Dashboard → SQL Editor → New query → Run
--  Run each section in order.
-- ═══════════════════════════════════════════════════════════════════════

-- ── STEP 1: Core tables ─────────────────────────────────────────────────

create table if not exists categories (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid references auth.users(id) on delete cascade not null,
  name       text not null,
  created_at timestamptz not null default now(),
  unique(user_id, name)
);

create table if not exists persons (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid references auth.users(id) on delete cascade not null,
  name       text not null,
  created_at timestamptz not null default now(),
  unique(user_id, name)
);

create table if not exists bills (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid references auth.users(id) on delete cascade not null,
  "desc"       text not null,
  amount       numeric(12,2) not null check (amount > 0),
  category     text not null,
  date         date not null,
  pay_type     text not null check (pay_type in ('Credit Card','UPI')),
  upi_app      text,
  paid         boolean not null default false,
  photo_url    text,
  is_recurring boolean not null default false,
  recurrence   text check (recurrence in ('monthly','weekly')),
  next_due     date,
  created_at   timestamptz not null default now()
);

create table if not exists bill_splits (
  id          uuid primary key default uuid_generate_v4(),
  bill_id     uuid references bills(id) on delete cascade not null,
  person_name text not null,
  amount      numeric(12,2) not null,
  paid        boolean not null default false
);

-- ── STEP 2: RLS ─────────────────────────────────────────────────────────

alter table categories  enable row level security;
alter table persons     enable row level security;
alter table bills       enable row level security;
alter table bill_splits enable row level security;

create policy "categories_owner" on categories  for all using (auth.uid() = user_id);
create policy "persons_owner"    on persons      for all using (auth.uid() = user_id);
create policy "bills_owner"      on bills        for all using (auth.uid() = user_id);
create policy "splits_via_bill"  on bill_splits  for all using (
  exists (select 1 from bills where bills.id = bill_splits.bill_id and bills.user_id = auth.uid())
);

grant select, insert, update, delete on categories, persons, bills, bill_splits to authenticated;

-- ── STEP 3: Indexes ─────────────────────────────────────────────────────

create index if not exists bills_user_date    on bills (user_id, date desc);
create index if not exists splits_bill_id     on bill_splits (bill_id);

-- ── STEP 4: Budgets ─────────────────────────────────────────────────────

create table if not exists budgets (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid references auth.users(id) on delete cascade not null,
  category   text not null,
  amount     numeric(12,2) not null check (amount > 0),
  period     text not null default 'monthly' check (period in ('monthly','weekly')),
  created_at timestamptz not null default now(),
  unique(user_id, category, period)
);

alter table budgets enable row level security;
create policy "budgets_owner" on budgets for all using (auth.uid() = user_id);

-- ── STEP 5: Edit history (audit log) ─────────────────────────────────────

create table if not exists bill_edits (
  id        uuid primary key default uuid_generate_v4(),
  bill_id   uuid references bills(id) on delete cascade not null,
  user_id   uuid references auth.users(id) on delete cascade not null,
  edited_at timestamptz not null default now(),
  field     text not null,
  old_value text,
  new_value text
);

alter table bill_edits enable row level security;
create policy "edits_via_bill" on bill_edits for all using (
  exists (select 1 from bills where bills.id = bill_edits.bill_id and bills.user_id = auth.uid())
);

create index if not exists edits_bill_id on bill_edits (bill_id);

-- Auto-log changes to bills via trigger
create or replace function log_bill_edit()
returns trigger as $$
declare col text;
begin
  foreach col in array array['desc','amount','category','date','pay_type','upi_app','paid']
  loop
    if to_jsonb(old)->col is distinct from to_jsonb(new)->col then
      insert into bill_edits (bill_id, user_id, field, old_value, new_value)
      values (new.id, new.user_id, col, (to_jsonb(old)->>col), (to_jsonb(new)->>col));
    end if;
  end loop;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_bill_updated
  after update on bills
  for each row execute function log_bill_edit();

-- ── STEP 6: Recurring bills helper ───────────────────────────────────────

create or replace function create_next_occurrence(bill_id uuid)
returns void as $$
declare
  src      bills%rowtype;
  new_date date;
  new_id   uuid;
begin
  select * into src from bills where id = bill_id;
  if not found or not src.is_recurring then return; end if;
  if src.recurrence = 'monthly' then new_date := src.next_due + interval '1 month';
  elsif src.recurrence = 'weekly' then new_date := src.next_due + interval '1 week';
  else return; end if;
  insert into bills (user_id, "desc", amount, category, date, pay_type, upi_app, paid, is_recurring, recurrence, next_due)
  values (src.user_id, src."desc", src.amount, src.category, new_date, src.pay_type, src.upi_app, false, true, src.recurrence, new_date)
  returning id into new_id;
  insert into bill_splits (bill_id, person_name, amount)
  select new_id, person_name, amount from bill_splits where bill_id = src.id;
  update bills set next_due = new_date where id = bill_id;
end;
$$ language plpgsql security definer;

-- ── STEP 7: Storage bucket (do manually in Supabase Dashboard) ───────────
-- Go to Storage → New bucket → Name: "bill-photos" → Public: OFF → Size limit: 5MB
-- Then paste these policies:

create policy "users upload own photos" on storage.objects for insert
  with check (bucket_id = 'bill-photos' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "users read own photos" on storage.objects for select
  using (bucket_id = 'bill-photos' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "users delete own photos" on storage.objects for delete
  using (bucket_id = 'bill-photos' and auth.uid()::text = (storage.foldername(name))[1]);
