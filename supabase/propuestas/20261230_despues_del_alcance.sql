-- PROPUESTA. NO ESTÁ APLICADA EN NINGUNA BASE. Va después de 20261229_cotizar_sin_cuenta.sql.
-- Lo que sigue al alcance: proveedores, cotización, pago, avance del envío y avisos.
--
-- Reglas que la base hace cumplir
--   * Una sola lista de etapas (la de src/lib/journey.ts). Nadie la escribe a mano: la mueven las acciones.
--   * Una cotización enviada ya no cambia. Si algo se corrige, sale una versión nueva.
--   * Se aprueba la última versión, vigente, por el total que la persona vio en pantalla.
--   * Subir un comprobante no confirma el pago. Lo confirma finanzas o dirección, y nunca quien lo reportó.
--   * El dinero va en numeric, nunca en decimales de punto flotante.
--   * El proveedor y su costo son internos: el cliente no los ve.
--   * La cuenta donde se deposita la da de alta una persona y la aprueba otra.
--   * El avance no se borra: se corrige con otro registro.
--   * Cada aviso sale una sola vez por persona y por suceso.

begin;

-- ───────────────────────── etapa ─────────────────────────
alter table public.requests add column stage text not null default 'solicitud'
  check (stage in ('solicitud','alcance','proveedores','cotizacion','pago','en_fabrica','en_camino','aduana','entregada'));
update public.requests set stage = 'alcance' where status = 'alcance_definido';
create index requests_stage_idx on public.requests(stage, updated_at desc);

create function public._stage_n(_stage text) returns int language sql immutable set search_path = '' as $$
  select array_position(array['solicitud','alcance','proveedores','cotizacion','pago','en_fabrica','en_camino','aduana','entregada'], _stage);
$$;

-- El estado de la solicitud y la etapa no se contradicen. Con un compromiso de compra ya no se reabre ni se cancela con un botón.
create function public.tg_request_stage() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if old.status = 'alcance_definido' and public._stage_n(old.stage) >= public._stage_n('pago') then
      raise exception 'Ya hay una cotización aprobada. Este cambio se acuerda con dirección.' using errcode = 'P0001';
    end if;
    if new.status = 'alcance_definido' then new.stage := 'alcance';
    elsif new.status <> 'cancelada' then new.stage := 'solicitud';
    end if;
  end if;
  return new;
end $$;
create trigger requests_stage before update of status on public.requests
  for each row execute function public.tg_request_stage();

create function public._set_stage(_req uuid, _stage text, _msg text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.requests set stage = _stage where id = _req and stage <> _stage;
  if found then perform public._log(_req, 'etapa', _msg); end if;
end $$;

-- ───────────────────────── tablas ─────────────────────────
-- Opciones de proveedor. Solo del equipo.
create table public.supplier_options (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete restrict,
  supplier_name text not null check (char_length(supplier_name) between 2 and 160),
  unit_cost numeric(14,4) check (unit_cost >= 0),
  currency text check (currency in ('USD','CNY','TRY','MXN')),
  min_quantity text check (char_length(min_quantity) <= 120),
  lead_days int check (lead_days between 0 and 720),
  sample text not null default 'sin_muestra' check (sample in ('sin_muestra','pedida','recibida','aprobada','rechazada')),
  notes text check (char_length(notes) <= 4000),
  chosen boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check ((unit_cost is null) = (currency is null))
);
create index supplier_options_request_idx on public.supplier_options(request_id);
create index supplier_options_created_by_idx on public.supplier_options(created_by);
create unique index supplier_options_one_chosen on public.supplier_options(request_id) where chosen;

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete restrict,
  version int not null check (version > 0),
  scope_version int not null check (scope_version > 0),
  status text not null default 'borrador' check (status in ('borrador','enviada','cambio_pedido','aprobada','sustituida')),
  fx_rate numeric(12,6) check (fx_rate > 0),
  fx_source text check (char_length(fx_source) between 2 and 160),
  fx_date date,
  valid_until date,
  notes text check (char_length(notes) <= 4000),
  total_mxn numeric(14,2) check (total_mxn > 0),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  sent_by uuid references auth.users(id),
  sent_at timestamptz,
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  decision_note text check (char_length(decision_note) <= 2000),
  unique (request_id, version),
  check (status = 'borrador' or (sent_at is not null and total_mxn is not null and valid_until is not null))
);
create index quotes_created_by_idx on public.quotes(created_by);
create index quotes_sent_by_idx on public.quotes(sent_by);
create index quotes_decided_by_idx on public.quotes(decided_by);
create unique index quotes_one_draft on public.quotes(request_id) where status = 'borrador';
create unique index quotes_one_open on public.quotes(request_id) where status = 'enviada';
create unique index quotes_one_approved on public.quotes(request_id) where status = 'aprobada';

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  position int not null,
  concept text not null check (concept in ('producto','flete','impuestos','aduana','entrega','servicio','otro')),
  description text not null check (char_length(description) between 2 and 300),
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null check (currency in ('MXN','USD')),
  estimated boolean not null default false,
  unique (quote_id, position)
);

