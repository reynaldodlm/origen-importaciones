-- PROPUESTA. NO ESTÁ APLICADA EN NINGUNA BASE. Va después de las migraciones de supabase/migrations/ (hasta avance_abre_pago).
-- No necesita 20261228_auditoria.sql ni 20261229_cotizar_sin_cuenta.sql.
-- Reversa: supabase/reversas/operacion_real.sql.
--
-- Qué hace: que el panel del equipo lleve una operación real de principio a fin.
--   Compra a la fábrica y sus pagos, costos y ganancia, revisión de calidad, envío y aduana, almacén y entrega,
--   lo que sigue en cada operación, directorio de fábricas y de especialistas.
--   Aprovecha lo que ya existe: solicitudes, opciones de proveedor, cotización aprobada (el precio), pagos del cliente
--   (lo cobrado), avance que ve el cliente y bitácora.
--
-- Solo agrega. No borra ni cambia datos, columnas, funciones ni reglas que ya existen.
--
-- Reglas que la base hace cumplir, aunque la app se equivoque
--   * El cliente no lee nada de esto: ni costos, ni ganancia, ni fábricas, ni pagos a fábrica, ni especialistas.
--     Tampoco llamando a la API directo: las tablas solo tienen lectura para el equipo y no aceptan escrituras directas.
--   * Cada quien ve lo suyo:
--       - Dirección: todo.
--       - Finanzas, compras, logística y almacén: las operaciones con cotización aprobada.
--       - Asesor y sourcing: las operaciones que ya veían (las suyas y las que nadie ha tomado).
--       - Dinero (costos, precio, ganancia, pagos a fábrica): solo dirección, finanzas, compras, asesor y sourcing.
--         Logística y almacén ven la operación sin montos.
--   * Una cuenta de prueba (perfil is_demo) solo ve y toca operaciones de organizaciones de prueba, y solo ve el
--     directorio de prueba. Una cuenta real nunca suma operaciones de prueba con las reales.
--   * El dinero va en numeric con 2 decimales. Si no es en pesos, lleva tipo de cambio y se guarda su equivalente en pesos.
--   * Un costo o un pago a fábrica no se borra: se anula con motivo, y queda en la bitácora.
--   * Un pago a fábrica marcado «después de calidad» solo se registra pagado con la revisión aprobada.
--   * Marcar pagado a la fábrica es de finanzas o dirección. La app solo lo registra: no mueve dinero.
--   * No hay porcentaje de ganancia por defecto. Ganancia = precio de la cotización aprobada menos los costos.
--     Si va dentro del precio o como servicio aparte se anota por operación; el dueño no ha dado porcentajes.

begin;

-- ───────────────────────── quién ve qué ─────────────────────────
-- ¿La persona que llama es una cuenta de prueba?
create function public._caller_demo() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_demo from public.profiles p where p.id = auth.uid()), false);
$$;

