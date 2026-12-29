-- PROPUESTA. NO ESTÁ APLICADA EN NINGUNA BASE. Va después de 20261229_operacion_real.sql (usa su _caller_demo y _demo_ok).
-- Funciona con o sin la propuesta 20261228_auditoria.sql. Reversa: supabase/reversas/proteger_reales.sql.
--
-- El problema: hoy la entrada demo de Dirección es pública en otramar.vercel.app. Dirección ve todas las solicitudes,
-- todos los pagos y todas las organizaciones, y puede confirmar pagos, dar de alta y aprobar cuentas de depósito y dar
-- papeles del equipo. Si en la misma base entran operaciones reales, cualquier visitante las vería y las podría cambiar.
--
-- Lo que hace este cambio: una cuenta de prueba (perfil is_demo, que solo crean los datos demo) queda encerrada en lo de prueba.
--   * Solo ve solicitudes, organizaciones, personas, pagos, archivos y bitácora de prueba.
--   * No escribe nada que sea de una operación real, aunque llame a la API directo: lo frena la base.
--   * No da de alta ni aprueba cuentas de depósito, y solo da papeles del equipo a cuentas de prueba.
--   Las cuentas reales siguen igual.
--
-- No borra ni cambia datos. Envuelve 3 funciones de visibilidad (staff_sees, staff_sees_org, staff_sees_profile) sin cambiar
-- lo que deciden para cuentas reales, suma una regla de lectura por tabla (no reemplaza las de hoy), ajusta payments_to_review
-- y agrega un candado de escritura en las tablas. La reversa deja todo como estaba.
--
-- Es una segunda capa. La primera, antes de la primera operación real, es quitar las entradas demo del equipo en producción
-- (o mover la demo a otra base).

begin;

-- ───────────────────────── ver ─────────────────────────
-- 1) Las tres funciones que deciden qué ve el equipo ganan una condición: si quien llama es de prueba, solo lo de prueba.
--    Se envuelven tal como estén hoy: su cuerpo se guarda en una copia (_<nombre>_sin_demo) y la función queda como
--    «condición y copia». La reversa les regresa su cuerpo.
do $$
declare f record; _args text; _names text; _src text;
begin
  for f in select * from (values
      ('staff_sees', 'public.staff_sees(uuid, uuid, public.request_status)', 'public._demo_ok(_req)'),
      ('staff_sees_org', 'public.staff_sees_org(uuid)',
       '(not public._caller_demo() or exists (select 1 from public.organizations o where o.id = _org and o.is_demo))'),
      ('staff_sees_profile', 'public.staff_sees_profile(uuid)',
       '(not public._caller_demo() or exists (select 1 from public.profiles p where p.id = _user and p.is_demo))')
    ) v(name, sig, guard) loop
    select pg_get_function_arguments(p.oid), p.prosrc, (select string_agg(a, ', ') from unnest(p.proargnames) a)
      into _args, _src, _names
      from pg_proc p where p.oid = f.sig::regprocedure;
    execute format('create function public.%I(%s) returns boolean language sql stable security definer set search_path = '''' as %L',
                   '_' || f.name || '_sin_demo', _args, _src);
    execute format('revoke all on function public.%I(%s) from public, anon, authenticated', '_' || f.name || '_sin_demo', _args);
    execute format('create or replace function public.%I(%s) returns boolean language sql stable security definer set search_path = '''' as %L',
                   f.name, _args, 'select ' || f.guard || ' and public._' || f.name || '_sin_demo(' || _names || ');');
  end loop;
end $$;

-- 2) En cada tabla, una regla que se suma a las de hoy (no las reemplaza): una cuenta de prueba solo lee lo de prueba.
do $$
declare t text;
begin
  foreach t in array array['attachments','brief_versions','installments','internal_notes','payments','pending_items','quotes',
                           'request_events','supplier_options','tracking_events'] loop
    execute format('create policy demo_aparte on public.%I as restrictive for select to authenticated using (public._demo_ok(request_id))', t);
  end loop;
end $$;
create policy demo_aparte on public.requests as restrictive for select to authenticated using (public._demo_ok(id));
create policy demo_aparte on public.quote_items as restrictive for select to authenticated
  using (exists (select 1 from public.quotes q where q.id = quote_id and public._demo_ok(q.request_id)));
