-- Party reads: a customer or supplier account from the control account lines, the ageing worked out in the database, and the
-- opening balance of one account. Raises on failure and rolls back. Every part is checked against the ledger and the reconciliation.
begin;

create temp table lp_users (who text primary key, id uuid not null);
insert into lp_users (who, id) values
  ('owner', '11a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1'),
  ('admin', '22b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2'),
  ('member', '33c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3');
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select id, who || '-party@fintran.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('display_name', who) from lp_users;

create function pg_temp.act_as(p_who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from lp_users where who = p_who), 'role', 'authenticated')::text, true);
end $$;
create function pg_temp.eq(p_label text, p_actual anyelement, p_expected anyelement) returns void language plpgsql as $$
begin
  if p_actual is distinct from p_expected then
    raise exception 'party reads: % was %, expected %', p_label, p_actual, p_expected;
  end if;
end $$;
create function pg_temp.expect_error(p_sql text, p_fragment text, p_label text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'party reads: % was accepted', p_label;
exception
  when others then
    if sqlerrm like 'party reads: %' then raise; end if;
    if position(lower(p_fragment) in lower(sqlerrm)) = 0 then
      raise exception 'party reads: % failed with "%", expected "%"', p_label, sqlerrm, p_fragment;
    end if;
end $$;
grant all on table lp_users to authenticated;
grant execute on function pg_temp.act_as(text), pg_temp.eq(text, anyelement, anyelement), pg_temp.expect_error(text, text, text) to authenticated;

-- Posting a payment, the way post_payment does it.
create function pg_temp.post(p_payment uuid) returns void language plpgsql security definer as $$
begin
  perform set_config('fintran.status_change', 'on', true);
  update public.payments set status = 'posted', posted_at = now(), posted_by = auth.uid(),
    reference = coalesce(reference, (select coalesce(max(other.reference), 0) + 1 from public.payments as other where other.transaction_type_id = payments.transaction_type_id))
  where id = p_payment;
  perform set_config('fintran.status_change', 'off', true);
  update public.allocations set pending = false where source_payment_id = p_payment and pending;
end $$;

select pg_temp.act_as('owner');
set local role authenticated;
select set_config('test.org', (public.create_tenant('Party Books', 'Party Office'))->>'organisation_id', true);
select set_config('test.tenant', (select tenant_id::text from public.organisations where id = current_setting('test.org')::uuid), true);
select public.grant_organisation_access(current_setting('test.org')::uuid, 'admin-party@fintran.test', 'admin');
select public.grant_organisation_access(current_setting('test.org')::uuid, 'member-party@fintran.test', 'member');

insert into public.currencies (tenant_id, organisation_id, code, name, rate)
values (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'GBP', 'Pound sterling', 0.85) on conflict (organisation_id, code) do nothing;
insert into public.gl_codes (tenant_id, organisation_id, code, description, account_type)
values
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, '4000', 'Sales', 'Income'),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, '4100', 'Other sales', 'Income'),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, '6000', 'Purchases', 'Expense'),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, '6100', 'Stationery', 'Expense');
insert into public.vat_rates (tenant_id, organisation_id, code, description, rate, vat_type, vat_category)
values
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'S23', 'Sales 23', 23, 'Sales', 'S'),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'S135', 'Sales 13.5', 13.5, 'Sales', 'S'),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'Z0', 'Zero sales', 0, 'Sales', 'Z'),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'P23', 'Purchases 23', 23, 'Expense', 'S'),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'PZ', 'Zero purchases', 0, 'Expense', 'Z');
insert into public.departments (tenant_id, organisation_id, code, description) values (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'OPS', 'Operations');
insert into public.cost_centres (tenant_id, organisation_id, code, description) values (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'HQ', 'Head office');
update public.organisation_defaults set address_line1 = 'Dock 1', city = 'Dublin', vat_number = 'IE1234567T', peppol_scheme = '9935', peppol_id = 'IE1234567T'
where organisation_id = current_setting('test.org')::uuid;
insert into public.customers (tenant_id, organisation_id, code, name, currency_id, address_line1, city, vat_number, peppol_scheme, peppol_id, default_buyer_reference, payment_terms_days)
select current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, v.code, v.name, c.id, '1 Quay', 'Dublin', 'IE7654321A', '9935', v.peppol, 'PO-1', 0
from (values ('ACME', 'Acme', 'EUR', 'IE7654321A'), ('GBPCO', 'Sterling customer', 'GBP', 'IE7654323C')) as v(code, name, cur, peppol)
join public.currencies c on c.organisation_id = current_setting('test.org')::uuid and c.code = v.cur;
insert into public.suppliers (tenant_id, organisation_id, code, name, currency_id, address_line1, city)
select current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, v.code, v.name, c.id, 'Quay 4', 'Dublin'
from (values ('VOD', 'Vodafone', 'EUR'), ('GBPV', 'Sterling supplier', 'GBP')) as v(code, name, cur)
join public.currencies c on c.organisation_id = current_setting('test.org')::uuid and c.code = v.cur;
insert into public.bank_accounts (tenant_id, organisation_id, code, name, iban, currency_id)
select current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, v.code, v.code, v.iban, c.id
from (values ('EUR1', 'IE29AIBK93115212345678', 'EUR'), ('GBP1', 'GB82WEST12345698765432', 'GBP')) as v(code, iban, cur)
join public.currencies c on c.organisation_id = current_setting('test.org')::uuid and c.code = v.cur;
insert into public.transaction_types (tenant_id, organisation_id, code, description, last_reference, type, document_kind, numbering, reference_prefix, reference_padding)
values
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'SI', 'Sales invoice', 0, 'Sales', 'invoice', 'on_post', 'INV-', 5),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'SC', 'Sales credit', 0, 'Sales', 'credit_note', 'on_post', 'CR-', 5),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'SO', 'Sales order', 0, 'Sales', 'order', 'on_post', 'SO-', 4),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'PI', 'Purchase invoice', 0, 'Purchases', 'invoice', 'on_insert', null, 0),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'PC', 'Purchase credit', 0, 'Purchases', 'credit_note', 'on_insert', null, 0),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'REC', 'Customer receipt', 0, 'Sales', 'receipt', 'on_insert', 'R-', 4),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'CREF', 'Customer refund', 0, 'Sales', 'payment', 'on_insert', 'CF-', 4),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'PAY', 'Supplier payment', 0, 'Purchases', 'payment', 'on_insert', 'P-', 4),
  (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, 'SREF', 'Supplier refund', 0, 'Purchases', 'receipt', 'on_insert', 'SR-', 4);