-- En cuántas partes se paga. Suma exactamente el total de la cotización.
create table public.installments (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  request_id uuid not null references public.requests(id) on delete restrict,
  position int not null check (position between 1 and 6),
  label text not null check (char_length(label) between 2 and 80),
  amount_mxn numeric(14,2) not null check (amount_mxn > 0),
  reference text not null unique,
  unique (quote_id, position)
);
create index installments_request_idx on public.installments(request_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  installment_id uuid not null references public.installments(id) on delete restrict,
  request_id uuid not null references public.requests(id) on delete restrict,
  amount_mxn numeric(14,2) not null check (amount_mxn > 0),
  receipt_id uuid not null unique references public.attachments(id) on delete restrict,
  status text not null default 'en_revision' check (status in ('en_revision','confirmado','rechazado')),
  reported_by uuid not null references auth.users(id),
  reported_at timestamptz not null default now(),
  bank_ref text check (char_length(bank_ref) between 4 and 60),
  confirmed_mxn numeric(14,2) check (confirmed_mxn > 0),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_note text check (char_length(review_note) <= 1000),
  check (status <> 'confirmado' or (confirmed_mxn is not null and bank_ref is not null and reviewed_by is not null)),
  check (reviewed_by is null or reviewed_by <> reported_by)
);
create index payments_installment_idx on public.payments(installment_id);
create index payments_request_idx on public.payments(request_id);
create index payments_status_idx on public.payments(status, reported_at);
create index payments_reported_by_idx on public.payments(reported_by);
create index payments_reviewed_by_idx on public.payments(reviewed_by);
-- El mismo depósito no cuenta dos veces.
create unique index payments_bank_ref_uq on public.payments(lower(bank_ref)) where status = 'confirmado';

create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  holder text not null check (char_length(holder) between 3 and 160),
  bank text not null check (char_length(bank) between 2 and 80),
  clabe text not null unique check (clabe ~ '^\d{18}$'),
  active boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  check (approved_by is null or approved_by <> created_by),
  check (not active or approved_by is not null)
);
create unique index bank_accounts_one_active on public.bank_accounts(active) where active;
create index bank_accounts_created_by_idx on public.bank_accounts(created_by);
create index bank_accounts_approved_by_idx on public.bank_accounts(approved_by);

