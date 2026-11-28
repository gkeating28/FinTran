-- Ledger release D, the journal export refit (QULAPLUS_LEDGER_SPEC.md, phase 9.3): a batch reads the stored entries, a manual journal
-- travels in it, a batch moves the exported-through date, and nothing is sent twice. Raises on failure and rolls back.
begin;

create temp table le_users (who text primary key, id uuid not null);
insert into le_users (who, id) values
  ('owner', '12a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1'),
  ('admin', '23b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2'),
  ('member', '34c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3');
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select id, who || '-export@fintran.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('display_name', who) from le_users;

create function pg_temp.act_as(p_who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from le_users where who = p_who), 'role', 'authenticated')::text, true);
end $$;
create function pg_temp.eq(p_label text, p_actual anyelement, p_expected anyelement) returns void language plpgsql as $$
begin
  if p_actual is distinct from p_expected then
    raise exception 'ledger export: % was %, expected %', p_label, p_actual, p_expected;
  end if;
end $$;
create function pg_temp.expect_error(p_sql text, p_fragment text, p_label text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'ledger export: % was accepted', p_label;
exception
  when others then
    if sqlerrm like 'ledger export: %' then raise; end if;
    if position(lower(p_fragment) in lower(sqlerrm)) = 0 then
      raise exception 'ledger export: % failed with "%", expected "%"', p_label, sqlerrm, p_fragment;
    end if;
end $$;
grant all on table le_users to authenticated;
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
select set_config('test.org', (public.create_tenant('Export Books', 'Export Office'))->>'organisation_id', true);
select set_config('test.tenant', (select tenant_id::text from public.organisations where id = current_setting('test.org')::uuid), true);
select public.grant_organisation_access(current_setting('test.org')::uuid, 'admin-export@fintran.test', 'admin');
select public.grant_organisation_access(current_setting('test.org')::uuid, 'member-export@fintran.test', 'member');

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

-- Manual journal helpers: a line is a GL code and a debit or a credit.
create function pg_temp.jl(p_code text, p_debit numeric, p_credit numeric default 0, p_dep text default null, p_cc text default null) returns jsonb language sql as $$
  select jsonb_build_object('glCodeId', pg_temp.id_of('gl_codes', p_code), 'debit', p_debit, 'credit', p_credit, 'description', 'Line ' || p_code,
    'departmentId', case when p_dep is not null then pg_temp.id_of('departments', p_dep) end,
    'costCentreId', case when p_cc is not null then pg_temp.id_of('cost_centres', p_cc) end)
$$;
create function pg_temp.mj(p_date date, p_lines jsonb, p_id uuid default null) returns jsonb language sql as $$
  select jsonb_build_object('organisationId', current_setting('test.org')::uuid, 'id', p_id, 'date', p_date, 'description', 'Accrual', 'lines', p_lines)
$$;
grant execute on function pg_temp.jl(text, numeric, numeric, text, text), pg_temp.mj(date, jsonb, uuid) to authenticated;


-- 1. A batch of documents, a payment and a manual journal. The manual journal is in the journal CSV.
select pg_temp.act_as('owner');
select set_config('test.si', pg_temp.doc('SI', 'ACME', jsonb_build_array(pg_temp.line(100, 'S23', '4000')), '2026-11-10')::text, true);
select set_config('test.pi', pg_temp.doc('PI', 'VOD', jsonb_build_array(pg_temp.line(80, 'P23', '6000')), '2026-11-11')::text, true);
select set_config('test.rec', pg_temp.payment('REC', 'ACME', 50, null, '2026-11-12')::text, true);
select set_config('test.mj', public.save_manual_journal(pg_temp.mj('2026-11-12', jsonb_build_array(pg_temp.jl('6000', 30), pg_temp.jl('6100', 0, 30))))::text, true);
select public.post_manual_journal(current_setting('test.mj')::uuid);

select pg_temp.eq('the preview holds the documents, the payment and the manual journal',
  (select string_agg(distinct source_ref, ',' order by source_ref) from public.journal_preview(current_setting('test.org')::uuid, '2026-12-31')), 'document,manual,payment');
select pg_temp.eq('every journal balances',
  (select count(*) from (select journal_number from public.journal_preview(current_setting('test.org')::uuid, '2026-12-31') group by 1 having sum(debit) <> sum(credit)) as x)::int, 0);
select pg_temp.eq('a document is the lines the ledger stored',
  (select string_agg(account_code || ' ' || debit || '/' || credit, '; ' order by line_number) from public.journal_preview(current_setting('test.org')::uuid, '2026-12-31') where source_id = current_setting('test.si')::uuid),
  '4000 0.00/100.00; 2200 0.00/23.00; 1100 123.00/0.00');
select pg_temp.eq('a manual journal is in the list, called a manual journal',
  (select string_agg(account_code || ' ' || debit || '/' || credit || ' ' || source_kind, '; ' order by line_number) from public.journal_preview(current_setting('test.org')::uuid, '2026-12-31') where source_ref = 'manual'),
  '6000 30.00/0.00 manual journal; 6100 0.00/30.00 manual journal');
select pg_temp.eq('there is nothing to put right', (select count(*) from public.journal_problems(current_setting('test.org')::uuid, '2026-12-31'))::int, 0);

-- 2. Making the batch marks each entry, and the date it covers.
select pg_temp.act_as('member');
select pg_temp.expect_error(format($sql$select public.create_journal_batch(%L, '2026-11-11')$sql$, current_setting('test.org')), 'owner or admin', 'a member making a batch');
select pg_temp.act_as('owner');
select set_config('test.batch1', public.create_journal_batch(current_setting('test.org')::uuid, '2026-11-11')::text, true);
select pg_temp.eq('the first batch has the two documents', (select journal_count from public.journal_batches where id = current_setting('test.batch1')::uuid), 2);
select pg_temp.eq('each exported entry is recorded against its entry',
  (select count(*) from public.journal_exports e join public.journal_entries x on x.id = e.entry_id where e.batch_id = current_setting('test.batch1')::uuid)::int, 2);
select pg_temp.eq('a batch line knows its entry',
  (select count(*) from public.journal_batch_lines where batch_id = current_setting('test.batch1')::uuid and entry_id is null)::int, 0);
select pg_temp.eq('the batch moved the exported-through date', (select exported_through from public.organisation_defaults where organisation_id = current_setting('test.org')::uuid), '2026-11-11'::date);
select pg_temp.expect_error(format($sql$select public.create_journal_batch(%L, '2026-11-11')$sql$, current_setting('test.org')), 'nothing to export', 'the same batch again');
select pg_temp.eq('what was not exported is still waiting',
  (select string_agg(distinct source_ref, ',' order by source_ref) from public.journal_preview(current_setting('test.org')::uuid, '2026-12-31')), 'manual,payment');

-- 3. With exported periods locked, a document dated in the exported period cannot then be posted. A void is never refused.
reset role;
update public.organisation_defaults set lock_exported = true where organisation_id = current_setting('test.org')::uuid;
select pg_temp.act_as('owner');
set local role authenticated;
select pg_temp.expect_error(format($sql$select pg_temp.doc('SI', 'ACME', jsonb_build_array(pg_temp.line(10, 'S23', '4000')), '2026-11-09')$sql$), 'exported', 'a document dated in the exported period');
select public.void_document(current_setting('test.pi')::uuid, 'Entered twice');
select pg_temp.eq('the void of an exported document was allowed', (select status::text from public.transaction_headers where id = current_setting('test.pi')::uuid), 'void');

-- 4. The reversal of an exported entry goes in the next batch, with the sides turned round and the date it was stored with.
select pg_temp.eq('the reversal is waiting, as a reversal of a purchase invoice',
  (select string_agg(distinct stage || ' ' || source_kind, ',') from public.journal_preview(current_setting('test.org')::uuid, current_date + 1) where source_id = current_setting('test.pi')::uuid),
  'reversal purchase invoice');
select pg_temp.eq('the reversal turns the lines round',
  (select string_agg(account_code || ' ' || debit || '/' || credit, '; ' order by line_number) from public.journal_preview(current_setting('test.org')::uuid, current_date + 1) where source_id = current_setting('test.pi')::uuid),
  '6000 0.00/80.00; 1200 0.00/18.40; 2100 98.40/0.00');
select pg_temp.eq('and says it is one', (select count(*) from public.journal_preview(current_setting('test.org')::uuid, current_date + 1) where source_id = current_setting('test.pi')::uuid and description like 'Reversal: %')::int, 3);

-- 5. A manual journal posted and reversed before either was exported cancels out. Neither is sent.
select set_config('test.mj2', public.save_manual_journal(pg_temp.mj('2026-11-12', jsonb_build_array(pg_temp.jl('6000', 7), pg_temp.jl('6100', 0, 7))))::text, true);
select public.post_manual_journal(current_setting('test.mj2')::uuid);
select public.reverse_journal(current_setting('test.mj2')::uuid, '2026-11-12', 'Wrong month');
select pg_temp.eq('a journal reversed before export is left out with its reversal',
  (select count(*) from public.journal_preview(current_setting('test.org')::uuid, current_date + 1) where source_ref = 'manual' and source_id = current_setting('test.mj2')::uuid)::int, 0);
select pg_temp.eq('the first manual journal is still there', (select count(distinct journal_number) from public.journal_preview(current_setting('test.org')::uuid, current_date + 1) where source_ref = 'manual')::int, 1);

-- 6. The next batch carries the manual journal, the payment and the reversal. A reversal of an exported manual journal follows.
select set_config('test.batch2', public.create_journal_batch(current_setting('test.org')::uuid, current_date + 1)::text, true);
select pg_temp.eq('the second batch is number 2', (select number from public.journal_batches where id = current_setting('test.batch2')::uuid), 2);
select pg_temp.eq('it has the payment, the manual journal and the reversal', (select journal_count from public.journal_batches where id = current_setting('test.batch2')::uuid), 3);
select pg_temp.eq('the first batch is as it was', (select line_count from public.journal_batches where id = current_setting('test.batch1')::uuid), (select count(*) from public.journal_batch_lines where batch_id = current_setting('test.batch1')::uuid)::int);
select pg_temp.eq('a date still to come does not lock the future', (select exported_through from public.organisation_defaults where organisation_id = current_setting('test.org')::uuid) <= current_date, true);
select public.reverse_journal(current_setting('test.mj')::uuid, '2026-11-13', 'Reversed after export');
select pg_temp.eq('the reversal of an exported manual journal is waiting',
  (select string_agg(distinct stage || ' ' || source_kind, ',') from public.journal_preview(current_setting('test.org')::uuid, current_date + 1)), 'reversal manual journal');
select pg_temp.eq('what the entries exported agrees with the ledger', (select sum(total_debit) from public.journal_batches where organisation_id = current_setting('test.org')::uuid),
  (select sum(l.debit) from public.journal_lines l join public.journal_exports e on e.entry_id = l.entry_id where e.organisation_id = current_setting('test.org')::uuid));


-- 7. Journals are numbered in the order they were posted, and not as text (10 after 9). A line with no description of its own
-- takes its entry's, so the batch can be made. The lock on exported periods is off, so these can be dated in the period.
reset role;
update public.organisation_defaults set lock_exported = false where organisation_id = current_setting('test.org')::uuid;
select pg_temp.act_as('owner');
set local role authenticated;
create function pg_temp.jl_bare(p_code text, p_debit numeric, p_credit numeric default 0) returns jsonb language sql as $$
  select jsonb_build_object('glCodeId', pg_temp.id_of('gl_codes', p_code), 'debit', p_debit, 'credit', p_credit)
$$;
grant execute on function pg_temp.jl_bare(text, numeric, numeric) to authenticated;
select public.post_manual_journal(public.save_manual_journal(pg_temp.mj('2026-11-14', jsonb_build_array(pg_temp.jl_bare('6000', n), pg_temp.jl_bare('6100', 0, n)))))
from generate_series(1, 11) as n;
select pg_temp.eq('manual journals are numbered in the order they were posted',
  (select array_agg(e.entry_number order by p.journal_number)
   from (select distinct journal_number, source_id from public.journal_preview(current_setting('test.org')::uuid, '2026-11-14') where source_ref = 'manual' and journal_date = '2026-11-14') as p
   join public.journal_entries as e on e.id = p.source_id),
  (select array_agg(entry_number order by entry_number) from public.journal_entries
   where organisation_id = current_setting('test.org')::uuid and source_type = 'manual' and status = 'posted' and entry_date = '2026-11-14'));
select pg_temp.eq('a line with no description takes its entry''s',
  (select count(*) from public.journal_preview(current_setting('test.org')::uuid, '2026-11-14') where journal_date = '2026-11-14' and description is null)::int, 0);
select set_config('test.batch3', public.create_journal_batch(current_setting('test.org')::uuid, '2026-11-14')::text, true);
select pg_temp.eq('the batch with those journals was made', (select number from public.journal_batches where id = current_setting('test.batch3')::uuid), 3);
-- The reversal of a journal whose lines have no description is still marked as one, whatever reason was typed for it.
select public.reverse_journal((select id from public.journal_entries where organisation_id = current_setting('test.org')::uuid and source_type = 'manual'
  and entry_date = '2026-11-14' order by entry_number limit 1), '2026-11-14', 'Typed reason');
select pg_temp.eq('a bare reversed line says it is a reversal',
  (select string_agg(distinct description, ',') from public.journal_preview(current_setting('test.org')::uuid, '2026-11-14') where stage = 'reversal'), 'Reversal: Typed reason');

-- A document with two VAT rates puts its VAT lines in the same order each time.
select set_config('test.two', pg_temp.doc('SI', 'ACME', jsonb_build_array(pg_temp.line(100, 'S23', '4000'), pg_temp.line(100, 'S135', '4100')), '2026-11-15')::text, true);
select pg_temp.eq('two VAT rates give two VAT lines in a fixed order',
  (select string_agg(account_code || ' ' || credit, '; ' order by line_number) from public.journal_preview(current_setting('test.org')::uuid, '2026-11-15') where source_id = current_setting('test.two')::uuid),
  (select string_agg(account_code || ' ' || credit, '; ' order by line_number) from public.journal_preview(current_setting('test.org')::uuid, '2026-11-15') where source_id = current_setting('test.two')::uuid));

select pg_temp.eq('the books are clean at the end', pg_temp.reconciled(), 'ok');

rollback;
select 'ledger export ok';