create function pg_temp.id_of(p_table text, p_code text) returns uuid language plpgsql as $$
declare v_id uuid;
begin
  execute format('select id from public.%I where organisation_id = $1 and code = $2', p_table) into v_id using current_setting('test.org')::uuid, p_code;
  return v_id;
end $$;
create function pg_temp.role_id(p_role text) returns uuid language sql as
  $$ select id from public.gl_codes where organisation_id = current_setting('test.org')::uuid and system_role = p_role $$;

-- A line: description, quantity, price, VAT code, GL code, department, cost centre.
create function pg_temp.line(p_price numeric, p_vat text, p_gl text default null, p_dep text default null, p_cc text default null, p_qty numeric default 1) returns jsonb language sql as $$
  select jsonb_build_object('description', 'Goods', 'quantity', p_qty, 'price', p_price,
    'vatRateId', pg_temp.id_of('vat_rates', p_vat), 'glCodeId', case when p_gl is not null then pg_temp.id_of('gl_codes', p_gl) end,
    'departmentId', case when p_dep is not null then pg_temp.id_of('departments', p_dep) end,
    'costCentreId', case when p_cc is not null then pg_temp.id_of('cost_centres', p_cc) end)
$$;
-- A document of the given lines for a party. Sales types are for customers, Purchases types for suppliers.
create function pg_temp.doc(p_type text, p_party text, p_lines jsonb, p_date date default '2026-11-12', p_post boolean default true, p_preceding uuid default null, p_rounding numeric default 0) returns uuid language plpgsql as $$
declare
  v_sales boolean := p_type in ('SI', 'SC', 'SO');
  v_currency text := case when p_party in ('GBPCO', 'GBPV') then 'GBP' else 'EUR' end;
  v_id uuid;