create table public.tracking_events (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.requests(id) on delete restrict,
  stage text not null check (stage in ('en_fabrica','en_camino','aduana','entregada')),
  happened_on date not null,
  place text not null check (char_length(place) between 2 and 160),
  note text check (char_length(note) <= 1000),
  attachment_id uuid references public.attachments(id) on delete restrict,
  corrects bigint references public.tracking_events(id),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index tracking_request_idx on public.tracking_events(request_id, happened_on desc, id desc);
create index tracking_attachment_idx on public.tracking_events(attachment_id);
create index tracking_corrects_idx on public.tracking_events(corrects);
create index tracking_created_by_idx on public.tracking_events(created_by);

create table public.notices (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null references public.requests(id) on delete cascade,
  kind text not null check (kind in ('cotizacion_enviada','cotizacion_aprobada','cambio_pedido','pago_por_revisar','pago_confirmado','pago_rechazado','avance')),
  event_key text not null,
  created_at timestamptz not null default now(),
  attempts int not null default 0,
  locked_until timestamptz,
  sent_at timestamptz,
  last_error text check (char_length(last_error) <= 300),
  unique (user_id, event_key)
);
create index notices_request_idx on public.notices(request_id);
create index notices_pending_idx on public.notices(created_at) where sent_at is null;

-- ───────────────────────── lo cerrado no cambia ─────────────────────────
create function public.tg_quote_frozen() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.sent_at is null then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then raise exception 'Una cotización enviada no se borra.' using errcode = 'P0001'; end if;
  if (to_jsonb(new) - array['status','decided_by','decided_at','decision_note']) <> (to_jsonb(old) - array['status','decided_by','decided_at','decision_note'])
     or old.status in ('aprobada','sustituida') or new.status = 'borrador' then
    raise exception 'Una cotización enviada no se modifica; crea una versión nueva.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger quotes_frozen before update or delete on public.quotes for each row execute function public.tg_quote_frozen();

create function public.tg_quote_parts_frozen() returns trigger language plpgsql set search_path = '' as $$
declare _q uuid := case when tg_op = 'INSERT' then new.quote_id else old.quote_id end;
begin
  if exists (select 1 from public.quotes q where q.id = _q and q.sent_at is not null) then
    raise exception 'Una cotización enviada no se modifica; crea una versión nueva.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;
create trigger quote_items_frozen before insert or update or delete on public.quote_items for each row execute function public.tg_quote_parts_frozen();
create trigger installments_frozen before insert or update or delete on public.installments for each row execute function public.tg_quote_parts_frozen();

create function public.tg_append_only() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'El avance no se cambia ni se borra; agrega una corrección.' using errcode = 'P0001'; end $$;
create trigger tracking_append_only before update or delete on public.tracking_events for each row execute function public.tg_append_only();

create function public.tg_payment_closed() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' or old.status <> 'en_revision' then
    raise exception 'Un pago revisado no se cambia ni se borra.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger payments_closed before update or delete on public.payments for each row execute function public.tg_payment_closed();

-- ───────────────────────── quién ve qué ─────────────────────────
-- Finanzas ve las solicitudes que ya tienen un pago por revisar o revisado.
create or replace function public.staff_sees(_req uuid, _advisor uuid, _status public.request_status)
returns boolean language sql stable security definer set search_path = '' as $$
  select _status <> 'borrador' and public.is_staff() and (
    _advisor = auth.uid()
    or public.has_staff_role(array['direccion','admin_tecnico']::public.staff_role[])
    or (_advisor is null and public.has_staff_role(array['asesor','sourcing']::public.staff_role[]))
    or exists (select 1 from public.request_staff x where x.request_id = _req and x.user_id = auth.uid())
    or (public.has_staff_role(array['finanzas']::public.staff_role[])
        and exists (select 1 from public.payments p where p.request_id = _req))
  );
$$;

create function public.can_see_quote(_quote uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.quotes q where q.id = _quote and (
    public.staff_can_see_request(q.request_id) or (q.sent_at is not null and public.can_see_request(q.request_id))));
$$;

do $$
declare t text;
begin
  foreach t in array array['supplier_options','quotes','quote_items','installments','payments','bank_accounts','tracking_events','notices'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;
create policy supplier_options_read on public.supplier_options for select to authenticated using (public.staff_can_see_request(request_id));
create policy quotes_read on public.quotes for select to authenticated using (public.can_see_quote(id));
create policy quote_items_read on public.quote_items for select to authenticated using (public.can_see_quote(quote_id));
create policy installments_read on public.installments for select to authenticated using (public.can_see_quote(quote_id));
create policy payments_read on public.payments for select to authenticated using (public.can_see_request(request_id));
create policy bank_accounts_read on public.bank_accounts for select to authenticated
  using ((select public.has_staff_role(array['direccion','finanzas']::public.staff_role[])));
create policy tracking_read on public.tracking_events for select to authenticated using (public.can_see_request(request_id));
create policy notices_read on public.notices for select to authenticated using (user_id = (select auth.uid()));

-- ───────────────────────── avisos ─────────────────────────
-- El correo solo dice qué pasó y a dónde entrar. Nunca lleva montos, cuentas ni lo que escribió alguien.
create function public._notify(_req uuid, _kind text, _key text, _to_client boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if _to_client then
    insert into public.notices(user_id, request_id, kind, event_key)
    select m.user_id, _req, _kind, _key from public.requests r join public.memberships m on m.org_id = r.org_id
    where r.id = _req and m.role <> 'lector' on conflict do nothing;
  elsif _kind = 'pago_por_revisar' then
    insert into public.notices(user_id, request_id, kind, event_key)
    select distinct s.user_id, _req, _kind, _key from public.staff_roles s
    where s.active and s.role in ('finanzas','direccion') on conflict do nothing;
  else
    insert into public.notices(user_id, request_id, kind, event_key)
    select r.advisor_id, _req, _kind, _key from public.requests r where r.id = _req and r.advisor_id is not null on conflict do nothing;
  end if;
end $$;

-- El proceso que manda correos aparta un lote; si se cae, el lote vuelve a la fila en 5 minutos.
create function public.take_notices(_limit int default 20)
returns table (id bigint, email text, kind text, code text, request_id uuid)
language sql security definer set search_path = '' as $$
  with lote as (
    select n.id from public.notices n
    where n.sent_at is null and n.attempts < 5 and (n.locked_until is null or n.locked_until < now())
    order by n.created_at limit least(greatest(_limit, 1), 100) for update skip locked),
  tomados as (
    update public.notices n set attempts = n.attempts + 1, locked_until = now() + interval '5 minutes'
    from lote where n.id = lote.id returning n.id, n.user_id, n.kind, n.request_id)
  select t.id, u.email::text, t.kind, r.code, t.request_id
  from tomados t join auth.users u on u.id = t.user_id join public.requests r on r.id = t.request_id;
$$;
create function public.close_notice(_id bigint, _error text default null) returns void
language sql security definer set search_path = '' as $$
  update public.notices set sent_at = case when _error is null then now() end, last_error = left(_error, 300),
         locked_until = case when _error is null then null else now() + interval '10 minutes' * attempts end
   where id = _id and sent_at is null;
$$;

-- ───────────────────────── proveedores ─────────────────────────
create function public.add_supplier_option(_req uuid, _name text, _unit_cost numeric, _currency text, _min text, _lead_days int, _notes text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.requests; _id uuid;
begin
  perform public._require_staff_on(_req, array['direccion','asesor','sourcing','compras']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if r.status <> 'alcance_definido' then raise exception 'Primero define el alcance.' using errcode = 'P0001'; end if;
  if public._stage_n(r.stage) >= public._stage_n('pago') then raise exception 'Ya hay una cotización aprobada.' using errcode = 'P0001'; end if;
  insert into public.supplier_options(request_id, supplier_name, unit_cost, currency, min_quantity, lead_days, notes, created_by)
  values (_req, trim(_name), _unit_cost, _currency, nullif(trim(_min), ''), _lead_days, nullif(trim(_notes), ''), auth.uid())
  returning id into _id;
  if r.stage = 'alcance' then perform public._set_stage(_req, 'proveedores', 'Empezamos a comparar proveedores'); end if;
  return _id;
end $$;

create function public.update_supplier_option(_option uuid, _sample text, _chosen boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.supplier_options;
begin
  select * into o from public.supplier_options where id = _option;
  if not found then raise exception 'Opción no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_staff_on(o.request_id, array['direccion','asesor','sourcing','compras']::public.staff_role[]);
  perform 1 from public.requests where id = o.request_id for update;
  if _chosen then update public.supplier_options set chosen = false where request_id = o.request_id and chosen and id <> _option; end if;
  update public.supplier_options set sample = coalesce(_sample, sample), chosen = coalesce(_chosen, chosen) where id = _option;
end $$;

-- ───────────────────────── cotización ─────────────────────────
-- Guarda el borrador completo. _items: [{concept, description, amount, currency, estimated}]. _parts: [{label, amount_mxn}].
create function public.save_quote_draft(_req uuid, _items jsonb, _parts jsonb, _fx numeric, _fx_source text, _fx_date date, _valid_until date, _notes text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.requests; _id uuid; _v int; i jsonb; n int := 0;
begin
  perform public._require_staff_on(_req, array['direccion','asesor']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if r.status <> 'alcance_definido' then raise exception 'Primero define el alcance.' using errcode = 'P0001'; end if;
  if public._stage_n(r.stage) >= public._stage_n('pago') then raise exception 'Ya hay una cotización aprobada.' using errcode = 'P0001'; end if;
  if jsonb_typeof(_items) is distinct from 'array' or jsonb_typeof(_parts) is distinct from 'array'
     or jsonb_array_length(_items) > 40 or jsonb_array_length(_parts) > 6 then
    raise exception 'Formato inválido.' using errcode = '22023';
  end if;
  select id, version into _id, _v from public.quotes where request_id = _req and status = 'borrador';
  if _id is null then
    select coalesce(max(version), 0) + 1 into _v from public.quotes where request_id = _req;
    insert into public.quotes(request_id, version, scope_version, created_by) values (_req, _v, r.scope_version, auth.uid()) returning id into _id;
  end if;
  update public.quotes set scope_version = r.scope_version, fx_rate = _fx, fx_source = nullif(trim(_fx_source), ''), fx_date = _fx_date,
         valid_until = _valid_until, notes = nullif(trim(_notes), '') where id = _id;
  delete from public.quote_items where quote_id = _id;
  delete from public.installments where quote_id = _id;
  for i in select * from jsonb_array_elements(_items) loop
    n := n + 1;
    if coalesce(i->>'amount', '') !~ '^\d{1,12}(\.\d{1,2})?$' then raise exception 'Cada concepto lleva un monto con hasta 2 decimales.' using errcode = '22023'; end if;
    insert into public.quote_items(quote_id, position, concept, description, amount, currency, estimated)
    values (_id, n, i->>'concept', trim(i->>'description'), (i->>'amount')::numeric, i->>'currency', coalesce((i->>'estimated')::boolean, false));
  end loop;
  n := 0;
  for i in select * from jsonb_array_elements(_parts) loop
    n := n + 1;
    if coalesce(i->>'amount_mxn', '') !~ '^\d{1,12}(\.\d{1,2})?$' then raise exception 'Cada pago lleva un monto con hasta 2 decimales.' using errcode = '22023'; end if;
    insert into public.installments(quote_id, request_id, position, label, amount_mxn, reference)
    values (_id, _req, n, trim(i->>'label'), (i->>'amount_mxn')::numeric, replace(r.code, '-', '') || 'V' || _v || 'P' || n);
  end loop;
  return _id;
end $$;

-- Total en pesos: cada concepto se convierte y se redondea a centavos, y luego se suma.
create function public.quote_total(_quote uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select sum(round(i.amount * case when i.currency = 'MXN' then 1 else q.fx_rate end, 2))
  from public.quotes q join public.quote_items i on i.quote_id = q.id where q.id = _quote and public.can_see_quote(_quote);
$$;

create function public._today_mx() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Mexico_City')::date;
$$;

create function public.send_quote(_quote uuid) returns numeric
language plpgsql security definer set search_path = '' as $$
declare q public.quotes; r public.requests; _total numeric;
begin
  select * into q from public.quotes where id = _quote;
  if not found then raise exception 'Cotización no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_staff_on(q.request_id, array['direccion','asesor']::public.staff_role[]);
  select * into r from public.requests where id = q.request_id for update;
  select * into q from public.quotes where id = _quote for update;
  if q.status <> 'borrador' then raise exception 'Esta cotización ya se envió.' using errcode = 'P0001'; end if;
  if r.status <> 'alcance_definido' or q.scope_version <> r.scope_version then
    raise exception 'El alcance cambió. Revisa la cotización y guárdala otra vez.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.quote_items where quote_id = _quote and concept = 'producto') then
    raise exception 'Falta el concepto de producto.' using errcode = '23514';
  end if;
  if exists (select 1 from public.quote_items where quote_id = _quote and currency = 'USD')
     and (q.fx_rate is null or q.fx_source is null or q.fx_date is null) then
    raise exception 'Con montos en dólares hace falta el tipo de cambio, su fuente y su fecha.' using errcode = '23514';
  end if;
  if q.valid_until is null or q.valid_until < public._today_mx() then raise exception 'La vigencia tiene que ser de hoy en adelante.' using errcode = '23514'; end if;
  _total := public.quote_total(_quote);
  if coalesce(_total, 0) <= 0 then raise exception 'El total tiene que ser mayor que cero.' using errcode = '23514'; end if;
  if (select coalesce(sum(amount_mxn), 0) from public.installments where quote_id = _quote) <> _total then
    raise exception 'Los pagos no suman el total de la cotización.' using errcode = '23514';
  end if;
  update public.quotes set status = 'sustituida' where request_id = q.request_id and status in ('enviada','cambio_pedido');
  update public.quotes set status = 'enviada', total_mxn = _total, sent_by = auth.uid(), sent_at = now() where id = _quote;
  perform public._set_stage(q.request_id, 'cotizacion', 'Tu cotización está lista');
  perform public._log(q.request_id, 'cotizacion_enviada', 'Cotización versión ' || q.version || ' enviada');
  perform public._notify(q.request_id, 'cotizacion_enviada', 'cotizacion:' || _quote, true);
  return _total;
end $$;

-- _seen_total es el total que la persona tenía en pantalla: si no es el vigente, no se aprueba.
create function public.decide_quote(_quote uuid, _approve boolean, _seen_total numeric, _note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare q public.quotes; r public.requests; _n text := nullif(trim(coalesce(_note, '')), '');
begin
  select * into q from public.quotes where id = _quote and sent_at is not null;
  if not found then raise exception 'Cotización no encontrada.' using errcode = 'P0002'; end if;
  select * into r from public.requests where id = q.request_id for update;
  perform public._require_writer(r.org_id);
  select * into q from public.quotes where id = _quote for update;
  if q.status = 'aprobada' and _approve then return; end if;  -- doble toque
  if q.status <> 'enviada' or r.status <> 'alcance_definido' then raise exception 'Esta cotización ya no está abierta. Revisa la más reciente.' using errcode = 'P0001'; end if;
  if _approve is null then raise exception 'Elige aprobar o pedir un cambio.' using errcode = '22023'; end if;
  if _approve then
    if q.scope_version <> r.scope_version then raise exception 'El alcance cambió. Tu asesor te manda una cotización nueva.' using errcode = 'P0001'; end if;
    if q.valid_until < public._today_mx() then raise exception 'Esta cotización venció. Pide a tu asesor una actualizada.' using errcode = 'P0001'; end if;
    if _seen_total is distinct from q.total_mxn then raise exception 'El total cambió. Vuelve a abrir la cotización.' using errcode = 'P0001'; end if;
    update public.quotes set status = 'aprobada', decided_by = auth.uid(), decided_at = now(), decision_note = left(_n, 2000) where id = _quote;
    perform public._set_stage(r.id, 'pago', 'Aprobaste la cotización');
    perform public._notify(r.id, 'cotizacion_aprobada', 'aprobada:' || _quote, false);
  else
    if _n is null then raise exception 'Escribe qué quieres cambiar.' using errcode = '23514'; end if;
    update public.quotes set status = 'cambio_pedido', decided_by = auth.uid(), decided_at = now(), decision_note = left(_n, 2000) where id = _quote;
    perform public._log(r.id, 'cambio_pedido', 'Pediste un cambio en la cotización versión ' || q.version);
    perform public._notify(r.id, 'cambio_pedido', 'cambio:' || _quote, false);
  end if;
end $$;

-- ───────────────────────── pago por transferencia ─────────────────────────
create function public.add_bank_account(_holder text, _bank text, _clabe text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _id uuid; _pesos int[] := array[3,7,1]; _suma int := 0;
begin
  perform public._require_staff(array['direccion','finanzas']::public.staff_role[]);
  if coalesce(_clabe, '') !~ '^\d{18}$' then raise exception 'La CLABE lleva 18 dígitos.' using errcode = '23514'; end if;
  for k in 1..17 loop _suma := _suma + (substr(_clabe, k, 1)::int * _pesos[(k - 1) % 3 + 1]) % 10; end loop;
  if (10 - _suma % 10) % 10 <> substr(_clabe, 18, 1)::int then raise exception 'Esa CLABE no es válida. Revisa los dígitos.' using errcode = '23514'; end if;
  insert into public.bank_accounts(holder, bank, clabe, created_by) values (trim(_holder), trim(_bank), _clabe, auth.uid()) returning id into _id;
  return _id;
end $$;

create function public.approve_bank_account(_account uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.bank_accounts;
begin
  perform public._require_staff(array['direccion']::public.staff_role[]);
  select * into b from public.bank_accounts where id = _account for update;
  if not found then raise exception 'Cuenta no encontrada.' using errcode = 'P0002'; end if;
  if b.created_by = auth.uid() then raise exception 'La cuenta la aprueba otra persona, no quien la dio de alta.' using errcode = '42501'; end if;
  update public.bank_accounts set active = false where active and id <> _account;
  update public.bank_accounts set active = true, approved_by = auth.uid(), approved_at = now() where id = _account;
end $$;

-- A dónde depositar. Solo para quien ya tiene una cotización aprobada.
create function public.payment_instructions(_installment uuid)
returns table (holder text, bank text, clabe text, reference text, amount_mxn numeric)
language sql stable security definer set search_path = '' as $$
  select b.holder, b.bank, b.clabe, i.reference, i.amount_mxn
  from public.installments i join public.quotes q on q.id = i.quote_id and q.status = 'aprobada'
  cross join public.bank_accounts b
  where i.id = _installment and b.active and public.can_see_request(i.request_id);
$$;

create function public.installment_paid(_installment uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(p.confirmed_mxn), 0) from public.payments p
  where p.installment_id = _installment and p.status = 'confirmado' and public.can_see_request(p.request_id);
$$;

create function public.report_payment(_installment uuid, _amount numeric, _receipt uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare i public.installments; r public.requests; _id uuid;
begin
  select * into i from public.installments where id = _installment;
  if not found then raise exception 'Pago no encontrado.' using errcode = 'P0002'; end if;
  select * into r from public.requests where id = i.request_id for update;
  perform public._require_writer(r.org_id);
  if not exists (select 1 from public.quotes q where q.id = i.quote_id and q.status = 'aprobada') then
    raise exception 'Primero aprueba la cotización.' using errcode = 'P0001';
  end if;
  if _amount is null or _amount <= 0 or _amount <> round(_amount, 2) then raise exception 'Escribe el monto que depositaste.' using errcode = '23514'; end if;
  if public.installment_paid(_installment) >= i.amount_mxn then raise exception 'Este pago ya está cubierto.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.attachments a where a.id = _receipt and a.request_id = i.request_id) then
    raise exception 'Sube el comprobante en esta misma importación.' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.payments p where p.receipt_id = _receipt) then
    raise exception 'Ese comprobante ya se usó.' using errcode = 'P0001';
  end if;
  insert into public.payments(installment_id, request_id, amount_mxn, receipt_id, reported_by)
  values (_installment, i.request_id, _amount, _receipt, auth.uid()) returning id into _id;
  perform public._log(i.request_id, 'pago_reportado', 'Subiste un comprobante. Finanzas lo revisa.');
  perform public._notify(i.request_id, 'pago_por_revisar', 'reportado:' || _id, false);
  return _id;
end $$;

create function public.review_payment(_payment uuid, _ok boolean, _confirmed numeric default null, _bank_ref text default null, _note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare p public.payments; _ref text := nullif(trim(coalesce(_bank_ref, '')), ''); _n text := nullif(trim(coalesce(_note, '')), '');
begin
  perform public._require_staff(array['finanzas','direccion']::public.staff_role[]);
  select * into p from public.payments where id = _payment;
  if not found then raise exception 'Pago no encontrado.' using errcode = 'P0002'; end if;
  perform 1 from public.requests where id = p.request_id for update;
  select * into p from public.payments where id = _payment for update;
  if p.status <> 'en_revision' then raise exception 'Este pago ya se revisó.' using errcode = 'P0001'; end if;
  if p.reported_by = auth.uid() then raise exception 'El pago lo confirma otra persona, no quien lo reportó.' using errcode = '42501'; end if;
  if _ok is null then raise exception 'Elige confirmar o rechazar.' using errcode = '22023'; end if;
  if _ok then
    if _confirmed is null or _confirmed <= 0 or _confirmed <> round(_confirmed, 2) or _ref is null then
      raise exception 'Escribe el monto que llegó al banco y la clave de rastreo.' using errcode = '23514';
    end if;
    if exists (select 1 from public.payments x where x.status = 'confirmado' and lower(x.bank_ref) = lower(_ref)) then
      raise exception 'Esa clave de rastreo ya se usó en otro pago.' using errcode = 'P0001';
    end if;
    update public.payments set status = 'confirmado', confirmed_mxn = _confirmed, bank_ref = _ref, reviewed_by = auth.uid(), reviewed_at = now(), review_note = left(_n, 1000) where id = _payment;
    perform public._log(p.request_id, 'pago_confirmado', 'Pago confirmado');
    perform public._notify(p.request_id, 'pago_confirmado', 'revisado:' || _payment, true);
  else
    if _n is null then raise exception 'Escribe por qué no se confirma.' using errcode = '23514'; end if;
    update public.payments set status = 'rechazado', reviewed_by = auth.uid(), reviewed_at = now(), review_note = left(_n, 1000) where id = _payment;
    perform public._log(p.request_id, 'pago_rechazado', 'No pudimos confirmar tu pago: ' || left(_n, 300));
    perform public._notify(p.request_id, 'pago_rechazado', 'revisado:' || _payment, true);
  end if;
end $$;

-- ───────────────────────── avance del envío ─────────────────────────
create function public.add_tracking(_req uuid, _stage text, _on date, _place text, _note text default null, _attachment uuid default null, _corrects bigint default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare r public.requests; _id bigint; _from int; _to int; _first uuid;
begin
  perform public._require_staff_on(_req, array['direccion','asesor','logistica','almacen']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if _stage is null or _stage not in ('en_fabrica','en_camino','aduana','entregada') then raise exception 'Elige una etapa del envío.' using errcode = '22023'; end if;
  if r.status <> 'alcance_definido' or public._stage_n(r.stage) < public._stage_n('pago') then
    raise exception 'El avance empieza cuando hay una cotización aprobada.' using errcode = 'P0001';
  end if;
  if _on is null or _on > public._today_mx() then raise exception 'La fecha tiene que ser de hoy o antes.' using errcode = '23514'; end if;
  if char_length(trim(coalesce(_place, ''))) < 2 then raise exception 'Escribe el lugar.' using errcode = '23514'; end if;
  if _attachment is not null and not exists (select 1 from public.attachments a where a.id = _attachment and a.request_id = _req) then
    raise exception 'Ese documento no es de esta importación.' using errcode = '22023';
  end if;
  _from := public._stage_n(r.stage); _to := public._stage_n(_stage);
  if _corrects is not null then
    if not exists (select 1 from public.tracking_events e where e.id = _corrects and e.request_id = _req) then
      raise exception 'Ese avance no es de esta importación.' using errcode = '22023';
    end if;
    if nullif(trim(coalesce(_note, '')), '') is null then raise exception 'Escribe qué se corrige.' using errcode = '23514'; end if;
    if _to > _from then raise exception 'Una corrección no adelanta la etapa.' using errcode = 'P0001'; end if;
    if _to < _from and not public.has_staff_role(array['direccion']::public.staff_role[]) then
      raise exception 'Solo dirección regresa una etapa.' using errcode = '42501';
    end if;
  elsif _to not in (_from, _from + 1) then
    raise exception 'Las etapas van en orden, una a la vez.' using errcode = 'P0001';
  end if;
  if _stage = 'en_fabrica' and r.stage = 'pago' then
    select i.id into _first from public.installments i join public.quotes q on q.id = i.quote_id
     where i.request_id = _req and q.status = 'aprobada' order by i.position limit 1;
    if public.installment_paid(_first) < (select amount_mxn from public.installments where id = _first) then
      raise exception 'Falta confirmar el primer pago.' using errcode = 'P0001';
    end if;
  end if;
  insert into public.tracking_events(request_id, stage, happened_on, place, note, attachment_id, corrects, created_by)
  values (_req, _stage, _on, trim(_place), nullif(trim(coalesce(_note, '')), ''), _attachment, _corrects, auth.uid()) returning id into _id;
  perform public._set_stage(_req, _stage, case _stage when 'en_fabrica' then 'Tu pedido está en fábrica' when 'en_camino' then 'Tu pedido va en camino'
                                          when 'aduana' then 'Tu pedido llegó a la aduana' else 'Tu pedido se entregó' end);
  perform public._notify(_req, 'avance', 'avance:' || _id, true);
  return _id;
end $$;

-- ───────────────────────── archivos después del alcance ─────────────────────────
-- Con el alcance recién cerrado no entran archivos nuevos; en cuanto la importación avanza, sí (comprobantes y documentos).
create function public.accepts_files(_status public.request_status, _stage text) returns boolean
language sql immutable set search_path = '' as $$
  select _status <> 'cancelada' and not (_status = 'alcance_definido' and _stage = 'alcance');
$$;
drop policy expedientes_insert on storage.objects;
create policy expedientes_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'expedientes'
    and array_length(storage.foldername(name), 1) = 2
    and exists (
      select 1 from public.requests r
      where r.id::text = (storage.foldername(name))[2]
        and r.org_id::text = (storage.foldername(name))[1]
        and public.accepts_files(r.status, r.stage)
        and (public.staff_can_see_request(r.id) or coalesce(public.member_role(r.org_id)::text, 'lector') <> 'lector')));

create or replace function public.register_attachment(_req uuid, _path text, _name text, _mime text, _size bigint)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.requests; o storage.objects; _id uuid; _type text; _bytes bigint;
begin
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  if public.is_member(r.org_id) then perform public._require_writer(r.org_id);
  else perform public._require_staff_on(_req); end if;
  if not public.accepts_files(r.status, r.stage) then
    raise exception 'Esta solicitud ya no recibe archivos.' using errcode = 'P0001';
  end if;
  if split_part(_path, '/', 1) <> r.org_id::text or split_part(_path, '/', 2) <> r.id::text then
    raise exception 'Ruta de archivo inválida.' using errcode = '22023';
  end if;
  select * into o from storage.objects x where x.bucket_id = 'expedientes' and x.name = _path;
  if not found then raise exception 'El archivo no terminó de subir.' using errcode = 'P0002'; end if;
  if (select count(*) from public.attachments a where a.request_id = r.id) >= 120 then
    raise exception 'Esta importación ya tiene 120 archivos.' using errcode = 'P0001';
  end if;
  _type := o.metadata->>'mimetype';
  _bytes := (o.metadata->>'size')::bigint;
  if _type is null or _bytes is null then raise exception 'El archivo no terminó de subir.' using errcode = 'P0002'; end if;
  insert into public.attachments(request_id, org_id, storage_path, file_name, mime_type, size_bytes, uploaded_by)
  values (r.id, r.org_id, _path, left(_name, 200), _type, _bytes, auth.uid())
  on conflict (storage_path) do nothing
  returning id into _id;
  if _id is null then
    select id into _id from public.attachments where storage_path = _path;
    return _id;
  end if;
  perform public._log(r.id, 'adjunto', 'Archivo agregado: ' || left(_name, 120));
  return _id;
end $$;

-- ───────────────────────── bitácora y permisos ─────────────────────────
do $$
declare t text; f text;
begin
  foreach t in array array['supplier_options','quotes','payments','bank_accounts'] loop
    execute format('create trigger audit_%s after insert or update or delete on public.%I for each row execute function public.tg_audit()', t, t);
  end loop;
  create trigger audit_request_stage after update of stage on public.requests for each row when (old.stage is distinct from new.stage) execute function public.tg_audit();
  foreach f in array array[
    'add_supplier_option(uuid, text, numeric, text, text, int, text)', 'update_supplier_option(uuid, text, boolean)',
    'save_quote_draft(uuid, jsonb, jsonb, numeric, text, date, date, text)', 'quote_total(uuid)', 'send_quote(uuid)',
    'decide_quote(uuid, boolean, numeric, text)', 'add_bank_account(text, text, text)', 'approve_bank_account(uuid)',
    'payment_instructions(uuid)', 'installment_paid(uuid)', 'report_payment(uuid, numeric, uuid)',
    'review_payment(uuid, boolean, numeric, text, text)', 'add_tracking(uuid, text, date, text, text, uuid, bigint)',
    'can_see_quote(uuid)', 'accepts_files(public.request_status, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['_stage_n(text)', '_set_stage(uuid, text, text)', '_notify(uuid, text, text, boolean)', '_today_mx()',
    'take_notices(int)', 'close_notice(bigint, text)', 'tg_request_stage()', 'tg_quote_frozen()', 'tg_quote_parts_frozen()',
    'tg_append_only()', 'tg_payment_closed()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.take_notices(int) to service_role;
grant execute on function public.close_notice(bigint, text) to service_role;

commit;
