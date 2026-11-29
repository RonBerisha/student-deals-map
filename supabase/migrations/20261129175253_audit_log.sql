-- Milestone 4 · 4/…: append-only audit log of content changes (D-07, docs/database.md §3.7).

create table public.audit_log (
  id bigint generated always as identity primary key,
  admin_id uuid references public.admins (id) on delete set null,
  action text not null
    constraint audit_log_action_valid
    check (action in ('insert', 'update', 'delete', 'approve', 'reject', 'verify')),
  entity_table text not null,
  entity_id uuid not null,
  -- Changed columns only (new values); personal data is never copied here.
  changes jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_entity_idx on public.audit_log (entity_table, entity_id, created_at desc);
create index audit_log_created_idx on public.audit_log (created_at desc);

alter table public.audit_log enable row level security;

-- Writes one row per changed record. SECURITY DEFINER because nobody (not even admins) has
-- INSERT on audit_log: entries can only come from this trigger, which keeps the log append-only.
create function public.audit_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Personal data (D-12) and derived/noisy columns are never recorded.
  excluded constant text[] := array[
    'contact_name', 'contact_email', 'contact_phone', 'reporter_email',
    'submitter_ip_hash', 'reporter_ip_hash', 'payload',
    'name_search', 'title_search', 'updated_at'
  ];
  actor uuid := (select auth.uid());
  old_row jsonb;
  new_row jsonb;
  diff jsonb;
  act text;
  entity uuid;
begin
  -- Only real admins are recorded as actors (server-side inserts have no admin).
  if actor is not null and not exists (select 1 from public.admins where id = actor) then
    actor := null;
  end if;

  if tg_op = 'INSERT' then
    new_row := to_jsonb(new) - excluded;
    entity := (new_row ->> 'id')::uuid;
    act := 'insert';
    diff := new_row;
  elsif tg_op = 'UPDATE' then
    old_row := to_jsonb(old) - excluded;
    new_row := to_jsonb(new) - excluded;
    entity := (new_row ->> 'id')::uuid;
    select coalesce(jsonb_object_agg(n.key, n.value), '{}'::jsonb)
      into diff
      from jsonb_each(new_row) as n
     where n.value is distinct from old_row -> n.key;
    if diff = '{}'::jsonb then
      return null; -- only excluded columns changed
    end if;
    act := case
      when tg_table_name = 'submissions' and new_row ->> 'status' = 'approved'
           and old_row ->> 'status' is distinct from 'approved' then 'approve'
      when tg_table_name = 'submissions' and new_row ->> 'status' in ('rejected', 'spam')
           and old_row ->> 'status' is distinct from new_row ->> 'status' then 'reject'
      when tg_table_name = 'deals' and diff ? 'last_verified_at'
           and (diff - array['last_verified_at', 'last_verified_by']) = '{}'::jsonb then 'verify'
      else 'update'
    end;
  else
    old_row := to_jsonb(old);
    entity := (old_row ->> 'id')::uuid;
    act := 'delete';
    diff := null;
  end if;

  insert into public.audit_log (admin_id, action, entity_table, entity_id, changes)
  values (actor, act, tg_table_name, entity, diff);
  return null;
end;
$$;

revoke all on function public.audit_change() from public;

create trigger categories_audit after insert or update or delete on public.categories
  for each row execute function public.audit_change();
create trigger businesses_audit after insert or update or delete on public.businesses
  for each row execute function public.audit_change();
create trigger deals_audit after insert or update or delete on public.deals
  for each row execute function public.audit_change();
create trigger submissions_audit after insert or update or delete on public.submissions
  for each row execute function public.audit_change();
create trigger reports_audit after insert or update or delete on public.reports
  for each row execute function public.audit_change();