begin
  v_id := public.save_document(jsonb_build_object(
    'transactionTypeId', pg_temp.id_of('transaction_types', p_type),
    'supplierId', case when not v_sales then pg_temp.id_of('suppliers', p_party) end,
    'customerId', case when v_sales then pg_temp.id_of('customers', p_party) end,
    'supplierReference', case when not v_sales then 'S-' || left(gen_random_uuid()::text, 8) end,
    'transactionDate', p_date, 'dueDate', p_date,
    'currencyId', pg_temp.id_of('currencies', v_currency), 'exchangeRate', case when v_currency = 'GBP' then 0.85 else 1 end,
    'precedingHeaderId', p_preceding, 'precedingReference', case when p_preceding is not null then 'INV' end, 'precedingDate', case when p_preceding is not null then p_date end,
    'roundingAmount', p_rounding,
    'lines', p_lines));
  if p_post then
    perform public.post_document(v_id, null);
  end if;
  return v_id;
end $$;
create function pg_temp.payment(p_type text, p_party text, p_amount numeric, p_rate numeric default null, p_date date default '2026-11-12', p_post boolean default true) returns uuid language plpgsql as $$
declare
  v_sales boolean := p_type in ('REC', 'CREF');
  v_gbp boolean := p_party in ('GBPCO', 'GBPV');
  v_id uuid;
begin
  insert into public.payments (tenant_id, organisation_id, transaction_type_id, payment_date, customer_id, supplier_id, bank_account_id, currency_id, exchange_rate, amount, party_name)
  values (current_setting('test.tenant')::uuid, current_setting('test.org')::uuid, pg_temp.id_of('transaction_types', p_type), p_date,
    case when v_sales then pg_temp.id_of('customers', p_party) end, case when not v_sales then pg_temp.id_of('suppliers', p_party) end,
    pg_temp.id_of('bank_accounts', case when v_gbp then 'GBP1' else 'EUR1' end), pg_temp.id_of('currencies', case when v_gbp then 'GBP' else 'EUR' end),
    p_rate, p_amount, 'x')
  returning id into v_id;
  if p_post then perform pg_temp.post(v_id); end if;
  return v_id;
end $$;
create function pg_temp.src(p_payment uuid) returns jsonb language sql as $$ select jsonb_build_object('paymentId', p_payment) $$;

-- The lines of a source's entry, as text: code debit/credit, sorted.
create function pg_temp.lines_of(p_entry uuid) returns text language sql as $$
  select string_agg(g.code || ' ' || l.debit || '/' || l.credit, '; ' order by g.code, l.debit, l.credit)
  from public.journal_lines l join public.gl_codes g on g.id = l.gl_code_id where l.entry_id = p_entry
$$;
create function pg_temp.entry_of(p_source text, p_id uuid, p_reversal boolean default false) returns uuid language sql as $$
  select id from public.journal_entries
  where organisation_id = current_setting('test.org')::uuid
    and case when p_reversal then source_type = 'reversal' else source_type = p_source end
    and case p_source when 'document' then source_header_id when 'payment' then source_payment_id else source_allocation_id end = p_id
$$;
create function pg_temp.balance_of(p_code text, p_party text default null) returns numeric language sql as $$
  select coalesce(sum(l.debit - l.credit), 0) from public.journal_lines l join public.gl_codes g on g.id = l.gl_code_id
  where l.organisation_id = current_setting('test.org')::uuid and g.code = p_code
    and (p_party is null or l.customer_id = pg_temp.id_of('customers', p_party) or l.supplier_id = pg_temp.id_of('suppliers', p_party))