create policy demo_aparte on public.organizations as restrictive for select to authenticated
  using (not (select public._caller_demo()) or is_demo);
create policy demo_aparte on public.profiles as restrictive for select to authenticated
  using (not (select public._caller_demo()) or is_demo);
create policy demo_aparte on public.memberships as restrictive for select to authenticated
  using (not (select public._caller_demo()) or exists (select 1 from public.organizations o where o.id = org_id and o.is_demo));
create policy demo_aparte on public.staff_roles as restrictive for select to authenticated
  using (not (select public._caller_demo()) or exists (select 1 from public.profiles p where p.id = user_id and p.is_demo));
create policy demo_aparte on public.bank_accounts as restrictive for select to authenticated using (not (select public._caller_demo()));
create policy demo_aparte on public.audit_log as restrictive for select to authenticated using (not (select public._caller_demo()));
create policy demo_aparte on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'expedientes' or not (select public._caller_demo())
         or exists (select 1 from public.organizations o where o.is_demo and o.id::text = (storage.foldername(objects.name))[1]));

-- 3) La lista de pagos por revisar se arma sin pasar por esas reglas: también filtra.
create or replace function public.payments_to_review()
returns table (payment_id uuid, request_id uuid, code text, label text, expected_mxn numeric, amount_mxn numeric,
               reference text, status text, reported_at timestamptz, reported_by uuid, receipt_path text, receipt_name text,
               confirmed_mxn numeric, bank_ref text, reviewed_at timestamptz, review_note text, is_demo boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._require_staff(array['finanzas','direccion']::public.staff_role[]);
  return query
  select p.id, p.request_id, r.code, i.label, i.amount_mxn, p.amount_mxn, i.reference, p.status, p.reported_at, p.reported_by,
         a.storage_path, a.file_name, p.confirmed_mxn, p.bank_ref, p.reviewed_at, p.review_note, o.is_demo
  from public.payments p join public.installments i on i.id = p.installment_id
  join public.requests r on r.id = p.request_id join public.organizations o on o.id = r.org_id
  join public.attachments a on a.id = p.receipt_id
  where o.is_demo or not public._caller_demo()
  order by (p.status = 'en_revision') desc, p.reported_at desc
  limit 200;
end $$;

-- ───────────────────────── tocar ─────────────────────────
-- Candado: una cuenta de prueba no escribe en una operación real, venga de donde venga la escritura.
create function public.tg_demo_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare _req uuid;
begin
  if not public._caller_demo() then return coalesce(new, old); end if;
  if tg_table_name = 'bank_accounts' then
    raise exception 'Una cuenta de prueba no cambia cuentas de depósito.' using errcode = '42501';
  end if;
  if tg_table_name = 'staff_roles' then
    if not exists (select 1 from public.profiles p where p.is_demo
                   and p.id = (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end->>'user_id')::uuid) then
      raise exception 'Una cuenta de prueba solo da papeles a cuentas de prueba.' using errcode = '42501';
    end if;
    return coalesce(new, old);
  end if;
  if tg_table_name = 'requests' then
    if not exists (select 1 from public.organizations o
                   where o.is_demo and o.id = (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end->>'org_id')::uuid) then
      raise exception 'Una cuenta de prueba solo cambia operaciones de prueba.' using errcode = '42501';
    end if;
    return coalesce(new, old);
  end if;
  _req := ((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'request_id')::uuid;
  if _req is not null and not exists (
    select 1 from public.requests r join public.organizations o on o.id = r.org_id where r.id = _req and o.is_demo) then
    raise exception 'Una cuenta de prueba solo cambia operaciones de prueba.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;
revoke all on function public.tg_demo_guard() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['requests','attachments','brief_versions','installments','internal_notes','payments','pending_items','quotes',
                           'request_events','supplier_options','tracking_events','bank_accounts','staff_roles',
                           'operation_terms','operation_costs','purchase_orders','supplier_payments','inspections','shipments',
                           'warehouse_entries','next_steps'] loop
    execute format('create trigger demo_guard_%s before insert or update or delete on public.%I for each row execute function public.tg_demo_guard()', t, t);
  end loop;
end $$;

commit;
