-- REVERSA de supabase/propuestas/20261229_proteger_reales.sql. Deja las funciones y reglas como estaban antes de aplicarla.
-- No borra datos. Quita el candado de las cuentas de prueba: vuelven a ver y tocar todo lo que su papel permite.
begin;
-- Las tres funciones recuperan el cuerpo que se guardó al aplicar la propuesta.
do $$
declare f text; _args text; _src text;
begin
  foreach f in array array['staff_sees', 'staff_sees_org', 'staff_sees_profile'] loop
    select pg_get_function_arguments(p.oid), p.prosrc into _args, _src
      from pg_proc p where p.proname = '_' || f || '_sin_demo' and p.pronamespace = 'public'::regnamespace;
    if _src is null then raise exception 'No encuentro la copia de %; la propuesta no está aplicada.', f; end if;
    execute format('create or replace function public.%I(%s) returns boolean language sql stable security definer set search_path = '''' as %L', f, _args, _src);
    execute format('drop function public.%I(%s)', '_' || f || '_sin_demo', _args);
  end loop;
end $$;
do $$
declare t text;
begin
  foreach t in array array['attachments','brief_versions','installments','internal_notes','payments','pending_items','quotes',
                           'request_events','supplier_options','tracking_events','requests','quote_items','organizations','profiles',
                           'memberships','staff_roles','bank_accounts','audit_log'] loop
    execute format('drop policy if exists demo_aparte on public.%I', t);
  end loop;
  foreach t in array array['requests','attachments','brief_versions','installments','internal_notes','payments','pending_items','quotes',
                           'request_events','supplier_options','tracking_events','bank_accounts','staff_roles',
                           'operation_terms','operation_costs','purchase_orders','supplier_payments','inspections','shipments',
                           'warehouse_entries','next_steps'] loop
    execute format('drop trigger if exists demo_guard_%s on public.%I', t, t);
  end loop;
end $$;
drop policy if exists demo_aparte on storage.objects;
drop function if exists public.tg_demo_guard();
create or replace function public.payments_to_review()
 RETURNS TABLE(payment_id uuid, request_id uuid, code text, label text, expected_mxn numeric, amount_mxn numeric, reference text, status text, reported_at timestamp with time zone, reported_by uuid, receipt_path text, receipt_name text, confirmed_mxn numeric, bank_ref text, reviewed_at timestamp with time zone, review_note text, is_demo boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform public._require_staff(array['finanzas','direccion']::public.staff_role[]);
  return query
  select p.id, p.request_id, r.code, i.label, i.amount_mxn, p.amount_mxn, i.reference, p.status, p.reported_at, p.reported_by,
         a.storage_path, a.file_name, p.confirmed_mxn, p.bank_ref, p.reviewed_at, p.review_note, o.is_demo
  from public.payments p join public.installments i on i.id = p.installment_id
  join public.requests r on r.id = p.request_id join public.organizations o on o.id = r.org_id
  join public.attachments a on a.id = p.receipt_id
  order by (p.status = 'en_revision') desc, p.reported_at desc
  limit 200;
end $function$

;
commit;
