-- Party reads: one account per customer or supplier, the ageing worked out in the database, and the indexes they need.
--
-- party_transactions lists one customer or supplier from the control account lines of the ledger, with a running balance, so
-- its last balance is that party's share of the debtors or creditors control account. aged_report and aged_lines age what is
-- owed in the database, so the app receives one row per party and no longer reads every open document. account_opening gives
-- the opening balance of one account without working out the whole trial balance.

-- Indexes -----------------------------------------------------------------------------------------------------------------
-- What the ageing reads: posted documents with something still due and posted payments with something not yet applied.
create index transaction_headers_open_idx on public.transaction_headers (organisation_id, transaction_type_id)
  where status = 'posted' and home_amount_due <> 0;
create index payments_open_idx on public.payments (organisation_id, transaction_type_id)
  where status = 'posted' and home_unallocated_amount > 0;
-- What a party's account reads: its lines on the control account.
create index journal_lines_customer_gl_idx on public.journal_lines (organisation_id, customer_id, gl_code_id) where customer_id is not null;
create index journal_lines_supplier_gl_idx on public.journal_lines (organisation_id, supplier_id, gl_code_id) where supplier_id is not null;

-- Ageing ------------------------------------------------------------------------------------------------------------------
-- The band an age in days falls in. By due date an amount is not yet due up to the due date and late in bands of 30 days after
-- it. By transaction date the first band is 0 to 30 days old and the bands run to 120. This is bandOf in src/lib/aged.ts.
create function private.aged_band(p_days integer, p_basis text) returns text
  language sql immutable set search_path to ''
as $$
  select case
    when p_basis = 'document' then
      case when p_days <= 30 then 'current' when p_days <= 60 then 'd30' when p_days <= 90 then 'd60' when p_days <= 120 then 'd90' else 'over' end
    else
      case when p_days <= 0 then 'current' when p_days <= 30 then 'd30' when p_days <= 60 then 'd60' when p_days <= 90 then 'd90' else 'over' end
  end;
$$;
revoke all on function private.aged_band(integer, text) from public, anon, authenticated, service_role;

-- What is owed by customers (Sales) or to suppliers (Purchases): posted invoices and credit notes with something still due, and
-- posted receipts or payments with something not yet applied, in the home currency. A credit note and money on account are
-- negative, because they reduce what is owed. A party is its customer or supplier, or its name when a document has neither.
create function private.aged_items(p_organisation_id uuid, p_direction text, p_party_key text default null)
returns table (id uuid, kind text, type_code text, doc_number text, party_key text, party_name text, doc_date date, due_date date, amount numeric)
  language sql stable security definer set search_path to ''
as $$
  select * from (
    select h.id,
           case tt.document_kind::text when 'credit_note' then 'credit_note' else 'invoice' end,
           tt.code::text,
           coalesce(h.document_number::text, h.reference::text, 'Draft'),
           coalesce(h.supplier_id::text, h.customer_id::text, nullif(h.party_name, ''), 'unknown'),
           coalesce(nullif(h.party_name, ''), 'Unknown')::text,
           h.transaction_date,
           h.due_date,
           case tt.document_kind::text when 'credit_note' then -h.home_amount_due else h.home_amount_due end
    from public.transaction_headers as h
    join public.transaction_types as tt on tt.id = h.transaction_type_id
    where h.organisation_id = p_organisation_id and h.status = 'posted' and h.home_amount_due <> 0
      and tt.type = p_direction and tt.document_kind::text in ('invoice', 'credit_note')
    union all
    select p.id,
           'on_account',
           tt.code::text,
           coalesce(p.document_number::text, 'Payment'),
           coalesce(p.supplier_id::text, p.customer_id::text, nullif(p.party_name, ''), 'unknown'),
           coalesce(nullif(p.party_name, ''), 'Unknown')::text,
           p.payment_date,
           null::date,
           -p.home_unallocated_amount
    from public.payments as p
    join public.transaction_types as tt on tt.id = p.transaction_type_id
    where p.organisation_id = p_organisation_id and p.status = 'posted' and p.home_unallocated_amount > 0
      and tt.type = p_direction and tt.document_kind::text in ('payment', 'receipt')
  ) as items (id, kind, type_code, doc_number, party_key, party_name, doc_date, due_date, amount)
  where p_party_key is null or items.party_key = p_party_key;
$$;
revoke all on function private.aged_items(uuid, text, text) from public, anon, authenticated, service_role;

-- One row per party: what it owes in each band on the ageing date, what it has on account, and the total. Largest balance first.
-- Balances are as they stand now. The ageing date only moves an amount between the bands.
create function public.aged_report(p_organisation_id uuid, p_direction text, p_as_of date, p_basis text default 'due')
returns table (party_key text, party_name text, band_current numeric, band_d30 numeric, band_d60 numeric, band_d90 numeric, band_over numeric, on_account numeric, total numeric)
  language plpgsql stable security definer set search_path to ''