$$;
create function pg_temp.reconciled() returns text language sql as $$
  select coalesce(string_agg(check_name || ' ' || difference, ', '), 'ok') from public.ledger_reconciliation(current_setting('test.org')::uuid) where difference <> 0
$$;
grant execute on all functions in schema pg_temp to authenticated;

create function pg_temp.party(p_kind text, p_code text, p_from date, p_to date, p_limit integer default 500, p_offset integer default 0)
returns table (row_kind text, entry_id uuid, entry_number bigint, entry_date date, source_type text, source_ref text, description text,
  type_code text, source_header_id uuid, source_payment_id uuid, debit numeric, credit numeric, balance numeric, total_lines bigint) language sql as $$
  select * from public.party_transactions(current_setting('test.org')::uuid, p_kind,
    pg_temp.id_of(case p_kind when 'customer' then 'customers' else 'suppliers' end, p_code), p_from, p_to, p_limit, p_offset)
$$;
grant execute on function pg_temp.party(text, text, date, date, integer, integer) to authenticated;

-- Documents for ACME: two invoices, a credit note and a receipt. VOD: an invoice and a payment.
select set_config('test.si1', pg_temp.doc('SI', 'ACME', jsonb_build_array(pg_temp.line(1000, 'S23', '4000')), '2026-11-12')::text, true);
select set_config('test.si2', pg_temp.doc('SI', 'ACME', jsonb_build_array(pg_temp.line(100, 'S23', '4000')), '2026-11-20')::text, true);
select set_config('test.rec', pg_temp.payment('REC', 'ACME', 500, null, '2026-11-25')::text, true);
select set_config('test.sc1', pg_temp.doc('SC', 'ACME', jsonb_build_array(pg_temp.line(100, 'Z0', '4000')), '2026-11-26', true, current_setting('test.si1')::uuid)::text, true);
select set_config('test.pi1', pg_temp.doc('PI', 'VOD', jsonb_build_array(pg_temp.line(250, 'P23', '6000')), '2026-11-12')::text, true);
select set_config('test.pay', pg_temp.payment('PAY', 'VOD', 100, null, '2026-11-18')::text, true);
-- The sterling customer: the worked example with an exchange loss of 1.37.
select set_config('test.fx', pg_temp.doc('SI', 'GBPCO', jsonb_build_array(pg_temp.line(100, 'Z0', '4000')), '2026-11-14')::text, true);
select set_config('test.fxrec', pg_temp.payment('REC', 'GBPCO', 100, 0.86, '2026-11-15', false)::text, true);
select public.replace_pending_allocations(current_setting('test.fxrec')::uuid, jsonb_build_array(jsonb_build_object('targetHeaderId', current_setting('test.fx')::uuid, 'amount', 100)));
select pg_temp.post(current_setting('test.fxrec')::uuid);