-- Una cuenta de prueba solo toca organizaciones de prueba.
create function public._demo_ok(_req uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not public._caller_demo() or exists (
    select 1 from public.requests r join public.organizations o on o.id = r.org_id where r.id = _req and o.is_demo);
$$;

-- Ver la operación (sin montos).
create function public.staff_on_operation(_req uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff() and public._demo_ok(_req) and (
    public.staff_can_see_request(_req)
    or exists (
      select 1 from public.requests r
      where r.id = _req and r.status = 'alcance_definido' and public._stage_n(r.stage) >= public._stage_n('pago')
        and public.has_staff_role(array['compras','logistica','almacen','finanzas']::public.staff_role[])));
$$;

-- Ver y anotar dinero de la operación.
create function public.staff_money_on(_req uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.staff_on_operation(_req)
     and public.has_staff_role(array['direccion','finanzas','compras','asesor','sourcing']::public.staff_role[]);
$$;

create function public._require_operation(_req uuid, _roles public.staff_role[], _money boolean default false) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._require_staff(_roles);
  if not exists (select 1 from public.requests where id = _req) then
    raise exception 'Operación no encontrada.' using errcode = 'P0002';
  end if;
  if not public.staff_on_operation(_req) or (_money and not public.staff_money_on(_req)) then
    raise exception 'Esta operación no te toca.' using errcode = '42501';
  end if;
end $$;

-- Monto en otra moneda: pide tipo de cambio. En pesos, el tipo es 1.
create function public._fx(_currency text, _fx numeric) returns numeric
language plpgsql immutable set search_path = '' as $$
begin
  if _currency is null or _currency not in ('MXN','USD','CNY','TRY') then raise exception 'Elige la moneda.' using errcode = '22023'; end if;
  if _currency = 'MXN' then return 1; end if;
  if _fx is null or _fx <= 0 or _fx > 1000 then raise exception 'Escribe el tipo de cambio a pesos.' using errcode = '22023'; end if;
  return round(_fx, 6);
end $$;

create function public._money(_amount numeric) returns numeric
language plpgsql immutable set search_path = '' as $$
begin
  if _amount is null or _amount <= 0 then raise exception 'Escribe un monto mayor a cero.' using errcode = '22023'; end if;
  if _amount <> round(_amount, 2) or _amount >= 1e12 then raise exception 'El monto lleva hasta 2 decimales.' using errcode = '22023'; end if;
  return _amount;
end $$;

create function public._text(_v text, _what text, _min int, _max int) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := nullif(trim(coalesce(_v, '')), '');
begin
  if v is null and _min > 0 then raise exception 'Escribe %.', _what using errcode = '23514'; end if;
  if v is not null and char_length(v) not between greatest(_min, 1) and _max then
    raise exception '% debe tener entre % y % letras.', initcap(_what), greatest(_min, 1), _max using errcode = '23514';
  end if;
  return v;
end $$;

-- ───────────────────────── tablas ─────────────────────────
-- Directorio de fábricas. Interno; separado entre real y de prueba.
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  country text not null check (country in ('CN','TR','MX','OTRO')),
  city text check (char_length(city) <= 80),
  category text check (char_length(category) <= 80),
  contact text check (char_length(contact) <= 160),
  notes text check (char_length(notes) <= 1000),
  active boolean not null default true,
  is_demo boolean not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Especialistas externos: inspección, agente aduanal, flete, almacén. Interno; separado entre real y de prueba.
create table public.specialists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  kind text not null check (kind in ('inspeccion','agente_aduanal','flete','almacen','otro')),
  city text check (char_length(city) <= 80),
  contact text check (char_length(contact) <= 160),
  notes text check (char_length(notes) <= 1000),
  active boolean not null default true,
  is_demo boolean not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cómo va la ganancia en esta operación. Sin valor por defecto.
create table public.operation_terms (
  request_id uuid primary key references public.requests(id) on delete restrict,
  profit_mode text check (profit_mode in ('dentro_del_precio','servicio_aparte')),
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now()
);

-- Costos de la operación (lo que te cuesta). No se borran: se anulan.
create table public.operation_costs (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete restrict,
  concept text not null check (concept in ('producto','flete','impuestos','agente_aduanal','entrega','inspeccion','almacen','comision','otro')),
  description text check (char_length(description) <= 200),
  amount numeric(14,2) not null check (amount > 0),
  currency text not null check (currency in ('MXN','USD','CNY','TRY')),
  fx_rate numeric(12,6) not null check (fx_rate > 0),
  amount_mxn numeric(14,2) generated always as (round(amount * fx_rate, 2)) stored,
  estimated boolean not null default false,
  voided_at timestamptz,
  voided_by uuid references auth.users(id),
  void_reason text check (char_length(void_reason) <= 200),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check (currency <> 'MXN' or fx_rate = 1),
  check ((voided_at is null) = (voided_by is null))
);
create index operation_costs_req_idx on public.operation_costs(request_id) where voided_at is null;

-- Orden de compra a la fábrica. Una por operación.
create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.requests(id) on delete restrict,
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  currency text not null check (currency in ('MXN','USD','CNY','TRY')),
  fx_rate numeric(12,6) not null check (fx_rate > 0),
  amount_mxn numeric(14,2) generated always as (round(amount * fx_rate, 2)) stored,
  placed_on date not null,
  ready_on date,
  status text not null default 'colocada' check (status in ('colocada','en_produccion','lista','cancelada')),
  notes text check (char_length(notes) <= 1000),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ready_on is null or ready_on >= placed_on)
);

-- Pagos a la fábrica. Se programan, se marcan pagados o se anulan; no se borran.
create table public.supplier_payments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete restrict,
  purchase_order_id uuid not null references public.purchase_orders(id) on delete restrict,
  label text not null check (char_length(label) between 2 and 80),
  amount numeric(14,2) not null check (amount > 0),
  currency text not null check (currency in ('MXN','USD','CNY','TRY')),
  fx_rate numeric(12,6) not null check (fx_rate > 0),
  amount_mxn numeric(14,2) generated always as (round(amount * fx_rate, 2)) stored,
  due_on date,
  after_quality boolean not null default false,
  paid_on date,
  paid_by uuid references auth.users(id),
  reference text check (char_length(reference) <= 120),
  voided_at timestamptz,
  voided_by uuid references auth.users(id),
  void_reason text check (char_length(void_reason) <= 200),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check ((paid_on is null) = (paid_by is null)),
  check (not (paid_on is not null and voided_at is not null))
);
create index supplier_payments_req_idx on public.supplier_payments(request_id);

-- Revisión de calidad antes de embarcar.
create table public.inspections (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete restrict,
  specialist_id uuid references public.specialists(id) on delete restrict,
  scheduled_on date not null,
  done_on date,
  result text not null default 'programada' check (result in ('programada','aprobada','con_notas','rechazada')),
  note text check (char_length(note) <= 1000),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((result = 'programada') = (done_on is null))
);
create index inspections_req_idx on public.inspections(request_id, scheduled_on desc);

-- Envío y aduana (detalle interno; lo que ve el cliente sigue siendo el avance).
create table public.shipments (
  request_id uuid primary key references public.requests(id) on delete restrict,
  mode text not null check (mode in ('maritimo','aereo','terrestre')),
  forwarder_id uuid references public.specialists(id) on delete restrict,
  customs_agent_id uuid references public.specialists(id) on delete restrict,
  reference text check (char_length(reference) <= 120),
  origin_place text check (char_length(origin_place) <= 80),
  dest_port text check (char_length(dest_port) <= 80),
  departed_on date,
  eta date,
  arrived_on date,
  customs_missing text check (char_length(customs_missing) <= 300),
  released_on date,
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now(),
  check (arrived_on is null or departed_on is null or arrived_on >= departed_on),
  check (released_on is null or arrived_on is not null)
);

-- Almacén y entrega.
create table public.warehouse_entries (
  request_id uuid primary key references public.requests(id) on delete restrict,
  warehouse text not null check (char_length(warehouse) between 2 and 120),
  received_on date,
  packages int check (packages between 1 and 100000),
  note text check (char_length(note) <= 1000),
  delivery_on date,
  delivered_on date,
  received_by_name text check (char_length(received_by_name) <= 120),
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now(),
  check (delivered_on is null or received_on is not null)
);