as $$
begin
  if not (select private.is_org_member(p_organisation_id)) then
    return;
  end if;
  if p_direction is null or p_direction not in ('Sales', 'Purchases') then
    raise exception 'Choose Sales or Purchases';
  end if;
  if p_basis is null or p_basis not in ('due', 'document') then
    raise exception 'Choose to age from the due date or the transaction date';
  end if;
  if p_as_of is null then
    raise exception 'Choose an ageing date';
  end if;
  return query
  with banded as (
    select i.party_key, i.party_name, i.doc_date, i.amount,
           case when i.kind = 'on_account' then 'on_account'
                else private.aged_band(p_as_of - coalesce(case when p_basis = 'document' then i.doc_date else i.due_date end, p_as_of), p_basis) end as band
    from private.aged_items(p_organisation_id, p_direction, null) as i
    where i.amount <> 0
  )
  select b.party_key,
         (array_agg(b.party_name order by b.doc_date desc))[1],
         coalesce(sum(b.amount) filter (where b.band = 'current'), 0),
         coalesce(sum(b.amount) filter (where b.band = 'd30'), 0),
         coalesce(sum(b.amount) filter (where b.band = 'd60'), 0),
         coalesce(sum(b.amount) filter (where b.band = 'd90'), 0),
         coalesce(sum(b.amount) filter (where b.band = 'over'), 0),
         coalesce(sum(b.amount) filter (where b.band = 'on_account'), 0),
         sum(b.amount)
  from banded as b
  group by b.party_key
  order by sum(b.amount) desc, 2;
end;
$$;
revoke all on function public.aged_report(uuid, text, date, text) from public, anon;
grant execute on function public.aged_report(uuid, text, date, text) to authenticated;

-- What makes up one party's balance, oldest first: each open document with its age and band, and each payment not yet applied.
create function public.aged_lines(p_organisation_id uuid, p_direction text, p_party_key text, p_as_of date, p_basis text default 'due')
returns table (id uuid, kind text, type_code text, doc_number text, party_name text, doc_date date, due_date date, amount numeric, days integer, band text)
  language plpgsql stable security definer set search_path to ''
as $$
begin
  if not (select private.is_org_member(p_organisation_id)) then
    return;
  end if;
  if p_direction is null or p_direction not in ('Sales', 'Purchases') then
    raise exception 'Choose Sales or Purchases';
  end if;
  if p_basis is null or p_basis not in ('due', 'document') then
    raise exception 'Choose to age from the due date or the transaction date';
  end if;
  if p_as_of is null or p_party_key is null then
    raise exception 'Choose an ageing date and a party';
  end if;
  return query
  select i.id, i.kind, i.type_code, i.doc_number, i.party_name, i.doc_date, i.due_date, i.amount,
         case when i.kind = 'on_account' then 0
              else p_as_of - coalesce(case when p_basis = 'document' then i.doc_date else i.due_date end, p_as_of) end,
         case when i.kind = 'on_account' then 'on_account'
              else private.aged_band(p_as_of - coalesce(case when p_basis = 'document' then i.doc_date else i.due_date end, p_as_of), p_basis) end
  from private.aged_items(p_organisation_id, p_direction, p_party_key) as i
  where i.amount <> 0
  order by coalesce(i.due_date, i.doc_date), i.doc_number;
end;
$$;
revoke all on function public.aged_lines(uuid, text, text, date, text) from public, anon;
grant execute on function public.aged_lines(uuid, text, text, date, text) to authenticated;

-- A party's account ------------------------------------------------------------------------------------------------------
-- One customer or supplier: its lines on the debtors or creditors control account in a range, as a running balance of what is
-- owed (debits less credits for a customer, credits less debits for a supplier). The first row is the opening balance, which is
-- everything before the range. The last balance of the last page is the party's closing balance, and the sum of every party's
-- closing balance is the control account, which is what the reconciliation checks. Owners and admins, like the rest of the ledger.
-- The balance runs over the whole range, so a page of it still starts from the right figure. p_limit counts lines, not the
-- opening row, and is capped at 2000.
create function public.party_transactions(
  p_organisation_id uuid, p_party_kind text, p_party_id uuid, p_from date, p_to date, p_limit integer default 500, p_offset integer default 0
) returns table (
  row_kind text, entry_id uuid, entry_number bigint, entry_date date, source_type text, source_ref text, description text,
  type_code text, source_header_id uuid, source_payment_id uuid, debit numeric, credit numeric, balance numeric, total_lines bigint
)
  language plpgsql stable security definer set search_path to ''
as $$
declare
  v_control uuid;
  v_sign integer;
  v_opening numeric;
  v_limit integer := least(greatest(coalesce(p_limit, 500), 1), 2000);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