-- 1. A customer's account: opening row first, lines in date order, a running balance of what is owed.
select pg_temp.eq('the first row is the opening balance', (select row_kind || ' ' || balance from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31') order by row_kind desc limit 1), 'opening 0');
select pg_temp.eq('then one row per line', (select count(*) from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31') where row_kind = 'line')::int, 4);
select pg_temp.eq('in date order with the running balance',
  (select string_agg(entry_date || ' ' || coalesce(type_code, '-') || ' ' || coalesce(debit, 0) || '/' || coalesce(credit, 0) || ' ' || balance, '; ' order by entry_date, entry_number)
   from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31') where row_kind = 'line'),
  '2026-11-12 SI 1230.00/0.00 1230.00; 2026-11-20 SI 123.00/0.00 1353.00; 2026-11-25 REC 0.00/500.00 853.00; 2026-11-26 SC 0.00/100.00 753.00');
select pg_temp.eq('the closing balance is the customer share of the control account', (select balance from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31') where row_kind = 'line' order by entry_date desc, entry_number desc limit 1), pg_temp.balance_of('1100', 'ACME'));
select pg_temp.eq('a line knows its source', (select (source_header_id is not null)::text || ' ' || (source_payment_id is null)::text from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31') where type_code = 'SI' limit 1), 'true true');
select pg_temp.eq('another customer is not in it', (select count(*) from pg_temp.party('customer', 'GBPCO', '2026-11-01', '2026-12-31') where row_kind = 'line')::int, 3);

-- 2. Everything before the range is the opening balance.
select pg_temp.eq('the opening balance before a later range', (select balance from pg_temp.party('customer', 'ACME', '2026-11-21', '2026-12-31') where row_kind = 'opening'), 1353.00);
select pg_temp.eq('and the lines start from it', (select string_agg(balance::text, ' ' order by entry_date) from pg_temp.party('customer', 'ACME', '2026-11-21', '2026-12-31') where row_kind = 'line'), '853.00 753.00');
select pg_temp.eq('an empty range has only the opening row', (select count(*) from pg_temp.party('customer', 'ACME', '2027-01-01', '2027-01-31'))::int, 1);

-- 3. A page of a long account starts from the right balance and says how long it is.
select pg_temp.eq('the first page has the opening row and its lines', (select count(*) from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31', 2, 0))::int, 3);
select pg_temp.eq('the second page has no opening row', (select count(*) filter (where row_kind = 'opening') from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31', 2, 2))::int, 0);
select pg_temp.eq('and carries the balance on', (select string_agg(balance::text, ' ' order by entry_date) from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31', 2, 2)), '853.00 753.00');
select pg_temp.eq('every row says how many lines there are', (select min(total_lines) || ' ' || max(total_lines) from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31', 2, 2)), '4 4');

-- 4. A supplier's account is what is owed to it: credits less debits.
select pg_temp.eq('a supplier balance', (select string_agg(coalesce(type_code, '-') || ' ' || balance, '; ' order by entry_date) from pg_temp.party('supplier', 'VOD', '2026-11-01', '2026-12-31') where row_kind = 'line'), 'PI 307.50; PAY 207.50');
select pg_temp.eq('is the creditors control account', (select balance from pg_temp.party('supplier', 'VOD', '2026-11-01', '2026-12-31') where row_kind = 'line' order by entry_date desc limit 1), -pg_temp.balance_of('2100', 'VOD'));

-- 5. An exchange difference is on the account, so the sterling customer closes at nothing.
select pg_temp.eq('the sterling account', (select string_agg(coalesce(type_code, 'fx') || ' ' || balance, '; ' order by entry_date, entry_number) from pg_temp.party('customer', 'GBPCO', '2026-11-01', '2026-12-31') where row_kind = 'line'), 'SI 117.65; REC 1.37; fx 0.00');

-- 6. Every customer closes to the debtors control account, and the books agree.
select pg_temp.eq('the customers add up to debtors',
  (select sum(closing) from (select (select balance from public.party_transactions(current_setting('test.org')::uuid, 'customer', c.id, '2026-11-01', '2026-12-31') where row_kind = 'opening')
     + coalesce((select sum(debit - credit) from public.party_transactions(current_setting('test.org')::uuid, 'customer', c.id, '2026-11-01', '2026-12-31') where row_kind = 'line'), 0) as closing
     from public.customers c where c.organisation_id = current_setting('test.org')::uuid) as x), pg_temp.balance_of('1100'));

-- 7. Access and bad requests.
select pg_temp.act_as('member');
select pg_temp.eq('a member is shown no account', (select count(*) from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31'))::int, 0);
select pg_temp.act_as('admin');
select pg_temp.eq('an admin is', (select count(*) from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31'))::int, 5);
select pg_temp.expect_error(format($sql$select * from public.party_transactions(%L, 'customer', %L, '2026-12-31', '2026-11-01')$sql$, current_setting('test.org'), pg_temp.id_of('customers', 'ACME')), 'starts on or before', 'a range that ends before it starts');
select pg_temp.expect_error(format($sql$select * from public.party_transactions(%L, 'staff', %L, '2026-11-01', '2026-12-31')$sql$, current_setting('test.org'), pg_temp.id_of('customers', 'ACME')), 'customer or a supplier', 'a party kind that is not one');
select pg_temp.act_as('owner');

-- 8. The opening balance of one account is the opening column of its trial balance row, with the same filters.
select pg_temp.eq('debtors opening', public.account_opening(current_setting('test.org')::uuid, pg_temp.role_id('debtors_control'), '2026-11-21'),
  (select opening from public.trial_balance(current_setting('test.org')::uuid, '2026-11-21', '2026-12-31') where code = '1100'));
select pg_temp.eq('an account with a department filter', public.account_opening(current_setting('test.org')::uuid, pg_temp.id_of('gl_codes', '4000'), '2026-12-01', pg_temp.id_of('departments', 'OPS')),
  coalesce((select opening from public.trial_balance(current_setting('test.org')::uuid, '2026-12-01', '2026-12-31', pg_temp.id_of('departments', 'OPS')) where code = '4000'), 0));
select pg_temp.act_as('member');
select pg_temp.eq('a member gets nothing', public.account_opening(current_setting('test.org')::uuid, pg_temp.role_id('debtors_control'), '2026-11-21'), 0::numeric);
select pg_temp.act_as('owner');

-- 9. The ageing on 15 December. By due date SI1 is 33 days late and SI2 25. The credit note was applied to SI1 when it posted, so SI1
-- owes 1130 and the credit note has nothing left. The receipt is not yet applied.
create function pg_temp.aged(p_dir text, p_as_of date default '2026-12-15', p_basis text default 'due') returns text language sql as $$
  select coalesce(string_agg(r.party_name || ' ' || r.band_current::numeric(18,2) || '/' || r.band_d30::numeric(18,2) || '/' || r.band_d60::numeric(18,2) || '/' || r.band_d90::numeric(18,2) || '/' || r.band_over::numeric(18,2)
    || ' acct ' || r.on_account::numeric(18,2) || ' = ' || r.total::numeric(18,2), '; ' order by r.party_name), 'none')
  from public.aged_report(current_setting('test.org')::uuid, p_dir, p_as_of, p_basis) r
$$;
create function pg_temp.aged_of(p_dir text, p_party uuid, p_as_of date default '2026-12-15', p_basis text default 'due') returns text language sql as $$
  select coalesce(string_agg(l.type_code || ' ' || l.kind || ' ' || l.days || ' ' || l.band || ' ' || l.amount::numeric(18,2), '; ' order by coalesce(l.due_date, l.doc_date), l.doc_number), 'none')
  from public.aged_lines(current_setting('test.org')::uuid, p_dir, p_party::text, p_as_of, p_basis) l
$$;
grant execute on function pg_temp.aged(text, date, text), pg_temp.aged_of(text, uuid, date, text) to authenticated;
select pg_temp.eq('aged debtors by due date', pg_temp.aged('Sales'), 'Acme 0.00/123.00/1130.00/0.00/0.00 acct -500.00 = 753.00');
select pg_temp.eq('a customer that has settled everything is not listed', (select count(*) from public.aged_report(current_setting('test.org')::uuid, 'Sales', '2026-12-15', 'due') where party_name = 'Sterling customer')::int, 0);
select pg_temp.eq('aged by transaction date', pg_temp.aged('Sales', '2026-12-15', 'document'), 'Acme 123.00/1130.00/0.00/0.00/0.00 acct -500.00 = 753.00');
select pg_temp.eq('an earlier ageing date moves amounts between bands', pg_temp.aged('Sales', '2026-11-20'), 'Acme 123.00/1130.00/0.00/0.00/0.00 acct -500.00 = 753.00');
select pg_temp.eq('aged creditors', pg_temp.aged('Purchases'), 'Vodafone 0.00/0.00/307.50/0.00/0.00 acct -100.00 = 207.50');
select pg_temp.eq('the lines of a party, oldest first', pg_temp.aged_of('Sales', pg_temp.id_of('customers', 'ACME')),
  'SI invoice 33 d60 1130.00; SI invoice 25 d30 123.00; REC on_account 0 on_account -500.00');
select pg_temp.eq('by transaction date the lines carry that age', pg_temp.aged_of('Sales', pg_temp.id_of('customers', 'ACME'), '2026-12-15', 'document'),
  'SI invoice 33 d30 1130.00; SI invoice 25 current 123.00; REC on_account 0 on_account -500.00');
select pg_temp.eq('the ageing total is the debtors control account', (select sum(total) from public.aged_report(current_setting('test.org')::uuid, 'Sales', '2026-12-15', 'due')), pg_temp.balance_of('1100'));
select pg_temp.eq('and the subledger of the reconciliation', (select sum(total) from public.aged_report(current_setting('test.org')::uuid, 'Sales', '2026-12-15', 'due')),
  (select subledger_amount from public.ledger_reconciliation(current_setting('test.org')::uuid) where check_name = 'Debtors'));
select pg_temp.eq('creditors too', (select sum(total) from public.aged_report(current_setting('test.org')::uuid, 'Purchases', '2026-12-15', 'due')),
  (select subledger_amount from public.ledger_reconciliation(current_setting('test.org')::uuid) where check_name = 'Creditors'));

-- 10. Applying the receipt to the first invoice leaves the total as it was and takes the money off account.
select public.allocate(pg_temp.src(current_setting('test.rec')::uuid), current_setting('test.si1')::uuid, 500, null);
select pg_temp.eq('after the allocation', pg_temp.aged('Sales'), 'Acme 0.00/123.00/630.00/0.00/0.00 acct 0.00 = 753.00');
select pg_temp.eq('the receipt is no longer a line', pg_temp.aged_of('Sales', pg_temp.id_of('customers', 'ACME')), 'SI invoice 33 d60 630.00; SI invoice 25 d30 123.00');
select pg_temp.eq('the party account does not change', (select balance from pg_temp.party('customer', 'ACME', '2026-11-01', '2026-12-31') where row_kind = 'line' order by entry_date desc, entry_number desc limit 1), 753.00);
select pg_temp.eq('and the books are clean', pg_temp.reconciled(), 'ok');

-- 11. Anyone in the organisation can read the ageing. Nobody else can. A bad request is refused.
select pg_temp.act_as('member');
select pg_temp.eq('a member sees the ageing', pg_temp.aged('Sales'), 'Acme 0.00/123.00/630.00/0.00/0.00 acct 0.00 = 753.00');
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999999', 'role', 'authenticated')::text, true);
select pg_temp.eq('a stranger sees nothing', pg_temp.aged('Sales'), 'none');
select pg_temp.eq('nor the lines', pg_temp.aged_of('Sales', pg_temp.id_of('customers', 'ACME')), 'none');
select pg_temp.act_as('owner');
select pg_temp.expect_error(format($sql$select * from public.aged_report(%L, 'Other', '2026-12-15', 'due')$sql$, current_setting('test.org')), 'Sales or Purchases', 'a direction that is not one');
select pg_temp.expect_error(format($sql$select * from public.aged_report(%L, 'Sales', '2026-12-15', 'weekly')$sql$, current_setting('test.org')), 'due date or the transaction date', 'a basis that is not one');
select pg_temp.expect_error(format($sql$select * from public.aged_lines(%L, 'Sales', null, '2026-12-15', 'due')$sql$, current_setting('test.org')), 'ageing date and a party', 'lines with no party');

rollback;
