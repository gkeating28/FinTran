-- General ledger, release D, phase 9.3: the journal export reads stored entries (QULAPLUS_LEDGER_SPEC.md).
-- The journal is no longer worked out a second time when a batch is made. A batch takes the stored journal entries that have
-- not been exported, up to a date, and marks them exported. The CSV columns do not change. private.journal_lines, the second
-- calculation of a journal, is dropped, and so are the mirror columns of the accounts in accounting_settings, which only it read.

-- What a batch line and an export row can refer to -------------------------------------------------------------------------
alter table public.journal_batch_lines
  add column entry_id uuid,
  drop constraint journal_batch_lines_ref_check,
  add constraint journal_batch_lines_ref_check check (source_ref in ('document', 'payment', 'allocation', 'manual')),
  add constraint journal_batch_lines_entry_fkey foreign key (organisation_id, entry_id) references public.journal_entries (organisation_id, id) on delete restrict;
comment on column public.journal_batch_lines.entry_id is 'The ledger entry this line came from. Empty on lines made before the ledger.';

alter table public.journal_exports
  drop constraint journal_exports_ref_check,
  add constraint journal_exports_ref_check check (source_ref in ('document', 'payment', 'allocation', 'manual'));
-- An entry is exported once. Rows made before the ledger got their entry from the backfill.
create unique index journal_exports_entry_key on public.journal_exports (organisation_id, entry_id) where entry_id is not null;
create index journal_batch_lines_entry_idx on public.journal_batch_lines (organisation_id, entry_id);