-- Lo que sigue en cada operación: qué, quién y para cuándo.
create table public.next_steps (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete restrict,
  what text not null check (char_length(what) between 3 and 160),
  owner_role public.staff_role not null,
  owner_id uuid references auth.users(id),
  due_on date not null,
  done_at timestamptz,
  done_by uuid references auth.users(id),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check ((done_at is null) = (done_by is null))
);
create index next_steps_open_idx on public.next_steps(due_on) where done_at is null;

-- ───────────────────────── lectura ─────────────────────────
-- Lectura directa solo para el equipo que le toca. Ninguna tabla acepta escritura directa.
do $$
declare t text;
begin
  foreach t in array array['suppliers','specialists','operation_terms','operation_costs','purchase_orders','supplier_payments',
                           'inspections','shipments','warehouse_entries','next_steps'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create trigger audit_%s after insert or update or delete on public.%I for each row execute function public.tg_audit()', t, t);
  end loop;
end $$;

create policy suppliers_read on public.suppliers for select to authenticated
  using ((select public.is_staff()) and is_demo = (select public._caller_demo()));
create policy specialists_read on public.specialists for select to authenticated
  using ((select public.is_staff()) and is_demo = (select public._caller_demo()));
create policy terms_read on public.operation_terms for select to authenticated using (public.staff_money_on(request_id));
create policy costs_read on public.operation_costs for select to authenticated using (public.staff_money_on(request_id));
create policy po_read on public.purchase_orders for select to authenticated using (public.staff_money_on(request_id));
create policy supplier_payments_read on public.supplier_payments for select to authenticated using (public.staff_money_on(request_id));
create policy inspections_read on public.inspections for select to authenticated using (public.staff_on_operation(request_id));
create policy shipments_read on public.shipments for select to authenticated using (public.staff_on_operation(request_id));
create policy warehouse_read on public.warehouse_entries for select to authenticated using (public.staff_on_operation(request_id));
create policy next_steps_read on public.next_steps for select to authenticated using (public.staff_on_operation(request_id));

-- ───────────────────────── escrituras ─────────────────────────
-- Directorio de fábricas: alta y cambios. _id nulo = nueva.
create function public.save_supplier(_id uuid, _name text, _country text, _city text default null, _category text default null,
                                     _contact text default null, _notes text default null, _active boolean default true)
returns uuid language plpgsql security definer set search_path = '' as $$
declare _demo boolean := public._caller_demo(); _out uuid;
begin
  perform public._require_staff(array['direccion','compras','sourcing','asesor']::public.staff_role[]);
  if _country is null or _country not in ('CN','TR','MX','OTRO') then raise exception 'Elige el país.' using errcode = '22023'; end if;
  if _id is null then
    insert into public.suppliers(name, country, city, category, contact, notes, active, is_demo, created_by)
    values (public._text(_name, 'el nombre', 2, 160), _country, public._text(_city, 'la ciudad', 0, 80), public._text(_category, 'el giro', 0, 80),
            public._text(_contact, 'el contacto', 0, 160), public._text(_notes, 'las notas', 0, 1000), coalesce(_active, true), _demo, auth.uid())
    returning id into _out;
  else
    update public.suppliers set name = public._text(_name, 'el nombre', 2, 160), country = _country,
      city = public._text(_city, 'la ciudad', 0, 80), category = public._text(_category, 'el giro', 0, 80),
      contact = public._text(_contact, 'el contacto', 0, 160), notes = public._text(_notes, 'las notas', 0, 1000),
      active = coalesce(_active, active), updated_at = now()
    where id = _id and is_demo = _demo returning id into _out;
    if _out is null then raise exception 'Fábrica no encontrada.' using errcode = 'P0002'; end if;
  end if;
  return _out;
end $$;

create function public.save_specialist(_id uuid, _name text, _kind text, _city text default null, _contact text default null,
                                       _notes text default null, _active boolean default true)
returns uuid language plpgsql security definer set search_path = '' as $$
declare _demo boolean := public._caller_demo(); _out uuid;
begin
  perform public._require_staff(array['direccion','compras','logistica','sourcing']::public.staff_role[]);
  if _kind is null or _kind not in ('inspeccion','agente_aduanal','flete','almacen','otro') then raise exception 'Elige qué hace.' using errcode = '22023'; end if;
  if _id is null then
    insert into public.specialists(name, kind, city, contact, notes, active, is_demo, created_by)
    values (public._text(_name, 'el nombre', 2, 160), _kind, public._text(_city, 'la ciudad', 0, 80), public._text(_contact, 'el contacto', 0, 160),
            public._text(_notes, 'las notas', 0, 1000), coalesce(_active, true), _demo, auth.uid())
    returning id into _out;
  else
    update public.specialists set name = public._text(_name, 'el nombre', 2, 160), kind = _kind, city = public._text(_city, 'la ciudad', 0, 80),
      contact = public._text(_contact, 'el contacto', 0, 160), notes = public._text(_notes, 'las notas', 0, 1000),
      active = coalesce(_active, active), updated_at = now()
    where id = _id and is_demo = _demo returning id into _out;
    if _out is null then raise exception 'Especialista no encontrado.' using errcode = 'P0002'; end if;
  end if;
  return _out;
end $$;

-- Lo que sigue. Al poner uno nuevo, el anterior abierto se da por hecho.
create function public.set_next_step(_req uuid, _what text, _owner_role public.staff_role, _due date, _owner uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare _id uuid;
begin
  perform public._require_operation(_req, null);
  if _owner_role is null then raise exception 'Elige quién lo hace.' using errcode = '22023'; end if;
  if _due is null or _due < public._today_mx() - 1 then raise exception 'Elige una fecha de hoy en adelante.' using errcode = '23514'; end if;
  if _owner is not null and not exists (select 1 from public.staff_roles s where s.user_id = _owner and s.active and s.role = _owner_role) then
    raise exception 'Esa persona no tiene ese papel en el equipo.' using errcode = '22023';
  end if;
  perform 1 from public.requests where id = _req for update;
  update public.next_steps set done_at = now(), done_by = auth.uid() where request_id = _req and done_at is null;
  insert into public.next_steps(request_id, what, owner_role, owner_id, due_on, created_by)
  values (_req, public._text(_what, 'qué sigue', 3, 160), _owner_role, _owner, _due, auth.uid()) returning id into _id;
  perform public._log(_req, 'sigue', 'Lo que sigue: ' || trim(_what), true);
  return _id;
end $$;

create function public.done_next_step(_step uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.next_steps;
begin
  select * into s from public.next_steps where id = _step;
  if not found then raise exception 'Paso no encontrado.' using errcode = 'P0002'; end if;
  perform public._require_operation(s.request_id, null);
  if s.done_at is not null then raise exception 'Ese paso ya estaba hecho.' using errcode = 'P0001'; end if;
  update public.next_steps set done_at = now(), done_by = auth.uid() where id = _step;
  perform public._log(s.request_id, 'sigue', 'Hecho: ' || s.what, true);
end $$;

create function public.set_profit_mode(_req uuid, _mode text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_operation(_req, array['direccion','finanzas','asesor']::public.staff_role[], true);
  if _mode is not null and _mode not in ('dentro_del_precio','servicio_aparte') then raise exception 'Elige cómo va la ganancia.' using errcode = '22023'; end if;
  insert into public.operation_terms(request_id, profit_mode, updated_by) values (_req, _mode, auth.uid())
  on conflict (request_id) do update set profit_mode = excluded.profit_mode, updated_by = excluded.updated_by, updated_at = now();
end $$;

create function public.add_cost(_req uuid, _concept text, _amount numeric, _currency text, _fx numeric default null,
                                _description text default null, _estimated boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare _id uuid;
begin
  perform public._require_operation(_req, array['direccion','finanzas','compras','asesor','sourcing']::public.staff_role[], true);
  if _concept is null or _concept not in ('producto','flete','impuestos','agente_aduanal','entrega','inspeccion','almacen','comision','otro') then
    raise exception 'Elige el concepto.' using errcode = '22023';
  end if;
  insert into public.operation_costs(request_id, concept, description, amount, currency, fx_rate, estimated, created_by)
  values (_req, _concept, public._text(_description, 'la descripción', 0, 200), public._money(_amount), _currency, public._fx(_currency, _fx),
          coalesce(_estimated, false), auth.uid())
  returning id into _id;
  return _id;
end $$;

create function public.void_cost(_cost uuid, _reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.operation_costs;
begin
  select * into c from public.operation_costs where id = _cost;
  if not found then raise exception 'Costo no encontrado.' using errcode = 'P0002'; end if;
  perform public._require_operation(c.request_id, array['direccion','finanzas','compras','asesor','sourcing']::public.staff_role[], true);
  if c.voided_at is not null then raise exception 'Ese costo ya estaba anulado.' using errcode = 'P0001'; end if;
  update public.operation_costs set voided_at = now(), voided_by = auth.uid(), void_reason = public._text(_reason, 'el motivo', 3, 200)
  where id = _cost;
end $$;

-- Orden de compra: se coloca o se corrige mientras ningún pago a la fábrica esté pagado.
create function public.save_purchase_order(_req uuid, _supplier uuid, _amount numeric, _currency text, _fx numeric,
                                           _placed_on date, _ready_on date default null, _notes text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.requests; _id uuid; _demo boolean := public._caller_demo();
begin
  perform public._require_operation(_req, array['direccion','compras']::public.staff_role[], true);
  select * into r from public.requests where id = _req for update;
  if r.status <> 'alcance_definido' or public._stage_n(r.stage) < public._stage_n('pago') then
    raise exception 'La compra a la fábrica empieza cuando el cliente aprobó la cotización.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.suppliers s where s.id = _supplier and s.is_demo = _demo and s.active) then
    raise exception 'Elige una fábrica del directorio.' using errcode = '22023';
  end if;
  if _placed_on is null or _placed_on > public._today_mx() then raise exception 'La fecha de la orden tiene que ser de hoy o antes.' using errcode = '23514'; end if;
  if exists (select 1 from public.supplier_payments p where p.request_id = _req and p.paid_on is not null) then
    raise exception 'Ya hay pagos a la fábrica: la orden ya no cambia.' using errcode = 'P0001';
  end if;
  insert into public.purchase_orders(request_id, supplier_id, amount, currency, fx_rate, placed_on, ready_on, notes, created_by)
  values (_req, _supplier, public._money(_amount), _currency, public._fx(_currency, _fx), _placed_on, _ready_on,
          public._text(_notes, 'las notas', 0, 1000), auth.uid())
  on conflict (request_id) do update set supplier_id = excluded.supplier_id, amount = excluded.amount, currency = excluded.currency,
    fx_rate = excluded.fx_rate, placed_on = excluded.placed_on, ready_on = excluded.ready_on, notes = excluded.notes,
    -- Guardarla otra vez después de cancelarla la vuelve a colocar; si seguía viva, conserva su estado.
    status = case when public.purchase_orders.status = 'cancelada' then 'colocada' else public.purchase_orders.status end,
    updated_at = now()
  returning id into _id;
  perform public._log(_req, 'compra', 'Orden de compra a la fábrica', true);
  return _id;
end $$;

create function public.set_purchase_status(_req uuid, _status text, _ready_on date default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_operation(_req, array['direccion','compras']::public.staff_role[], true);
  if _status is null or _status not in ('colocada','en_produccion','lista','cancelada') then raise exception 'Elige el estado.' using errcode = '22023'; end if;
  update public.purchase_orders set status = _status, ready_on = coalesce(_ready_on, ready_on), updated_at = now() where request_id = _req;
  if not found then raise exception 'Primero coloca la orden de compra.' using errcode = 'P0001'; end if;
end $$;

create function public.add_supplier_payment(_req uuid, _label text, _amount numeric, _currency text, _fx numeric,
                                            _due_on date default null, _after_quality boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare _po uuid; _id uuid;
begin
  perform public._require_operation(_req, array['direccion','compras','finanzas']::public.staff_role[], true);
  select id into _po from public.purchase_orders where request_id = _req and status <> 'cancelada';
  if _po is null and exists (select 1 from public.purchase_orders where request_id = _req) then
    raise exception 'La orden de compra está cancelada: cámbiale el estado para programar pagos.' using errcode = 'P0001';
  end if;
  if _po is null then raise exception 'Primero coloca la orden de compra.' using errcode = 'P0001'; end if;
  insert into public.supplier_payments(request_id, purchase_order_id, label, amount, currency, fx_rate, due_on, after_quality, created_by)
  values (_req, _po, public._text(_label, 'el nombre del pago', 2, 80), public._money(_amount), _currency, public._fx(_currency, _fx),
          _due_on, coalesce(_after_quality, false), auth.uid())
  returning id into _id;
  return _id;
end $$;

-- Registrar que ya se pagó a la fábrica. No mueve dinero: lo anota quien pagó (finanzas o dirección).
create function public.mark_supplier_paid(_payment uuid, _paid_on date, _reference text) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.supplier_payments;
begin
  select * into p from public.supplier_payments where id = _payment for update;
  if not found then raise exception 'Pago no encontrado.' using errcode = 'P0002'; end if;
  perform public._require_operation(p.request_id, array['direccion','finanzas']::public.staff_role[], true);
  if p.voided_at is not null then raise exception 'Ese pago está anulado.' using errcode = 'P0001'; end if;
  if p.paid_on is not null then raise exception 'Ese pago ya estaba registrado.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.purchase_orders po where po.id = p.purchase_order_id and po.status = 'cancelada') then
    raise exception 'La orden de compra está cancelada: este pago ya no se hace.' using errcode = 'P0001';
  end if;
  if _paid_on is null or _paid_on > public._today_mx() then raise exception 'La fecha del pago tiene que ser de hoy o antes.' using errcode = '23514'; end if;
  if p.after_quality and coalesce((
    select i.result from public.inspections i where i.request_id = p.request_id
    order by i.scheduled_on desc, i.created_at desc limit 1), 'ninguna') not in ('aprobada','con_notas') then
    raise exception 'Este pago va después de calidad, y la revisión todavía no está aprobada.' using errcode = 'P0001';
  end if;
  update public.supplier_payments set paid_on = _paid_on, paid_by = auth.uid(), reference = public._text(_reference, 'la referencia', 0, 120)
  where id = _payment;
  perform public._log(p.request_id, 'pago_fabrica', 'Pago a la fábrica registrado: ' || p.label, true);
end $$;

create function public.void_supplier_payment(_payment uuid, _reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.supplier_payments;
begin
  select * into p from public.supplier_payments where id = _payment for update;
  if not found then raise exception 'Pago no encontrado.' using errcode = 'P0002'; end if;
  perform public._require_operation(p.request_id, array['direccion','finanzas']::public.staff_role[], true);
  if p.paid_on is not null then raise exception 'Un pago ya hecho no se anula.' using errcode = 'P0001'; end if;
  if p.voided_at is not null then raise exception 'Ese pago ya estaba anulado.' using errcode = 'P0001'; end if;
  update public.supplier_payments set voided_at = now(), voided_by = auth.uid(), void_reason = public._text(_reason, 'el motivo', 3, 200)
  where id = _payment;
end $$;

-- Calidad: programar y cerrar.
create function public.schedule_inspection(_req uuid, _scheduled_on date, _specialist uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _id uuid;
begin
  perform public._require_operation(_req, array['direccion','compras','logistica']::public.staff_role[]);
  if _scheduled_on is null then raise exception 'Elige la fecha de la revisión.' using errcode = '23514'; end if;
  if _specialist is not null and not exists (select 1 from public.specialists s where s.id = _specialist and s.is_demo = public._caller_demo()) then
    raise exception 'Elige un especialista del directorio.' using errcode = '22023';
  end if;
  if exists (select 1 from public.inspections i where i.request_id = _req and i.result = 'programada') then
    raise exception 'Ya hay una revisión programada; ciérrala primero.' using errcode = 'P0001';
  end if;
  insert into public.inspections(request_id, specialist_id, scheduled_on, created_by) values (_req, _specialist, _scheduled_on, auth.uid())
  returning id into _id;
  perform public._log(_req, 'calidad', 'Revisión de calidad programada', true);
  return _id;
end $$;

create function public.close_inspection(_inspection uuid, _result text, _done_on date, _note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare i public.inspections;
begin
  select * into i from public.inspections where id = _inspection for update;
  if not found then raise exception 'Revisión no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_operation(i.request_id, array['direccion','compras','logistica']::public.staff_role[]);
  if i.result <> 'programada' then raise exception 'Esa revisión ya estaba cerrada.' using errcode = 'P0001'; end if;
  if _result is null or _result not in ('aprobada','con_notas','rechazada') then raise exception 'Elige el resultado.' using errcode = '22023'; end if;
  if _done_on is null or _done_on > public._today_mx() then raise exception 'La fecha tiene que ser de hoy o antes.' using errcode = '23514'; end if;
  if _result <> 'aprobada' and public._text(_note, 'qué se encontró', 3, 1000) is null then
    raise exception 'Escribe qué se encontró.' using errcode = '23514';
  end if;
  update public.inspections set result = _result, done_on = _done_on, note = public._text(_note, 'la nota', 0, 1000), updated_at = now()
  where id = _inspection;
  perform public._log(i.request_id, 'calidad', 'Calidad: ' || replace(_result, '_', ' '), true);
end $$;

-- Envío: se guarda completo cada vez (lo que no se sabe va vacío).
create function public.save_shipment(_req uuid, _mode text, _reference text default null, _origin text default null, _dest_port text default null,
                                     _departed_on date default null, _eta date default null, _arrived_on date default null,
                                     _forwarder uuid default null, _customs_agent uuid default null, _customs_missing text default null,
                                     _released_on date default null)
returns void language plpgsql security definer set search_path = '' as $$
declare _demo boolean := public._caller_demo(); _hoy date := public._today_mx();
begin
  perform public._require_operation(_req, array['direccion','logistica','compras']::public.staff_role[]);
  if _mode is null or _mode not in ('maritimo','aereo','terrestre') then raise exception 'Elige cómo viaja.' using errcode = '22023'; end if;
  if _departed_on > _hoy or _arrived_on > _hoy or _released_on > _hoy then
    raise exception 'Salida, llegada y liberación son fechas de hoy o antes.' using errcode = '23514';
  end if;
  if (_forwarder is not null and not exists (select 1 from public.specialists s where s.id = _forwarder and s.is_demo = _demo))
     or (_customs_agent is not null and not exists (select 1 from public.specialists s where s.id = _customs_agent and s.is_demo = _demo)) then
    raise exception 'Elige especialistas del directorio.' using errcode = '22023';
  end if;
  insert into public.shipments(request_id, mode, forwarder_id, customs_agent_id, reference, origin_place, dest_port, departed_on, eta,
                               arrived_on, customs_missing, released_on, updated_by)
  values (_req, _mode, _forwarder, _customs_agent, public._text(_reference, 'la referencia', 0, 120), public._text(_origin, 'el origen', 0, 80),
          public._text(_dest_port, 'el puerto', 0, 80), _departed_on, _eta, _arrived_on, public._text(_customs_missing, 'lo que falta', 0, 300),
          _released_on, auth.uid())
  on conflict (request_id) do update set mode = excluded.mode, forwarder_id = excluded.forwarder_id, customs_agent_id = excluded.customs_agent_id,
    reference = excluded.reference, origin_place = excluded.origin_place, dest_port = excluded.dest_port, departed_on = excluded.departed_on,
    eta = excluded.eta, arrived_on = excluded.arrived_on, customs_missing = excluded.customs_missing, released_on = excluded.released_on,
    updated_by = excluded.updated_by, updated_at = now();
  perform public._log(_req, 'envio', 'Datos del envío actualizados', true);
end $$;

create function public.save_warehouse(_req uuid, _warehouse text, _received_on date default null, _packages int default null,
                                      _note text default null, _delivery_on date default null, _delivered_on date default null,
                                      _received_by text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare _hoy date := public._today_mx();
begin
  perform public._require_operation(_req, array['direccion','almacen','logistica']::public.staff_role[]);
  if _received_on > _hoy or _delivered_on > _hoy then raise exception 'Entrada y entrega son fechas de hoy o antes.' using errcode = '23514'; end if;
  if _delivered_on is not null and public._text(_received_by, 'quién recibió', 2, 120) is null then
    raise exception 'Escribe quién recibió.' using errcode = '23514';
  end if;
  insert into public.warehouse_entries(request_id, warehouse, received_on, packages, note, delivery_on, delivered_on, received_by_name, updated_by)
  values (_req, public._text(_warehouse, 'la bodega', 2, 120), _received_on, _packages, public._text(_note, 'la nota', 0, 1000), _delivery_on,
          _delivered_on, public._text(_received_by, 'quién recibió', 0, 120), auth.uid())
  on conflict (request_id) do update set warehouse = excluded.warehouse, received_on = excluded.received_on, packages = excluded.packages,
    note = excluded.note, delivery_on = excluded.delivery_on, delivered_on = excluded.delivered_on,
    received_by_name = excluded.received_by_name, updated_by = excluded.updated_by, updated_at = now();
  perform public._log(_req, 'almacen', 'Almacén y entrega actualizados', true);
end $$;

-- ───────────────────────── tablero ─────────────────────────
-- Una fila por operación que le toca a quien llama, solo del mismo lado (real o de prueba).
-- Los montos salen vacíos para quien no ve dinero.
create function public.ops_board()
returns table (
  request_id uuid, code text, title text, org_name text, is_demo boolean, status text, stage text, origin_country text,
  advisor_name text, submitted_at timestamptz, updated_at timestamptz, sees_money boolean,
  price_mxn numeric, cost_mxn numeric, cost_estimated boolean, profit_mode text,
  collected_mxn numeric, in_review_mxn numeric, due_now_mxn numeric, due_later_mxn numeric,
  supplier_total_mxn numeric, supplier_paid_mxn numeric, supplier_due_mxn numeric, supplier_next_due date,
  supplier_name text, po_status text, ready_on date,
  next_id uuid, next_what text, next_owner_role text, next_owner_name text, next_due date,
  inspection_result text, inspection_on date,
  ship_mode text, departed_on date, eta date, arrived_on date, released_on date, customs_missing text, dest_port text,
  warehouse text, received_on date, delivery_on date, delivered_on date)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare _demo boolean := public._caller_demo();
begin
  perform public._require_staff(null);
  return query
  with ops as (
    select r.*, o.name as org_name, o.is_demo as org_demo, public.staff_money_on(r.id) as money
    from public.requests r join public.organizations o on o.id = r.org_id
    where r.status not in ('borrador','cancelada') and o.is_demo = _demo and public.staff_on_operation(r.id)
  ), q as (
    select distinct on (qq.request_id) qq.request_id, qq.id, qq.total_mxn from public.quotes qq
    where qq.status = 'aprobada' and qq.request_id in (select id from ops) order by qq.request_id, qq.version desc
  ), inst as (
    select i.request_id, i.amount_mxn,
           coalesce((select sum(p.confirmed_mxn) from public.payments p where p.installment_id = i.id and p.status = 'confirmado'), 0) as paid,
           coalesce((select sum(p.amount_mxn) from public.payments p where p.installment_id = i.id and p.status = 'en_revision'), 0) as review,
           public._installment_open(i.id) as open
    from public.installments i join q on q.id = i.quote_id
  ), cobro as (
    select request_id, sum(paid) as paid, sum(review) as review,
           sum(case when open then greatest(amount_mxn - paid, 0) else 0 end) as due_now,
           sum(case when not open then greatest(amount_mxn - paid, 0) else 0 end) as due_later
    from inst group by request_id
  ), costo as (
    select c.request_id, sum(c.amount_mxn) as total, bool_or(c.estimated) as est from public.operation_costs c
    where c.voided_at is null and c.request_id in (select id from ops) group by c.request_id
  ), fab as (
    select sp.request_id, sum(sp.amount_mxn) as total, sum(sp.amount_mxn) filter (where sp.paid_on is not null) as paid,
           min(sp.due_on) filter (where sp.paid_on is null) as next_due
    from public.supplier_payments sp join public.purchase_orders po on po.id = sp.purchase_order_id
    -- Lo ya pagado cuenta siempre; lo pendiente, solo si la orden sigue viva.
    where sp.voided_at is null and (sp.paid_on is not null or po.status <> 'cancelada') and sp.request_id in (select id from ops)
    group by sp.request_id
  ), sig as (
    select distinct on (n.request_id) n.* from public.next_steps n where n.done_at is null and n.request_id in (select id from ops)
    order by n.request_id, n.due_on, n.created_at
  ), cal as (
    select distinct on (i.request_id) i.request_id, i.result, coalesce(i.done_on, i.scheduled_on) as d from public.inspections i
    where i.request_id in (select id from ops) order by i.request_id, i.scheduled_on desc, i.created_at desc
  )
  select ops.id, ops.code, ops.title, ops.org_name, ops.org_demo, ops.status::text, ops.stage, ops.origin_country,
         ap.full_name, ops.submitted_at, ops.updated_at, ops.money,
         case when ops.money then q.total_mxn end,
         case when ops.money then coalesce(costo.total, 0) end,
         case when ops.money then coalesce(costo.est, false) end,
         case when ops.money then t.profit_mode end,
         case when ops.money then coalesce(cobro.paid, 0) end,
         case when ops.money then coalesce(cobro.review, 0) end,
         case when ops.money then coalesce(cobro.due_now, 0) end,
         case when ops.money then coalesce(cobro.due_later, 0) end,
         case when ops.money then coalesce(fab.total, 0) end,
         case when ops.money then coalesce(fab.paid, 0) end,
         case when ops.money then coalesce(fab.total, 0) - coalesce(fab.paid, 0) end,
         case when ops.money then fab.next_due end,
         case when ops.money then s.name end, po.status, po.ready_on,
         sig.id, sig.what, sig.owner_role::text, op.full_name, sig.due_on,
         cal.result, cal.d,
         sh.mode, sh.departed_on, sh.eta, sh.arrived_on, sh.released_on, sh.customs_missing, sh.dest_port,
         w.warehouse, w.received_on, w.delivery_on, w.delivered_on
  from ops
  left join public.profiles ap on ap.id = ops.advisor_id
  left join q on q.request_id = ops.id
  left join cobro on cobro.request_id = ops.id
  left join costo on costo.request_id = ops.id
  left join fab on fab.request_id = ops.id
  left join public.operation_terms t on t.request_id = ops.id
  left join public.purchase_orders po on po.request_id = ops.id
  left join public.suppliers s on s.id = po.supplier_id
  left join sig on sig.request_id = ops.id
  left join public.profiles op on op.id = sig.owner_id
  left join cal on cal.request_id = ops.id
  left join public.shipments sh on sh.request_id = ops.id
  left join public.warehouse_entries w on w.request_id = ops.id
  order by ops.updated_at desc
  limit 500;
end $$;

-- Todo de una operación, para su pantalla. Sin montos para quien no ve dinero.
create function public.op_detail(_req uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare _money boolean; _out jsonb; _q uuid;
begin
  perform public._require_operation(_req, null);
  _money := public.staff_money_on(_req);
  select id into _q from public.quotes where request_id = _req and status = 'aprobada' order by version desc limit 1;
  select jsonb_build_object(
    'sees_money', _money,
    'terms', case when _money then (select to_jsonb(t) - 'updated_by' from public.operation_terms t where t.request_id = _req) end,
    'price_mxn', case when _money then (select total_mxn from public.quotes where id = _q) end,
    'costs', case when _money then coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from public.operation_costs c where c.request_id = _req), '[]') end,
    'installments', case when _money then coalesce((select jsonb_agg(jsonb_build_object(
        'id', i.id, 'position', i.position, 'label', i.label, 'amount_mxn', i.amount_mxn, 'open', public._installment_open(i.id),
        'paid_mxn', coalesce((select sum(p.confirmed_mxn) from public.payments p where p.installment_id = i.id and p.status = 'confirmado'), 0),
        'review_mxn', coalesce((select sum(p.amount_mxn) from public.payments p where p.installment_id = i.id and p.status = 'en_revision'), 0),
        'last_paid_on', (select max(p.reviewed_at) from public.payments p where p.installment_id = i.id and p.status = 'confirmado'))
        order by i.position) from public.installments i where i.quote_id = _q), '[]') end,
    'purchase_order', case when _money then (select to_jsonb(po) || jsonb_build_object('supplier', to_jsonb(s))
        from public.purchase_orders po join public.suppliers s on s.id = po.supplier_id where po.request_id = _req) end,
    'supplier_payments', case when _money then coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at) from public.supplier_payments p where p.request_id = _req), '[]') end,
    'inspections', coalesce((select jsonb_agg(to_jsonb(i) || jsonb_build_object('specialist', (select s.name from public.specialists s where s.id = i.specialist_id))
        order by i.scheduled_on desc, i.created_at desc) from public.inspections i where i.request_id = _req), '[]'),
    'shipment', (select to_jsonb(sh) || jsonb_build_object(
        'forwarder', (select s.name from public.specialists s where s.id = sh.forwarder_id),
        'customs_agent', (select s.name from public.specialists s where s.id = sh.customs_agent_id))
        from public.shipments sh where sh.request_id = _req),
    'warehouse', (select to_jsonb(w) from public.warehouse_entries w where w.request_id = _req),
    'next_steps', coalesce((select jsonb_agg(to_jsonb(n) || jsonb_build_object('owner_name', (select p.full_name from public.profiles p where p.id = n.owner_id))
        order by n.created_at desc) from (select * from public.next_steps where request_id = _req order by created_at desc limit 20) n), '[]'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('at', e.created_at, 'kind', e.kind, 'message', e.message, 'internal', e.internal,
        'actor', (select p.full_name from public.profiles p where p.id = e.actor_id)) order by e.created_at desc)
        from (select * from public.request_events where request_id = _req order by created_at desc limit 40) e), '[]')
  ) into _out;
  return _out;
end $$;

-- Equipo del mismo lado (real o de prueba) con cuántos pendientes tiene cada papel.
create function public.team_board()
returns table (user_id uuid, full_name text, roles text[], open_steps bigint, overdue_steps bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare _demo boolean := public._caller_demo(); _hoy date := public._today_mx();
begin
  perform public._require_staff(null);
  return query
  select p.id, p.full_name, array_agg(distinct s.role::text order by s.role::text),
         (select count(*) from public.next_steps n join public.requests r on r.id = n.request_id join public.organizations o on o.id = r.org_id
           where n.done_at is null and o.is_demo = _demo and (n.owner_id = p.id or (n.owner_id is null and n.owner_role = any(array_agg(s.role))))),
         (select count(*) from public.next_steps n join public.requests r on r.id = n.request_id join public.organizations o on o.id = r.org_id
           where n.done_at is null and n.due_on < _hoy and o.is_demo = _demo and (n.owner_id = p.id or (n.owner_id is null and n.owner_role = any(array_agg(s.role)))))
  from public.staff_roles s join public.profiles p on p.id = s.user_id
  where s.active and p.is_demo = _demo
  group by p.id, p.full_name
  order by p.full_name;
end $$;

-- Bitácora de las operaciones que le tocan a quien llama, del mismo lado.
create function public.ops_log(_limit int default 80)
returns table (at timestamptz, code text, title text, kind text, message text, internal boolean, actor text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare _demo boolean := public._caller_demo();
begin
  perform public._require_staff(null);
  return query
  select e.created_at, r.code, r.title, e.kind, e.message, e.internal, p.full_name
  from public.request_events e join public.requests r on r.id = e.request_id join public.organizations o on o.id = r.org_id
  left join public.profiles p on p.id = e.actor_id
  where o.is_demo = _demo and public.staff_on_operation(r.id)
  order by e.created_at desc
  limit least(greatest(coalesce(_limit, 80), 1), 200);
end $$;

-- ───────────────────────── permisos de las funciones ─────────────────────────
do $$
declare f text;
begin
  foreach f in array array[
    'staff_on_operation(uuid)', 'staff_money_on(uuid)',
    'save_supplier(uuid, text, text, text, text, text, text, boolean)',
    'save_specialist(uuid, text, text, text, text, text, boolean)',
    'set_next_step(uuid, text, public.staff_role, date, uuid)', 'done_next_step(uuid)', 'set_profit_mode(uuid, text)',
    'add_cost(uuid, text, numeric, text, numeric, text, boolean)', 'void_cost(uuid, text)',
    'save_purchase_order(uuid, uuid, numeric, text, numeric, date, date, text)', 'set_purchase_status(uuid, text, date)',
    'add_supplier_payment(uuid, text, numeric, text, numeric, date, boolean)', 'mark_supplier_paid(uuid, date, text)',
    'void_supplier_payment(uuid, text)', 'schedule_inspection(uuid, date, uuid)', 'close_inspection(uuid, text, date, text)',
    'save_shipment(uuid, text, text, text, text, date, date, date, uuid, uuid, text, date)',
    'save_warehouse(uuid, text, date, int, text, date, date, text)',
    'ops_board()', 'op_detail(uuid)', 'team_board()', 'ops_log(int)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  -- Las reglas de lectura preguntan si quien llama es de prueba: lo puede preguntar cualquiera con sesión, nunca sin sesión.
  foreach f in array array['_caller_demo()', '_demo_ok(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['_require_operation(uuid, public.staff_role[], boolean)',
                           '_fx(text, numeric)', '_money(numeric)', '_text(text, text, int, int)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

commit;