begin
  if not (select private.has_org_role(p_organisation_id, array['owner', 'admin'])) then
    return;
  end if;
  if p_party_kind is null or p_party_kind not in ('customer', 'supplier') then
    raise exception 'Choose a customer or a supplier';
  end if;
  if p_party_id is null then
    raise exception 'Choose a customer or a supplier';
  end if;
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'Choose a range that starts on or before it ends';
  end if;
  select id into v_control from public.gl_codes
  where organisation_id = p_organisation_id and system_role = case when p_party_kind = 'customer' then 'debtors_control' else 'creditors_control' end;
  if v_control is null then
    return;
  end if;
  v_sign := case when p_party_kind = 'customer' then 1 else -1 end;

  select coalesce(sum(v_sign * (l.debit - l.credit)), 0) into v_opening
  from public.journal_lines as l
  join public.journal_entries as e on e.organisation_id = l.organisation_id and e.id = l.entry_id
  where l.organisation_id = p_organisation_id and l.gl_code_id = v_control and e.status = 'posted' and e.entry_date < p_from
    and ((p_party_kind = 'customer' and l.customer_id = p_party_id) or (p_party_kind = 'supplier' and l.supplier_id = p_party_id));

  return query
  with lines as (
    select e.id as eid, e.entry_number as enumber, e.entry_date as edate, e.source_type as etype, e.source_ref as eref,
           coalesce(l.description, e.description) as edesc, e.source_header_id as eheader, e.source_payment_id as epayment,
           l.debit as ldebit, l.credit as lcredit, l.line_number as lnumber,
           v_opening + sum(v_sign * (l.debit - l.credit)) over (order by e.entry_date, e.entry_number, l.line_number) as running
    from public.journal_lines as l
    join public.journal_entries as e on e.organisation_id = l.organisation_id and e.id = l.entry_id
    where l.organisation_id = p_organisation_id and l.gl_code_id = v_control and e.status = 'posted'
      and e.entry_date >= p_from and e.entry_date <= p_to
      and ((p_party_kind = 'customer' and l.customer_id = p_party_id) or (p_party_kind = 'supplier' and l.supplier_id = p_party_id))
  ), numbered as (
    select ln.*, count(*) over () as n from lines as ln
  ), page as (
    select * from numbered order by edate, enumber, lnumber limit v_limit offset v_offset
  )
  select 'opening'::text, null::uuid, null::bigint, null::date, null::text, null::text, 'Opening balance'::text,
         null::text, null::uuid, null::uuid, null::numeric, null::numeric, v_opening, (select count(*) from lines)
  where v_offset = 0
  union all
  select * from (
    select 'line'::text, pg.eid, pg.enumber, pg.edate, pg.etype, pg.eref, pg.edesc,
           coalesce(ht.code, pt.code)::text, pg.eheader, pg.epayment, pg.ldebit, pg.lcredit, pg.running, pg.n
    from page as pg
    left join public.transaction_headers as h on h.id = pg.eheader
    left join public.transaction_types as ht on ht.id = h.transaction_type_id
    left join public.payments as p on p.id = pg.epayment
    left join public.transaction_types as pt on pt.id = p.transaction_type_id
    order by pg.edate, pg.enumber, pg.lnumber
  ) as ordered;
end;
$$;
revoke all on function public.party_transactions(uuid, text, uuid, date, date, integer, integer) from public, anon;
grant execute on function public.party_transactions(uuid, text, uuid, date, date, integer, integer) to authenticated;

-- The opening balance of one account for a range and filters, which is the opening column of its trial balance row. The account
-- enquiry starts its running balance from it, so it no longer needs the whole trial balance to read one figure.
create function public.account_opening(
  p_organisation_id uuid, p_gl_code_id uuid, p_from date, p_department_id uuid default null, p_cost_centre_id uuid default null
) returns numeric
  language plpgsql stable security definer set search_path to ''
as $$
declare
  v_opening numeric;
begin
  if not (select private.has_org_role(p_organisation_id, array['owner', 'admin'])) then
    return 0;
  end if;
  select coalesce(sum(l.debit - l.credit), 0) into v_opening
  from public.journal_lines as l
  join public.journal_entries as e on e.organisation_id = l.organisation_id and e.id = l.entry_id
  where l.organisation_id = p_organisation_id and l.gl_code_id = p_gl_code_id and e.status = 'posted' and e.entry_date < p_from
    and (p_department_id is null or l.department_id = p_department_id)
    and (p_cost_centre_id is null or l.cost_centre_id = p_cost_centre_id);
  return v_opening;
end;
$$;
revoke all on function public.account_opening(uuid, uuid, date, uuid, uuid) from public, anon;
grant execute on function public.account_opening(uuid, uuid, date, uuid, uuid) to authenticated;