-- The stored entries not yet exported, as journal lines -------------------------------------------------------------------
-- Nothing is written. An entry and its reversal that were both made before either was exported cancel out, so neither is sent,
-- as a document voided before it was exported never was. A reversal of an exported entry is sent in its own right, dated as it
-- was stored. The old calculation numbered journals by date, then by kind of source and number, and put the lines of a document
-- before its VAT, rounding and control line. The same order is kept so that a CSV reads as it did.
create function private.export_lines(p_organisation_id uuid, p_up_to date)
returns table (
  journal_key text,
  journal_seq integer,
  line_order integer,
  journal_date date,
  account_id uuid,
  account_code text,
  account_name text,
  account_role text,
  description text,
  debit numeric,
  credit numeric,
  currency_code text,
  amount_in_currency numeric,
  department_code text,
  cost_centre_code text,
  source_kind text,
  source_number text,
  party text,
  source_ref text,
  source_id uuid,
  stage text,
  entry_id uuid,
  problem text
)
language sql stable security definer
set search_path to ''
as $$
  with start as (
    select (select a.start_date from public.accounting_settings as a where a.organisation_id = p_organisation_id) as d
  ),
  exported as (
    select x.entry_id from public.journal_exports as x where x.organisation_id = p_organisation_id and x.entry_id is not null
  ),
  chosen as (
    select e.id, e.entry_number, e.entry_date, e.source_type, e.source_header_id, e.source_payment_id, e.source_allocation_id,
           e.source_ref as number_text, e.description as entry_description, coalesce(o.id, e.id) as root_id, coalesce(o.is_opening, e.is_opening) as root_opening,
           case when e.source_type = 'reversal' then o.source_type else e.source_type end as root_type,
           e.source_type = 'reversal' as is_reversal
    from public.journal_entries as e
    left join public.journal_entries as o on o.organisation_id = e.organisation_id and o.id = e.reverses_entry_id
    where e.organisation_id = p_organisation_id
      and e.status = 'posted'
      and e.entry_date <= p_up_to
      and (e.source_type = 'reversal' or e.entry_date >= coalesce((select d from start), e.entry_date))
      and not exists (select 1 from exported as x where x.entry_id = e.id)
      and not (
        case when e.source_type = 'reversal'
          then not exists (select 1 from exported as x where x.entry_id = e.reverses_entry_id)
          else exists (
            select 1 from public.journal_entries as r
            where r.organisation_id = e.organisation_id and r.reverses_entry_id = e.id
              and not exists (select 1 from exported as x where x.entry_id = r.id))
        end)
  ),
  described as (
    select c.*,
           h.party_name as h_party, ht.type as h_type, ht.document_kind::text as h_kind,
           p.party_name as p_party, pt.type as p_type, pt.document_kind::text as p_kind,
           tgt.party_name as a_party, tcur.code as a_currency,
           coalesce(pay.document_number, src.document_number) as a_number
    from chosen as c
    left join public.transaction_headers as h on h.id = c.source_header_id
    left join public.transaction_types as ht on ht.id = h.transaction_type_id
    left join public.payments as p on p.id = c.source_payment_id
    left join public.transaction_types as pt on pt.id = p.transaction_type_id
    left join public.allocations as a on a.id = c.source_allocation_id
    left join public.transaction_headers as tgt on tgt.id = a.target_header_id
    left join public.currencies as tcur on tcur.id = tgt.currency_id
    left join public.payments as pay on pay.id = a.source_payment_id
    left join public.transaction_headers as src on src.id = a.source_header_id
  ),
  made as (
    select d.*,
           case d.root_type
             when 'document' then case d.h_type when 'Sales' then 'sales' else 'purchase' end || ' ' || case d.h_kind when 'invoice' then 'invoice' else 'credit note' end
             when 'payment' then case d.p_kind
               when 'receipt' then case d.p_type when 'Sales' then 'customer receipt' else 'supplier refund' end
               else case d.p_type when 'Purchases' then 'supplier payment' else 'customer refund' end
             end
             when 'allocation' then 'exchange difference'
             else case when d.root_opening then 'opening balances' else 'manual journal' end
           end as kind_text,
           case d.root_type
             when 'document' then d.h_party
             when 'payment' then d.p_party
             when 'allocation' then d.a_party
           end as party_text,
           case d.root_type
             when 'manual' then (select r.entry_number::text from public.journal_entries as r where r.id = d.root_id)
             when 'allocation' then d.a_number
             else d.number_text
           end as number_text_out,
           -- A manual journal is numbered by its entry number, which sorts as a number and not as text (10 after 9).
           case d.root_type when 'manual' then lpad((select r.entry_number::text from public.journal_entries as r where r.id = d.root_id), 20, '0') else coalesce(d.number_text, '') end as number_sort,
           case d.root_type when 'document' then 1 when 'payment' then 2 when 'allocation' then 3 else 4 end as kind_rank
    from described as d
  ),
  numbered as (
    select m.*,
           dense_rank() over (order by m.entry_date, m.kind_rank, m.number_sort, m.is_reversal desc, m.entry_number)::integer as seq
    from made as m
  )
  select 'entry:' || n.id::text, n.seq,
         case
           when n.root_type = 'document' then
             -- Every line of an entry has its own order, so the CSV is the same each time it is made.
             case when g.system_role in ('debtors_control', 'creditors_control') then 300000 + l.line_number
                  when g.system_role = 'rounding' then 200000 + l.line_number
                  when l.vat_category is not null then 100000 + l.line_number
                  else 10 + l.line_number end
           else l.line_number
         end,
         n.entry_date, l.gl_code_id, g.code, g.description,
         case when n.is_reversal then 'reversal'
              when g.system_role in ('debtors_control', 'creditors_control') then 'control'
              when g.system_role = 'rounding' then 'rounding'
              when g.system_role = 'fx_difference' then 'exchange'
              when l.vat_category is not null then 'vat'
              when n.root_type = 'payment' then 'bank'
              else 'line'
         end,
         -- A line may have no description of its own, and a batch line needs one, so the entry's description stands in for it.
         case when n.is_reversal
              then case when nullif(btrim(l.description), '') is not null then 'Reversal: ' || l.description
                        when n.entry_description like 'Reversal: %' then n.entry_description
                        else 'Reversal: ' || n.entry_description end
              else coalesce(nullif(btrim(l.description), ''), n.entry_description)
         end,
         l.debit, l.credit,
         case when n.root_type = 'allocation' then n.a_currency else cur.code end,
         case when n.root_type = 'allocation' then null else abs(l.foreign_amount)::numeric(18, 2) end,
         dep.code, cc.code,
         n.kind_text, n.number_text_out, n.party_text,
         n.root_type,
         case n.root_type
           when 'document' then n.source_header_id
           when 'payment' then n.source_payment_id
           when 'allocation' then n.source_allocation_id
           else n.root_id
         end,
         case when n.is_reversal then 'reversal' else 'post' end,
         n.id,
         null::text
  from numbered as n
  join public.journal_lines as l on l.entry_id = n.id
  join public.gl_codes as g on g.id = l.gl_code_id
  join public.currencies as cur on cur.id = l.currency_id
  left join public.departments as dep on dep.id = l.department_id
  left join public.cost_centres as cc on cc.id = l.cost_centre_id
  where l.debit <> 0 or l.credit <> 0
  order by n.seq, 3, l.line_number;
$$;
revoke all on function private.export_lines(uuid, date) from public, anon, authenticated, service_role;

-- The three public functions read it ----------------------------------------------------------------------------------------
create or replace function public.journal_preview(p_organisation_id uuid, p_up_to date)
returns table (
  journal_number integer,
  line_number integer,
  journal_date date,
  account_code text,
  account_name text,
  account_role text,
  description text,
  debit numeric,
  credit numeric,
  currency_code text,
  amount_in_currency numeric,
  department_code text,
  cost_centre_code text,
  source_kind text,
  source_number text,
  party text,
  source_ref text,
  source_id uuid,
  stage text
)
language plpgsql stable security definer
set search_path to ''
as $$
begin
  if not (select private.has_org_role(p_organisation_id, array['owner', 'admin'])) then
    return;
  end if;
  if p_up_to is null then
    raise exception 'Choose the date to export up to';
  end if;
  return query
  select l.journal_seq, (row_number() over (order by l.journal_seq, l.line_order))::integer, l.journal_date,
         l.account_code, l.account_name, l.account_role, l.description, l.debit, l.credit, l.currency_code, l.amount_in_currency,
         l.department_code, l.cost_centre_code, l.source_kind, l.source_number, l.party, l.source_ref, l.source_id, l.stage
  from private.export_lines(p_organisation_id, p_up_to) as l
  order by l.journal_seq, l.line_order;
end;
$$;

-- Every account a stored entry uses exists, because the ledger refuses to post without it, so what is left to report is an entry
-- that does not balance. The database cannot store one, so the list is empty. It stays so the screen and a later check have a place.
create or replace function public.journal_problems(p_organisation_id uuid, p_up_to date)
returns table (
  source_ref text,
  source_id uuid,
  source_kind text,
  source_number text,
  party text,
  message text
)
language plpgsql stable security definer
set search_path to ''
as $$
begin
  if not (select private.has_org_role(p_organisation_id, array['owner', 'admin'])) then
    return;
  end if;
  if p_up_to is null then
    raise exception 'Choose the date to export up to';
  end if;
  return query
  select e.source_ref, e.source_id, e.source_kind, e.source_number, e.party, 'This journal does not balance'::text
  from (
    select l.entry_id, min(l.source_ref) as source_ref, min(l.source_id::text)::uuid as source_id, min(l.source_kind) as source_kind,
           min(l.source_number) as source_number, min(l.party) as party, sum(l.debit) as debit, sum(l.credit) as credit
    from private.export_lines(p_organisation_id, p_up_to) as l
    group by l.entry_id
  ) as e
  where e.debit <> e.credit
  order by 4, 6;
end;
$$;

create or replace function public.create_journal_batch(p_organisation_id uuid, p_up_to date)
returns uuid
language plpgsql security definer
set search_path to ''
as $$
declare
  v_tenant uuid;
  v_number integer;
  v_batch uuid;
  v_lines integer;
  v_journals integer;
  v_debit numeric;
  v_credit numeric;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in before exporting';
  end if;
  if not (select private.has_org_role(p_organisation_id, array['owner', 'admin'])) then
    raise exception 'You need an owner or admin role to export a journal';
  end if;
  if p_up_to is null then
    raise exception 'Choose the date to export up to';
  end if;
  select tenant_id into v_tenant from public.organisations where id = p_organisation_id;

  -- One batch at a time for an organisation, so two people cannot export the same entry twice.
  perform pg_advisory_xact_lock(hashtextextended('journal_batch:' || p_organisation_id::text, 0));

  create temporary table pg_temp.journal_made on commit drop as
  select * from private.export_lines(p_organisation_id, p_up_to);

  if exists (select 1 from pg_temp.journal_made where problem is not null) then
    drop table pg_temp.journal_made;
    raise exception 'The export cannot be made until the problems listed in the preview are fixed';
  end if;

  select count(*), count(distinct journal_seq), coalesce(sum(debit), 0), coalesce(sum(credit), 0)
    into v_lines, v_journals, v_debit, v_credit
  from pg_temp.journal_made;
  if v_lines = 0 then
    drop table pg_temp.journal_made;
    raise exception 'There is nothing to export up to that date';
  end if;
  if v_debit <> v_credit then
    drop table pg_temp.journal_made;
    raise exception 'The journal does not balance, so it was not exported';
  end if;

  select coalesce(max(number), 0) + 1 into v_number from public.journal_batches where organisation_id = p_organisation_id;

  insert into public.journal_batches (tenant_id, organisation_id, number, up_to, journal_count, line_count, total_debit, total_credit)
  values (v_tenant, p_organisation_id, v_number, p_up_to, v_journals, v_lines, v_debit, v_credit)
  returning id into v_batch;

  insert into public.journal_batch_lines (
    tenant_id, organisation_id, batch_id, line_number, journal_number, journal_date, account_code, account_name, description,
    debit, credit, currency_code, amount_in_currency, department_code, cost_centre_code, source_kind, source_number, party,
    source_ref, source_id, stage, entry_id
  )
  select v_tenant, p_organisation_id, v_batch,
         (row_number() over (order by m.journal_seq, m.line_order))::integer,
         'JB-' || lpad(v_number::text, 4, '0') || '-' || lpad(m.journal_seq::text, 4, '0'),
         m.journal_date, m.account_code, m.account_name, m.description,
         m.debit, m.credit, m.currency_code, m.amount_in_currency, m.department_code, m.cost_centre_code,
         case when m.stage = 'reversal' then 'reversal of ' || m.source_kind else m.source_kind end,
         m.source_number, m.party, m.source_ref, m.source_id, m.stage, m.entry_id
  from pg_temp.journal_made as m;

  insert into public.journal_exports (tenant_id, organisation_id, batch_id, source_ref, source_id, stage, entry_id)
  select distinct v_tenant, p_organisation_id, v_batch, m.source_ref, m.source_id, m.stage, m.entry_id
  from pg_temp.journal_made as m;

  drop table pg_temp.journal_made;

  -- A batch is the export of a period. It moves the exported-through date forward, so a new posting dated in it is refused when
  -- the organisation locks exported periods. A date still to come is not locked: it stops at today.
  perform set_config('fintran.ledger_admin', 'on', true);
  update public.organisation_defaults
  set exported_through = least(p_up_to, (now() at time zone 'Europe/Dublin')::date)
  where organisation_id = p_organisation_id
    and (exported_through is null or exported_through < least(p_up_to, (now() at time zone 'Europe/Dublin')::date));
  perform set_config('fintran.ledger_admin', 'off', true);
  return v_batch;
end;
$$;

-- The second calculation of a journal goes -----------------------------------------------------------------------------------
drop function private.journal_lines(uuid, date);

-- The mirror of the accounts in accounting_settings goes ------------------------------------------------------------------------
-- gl_codes.system_role is the only place an account is stored. Only the old calculation read the mirror columns.
drop trigger gl_codes_mirror_role on public.gl_codes;
drop trigger accounting_settings_roles on public.accounting_settings;
drop function private.mirror_system_role();
drop function private.guard_accounting_roles();
-- The one-off migration that gave each old choice its role has run everywhere, and read the mirror columns.
drop function private.ledger_adopt_roles();
drop function private.ledger_role_problems();
drop function private.role_settings_column(text);

alter table public.accounting_settings
  drop column receivables_gl_code_id,
  drop column payables_gl_code_id,
  drop column vat_sales_gl_code_id,
  drop column vat_purchases_gl_code_id,
  drop column exchange_gl_code_id,
  drop column rounding_gl_code_id,
  drop column suspense_gl_code_id;
comment on table public.accounting_settings is 'The date the journal export starts. One row for each organisation. Owners and admins only. The accounts are the system roles on gl_codes.';
