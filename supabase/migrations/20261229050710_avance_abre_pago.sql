-- Aplicada en la base real el 2026-12-29 05:07 UTC con el sí de Rey (04:47 UTC «Sí, aplícalo»), versión 20261229050710.
-- Antes estaba en supabase/propuestas/ (commit 6193792); el cuerpo no cambió. Probada con supabase/tests/local/avance_pago.sql.
-- Reversa: supabase/reversas/avance_abre_pago.sql
--
-- Qué cambia:
-- 1. tracking_events gana opens_installment (vacía en todo lo que ya existe).
-- 2. add_tracking queda como UNA sola función con dos parámetros opcionales al final (_opens, _close_opened).
--    La firma anterior de 7 se borra para no dejar dos; quien la llama con nombres o con 4-7 valores sigue igual.
-- 3. report_payment (existente) agrega una regla: después del anticipo, solo se reporta un pago que un avance vigente abrió.
-- 4. notices acepta el aviso 'pago_toca'.
-- 5. Función interna _installment_open: nadie la llama desde fuera.
-- 6. add_tracking (existente) solo corrige el avance vigente: un avance ya corregido no se corrige otra vez.
begin;

-- Antes de cambiar la regla: si ya hay un comprobante de un pago posterior al anticipo, la propuesta se detiene.
do $pre$ begin
  if exists (select 1 from public.payments p join public.installments i on i.id = p.installment_id where i.position > 1) then
    raise exception 'Ya hay comprobantes de pagos posteriores al anticipo: revisar a mano antes de aplicar.';
  end if;
end $pre$;

alter table public.tracking_events add column opens_installment uuid references public.installments(id);
create index tracking_opens_idx on public.tracking_events(opens_installment);

alter table public.notices drop constraint notices_kind_check;
alter table public.notices add constraint notices_kind_check
  check (kind in ('cotizacion_enviada','cotizacion_aprobada','cambio_pedido','pago_por_revisar','pago_confirmado','pago_rechazado','avance','pago_toca'));

-- Un pago está abierto si es el primero de su cotización o si un avance que nadie corrigió lo abrió.
create function public._installment_open(_installment uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.installments i where i.id = _installment and i.position = 1)
      or exists (select 1 from public.tracking_events e where e.opens_installment = _installment
                   and not exists (select 1 from public.tracking_events c where c.corrects = e.id));
$$;

create or replace function public.report_payment(_installment uuid, _amount numeric, _receipt uuid) returns uuid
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
  -- Nuevo: después del anticipo, un pago se reporta solo cuando un avance vigente lo abrió.
  if not public._installment_open(_installment) then
    raise exception 'Este pago todavía no toca. Tu asesor te avisa cuando toque.' using errcode = 'P0001';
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

drop function public.add_tracking(uuid, text, date, text, text, uuid, bigint);
create function public.add_tracking(_req uuid, _stage text, _on date, _place text, _note text default null, _attachment uuid default null, _corrects bigint default null,
                                     _opens uuid default null, _close_opened boolean default false)
returns bigint language plpgsql security definer set search_path = '' as $$
declare r public.requests; _id bigint; _from int; _to int; _first uuid; _prev uuid; _final uuid; _inst public.installments;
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
  -- Nuevo: qué pago abre este avance. Una corrección mantiene el pago que abrió el avance corregido;
  -- solo dirección lo cierra, y nunca si el cliente ya subió un comprobante que sigue en revisión o se confirmó.
  -- Solo se corrige el avance vigente: así un pago no se abre ni se cierra dos veces por caminos distintos.
  if _corrects is not null then
    if exists (select 1 from public.tracking_events c where c.corrects = _corrects) then
      raise exception 'Ese avance ya se corrigió; corrige el más reciente.' using errcode = 'P0001';
    end if;
    select e.opens_installment into _prev from public.tracking_events e where e.id = _corrects;
  end if;
  if coalesce(_close_opened, false) then
    if _corrects is null then raise exception 'Para cerrar un pago, corrige el avance que lo abrió.' using errcode = 'P0001'; end if;
    if _prev is null then raise exception 'Ese avance no abrió ningún pago.' using errcode = 'P0001'; end if;
    if _opens is not null then raise exception 'Elige abrir otro pago o cerrar este, no las dos.' using errcode = '22023'; end if;
    if not public.has_staff_role(array['direccion']::public.staff_role[]) then
      raise exception 'Solo dirección cierra un pago que ya se abrió.' using errcode = '42501';
    end if;
    if exists (select 1 from public.payments p where p.installment_id = _prev and p.status in ('en_revision','confirmado')) then
      raise exception 'El cliente ya subió su comprobante de ese pago; el pago se queda abierto.' using errcode = 'P0001';
    end if;
    _final := null;
  elsif _prev is not null then
    if _opens is not null and _opens <> _prev then raise exception 'La corrección mantiene el pago que abrió ese avance.' using errcode = 'P0001'; end if;
    _final := _prev;
  elsif _opens is not null then
    select i.* into _inst from public.installments i join public.quotes q on q.id = i.quote_id
     where i.id = _opens and i.request_id = _req and q.status = 'aprobada';
    if not found then raise exception 'Ese pago no es de la cotización aprobada de esta importación.' using errcode = '22023'; end if;
    if _inst.position = 1 then raise exception 'El anticipo ya está abierto desde que se aprobó la cotización.' using errcode = 'P0001'; end if;
    if public._installment_open(_opens) then raise exception 'Ese pago ya está abierto.' using errcode = 'P0001'; end if;
    if public.installment_paid(_opens) >= _inst.amount_mxn then raise exception 'Ese pago ya está cubierto.' using errcode = 'P0001'; end if;
    if exists (select 1 from public.installments i where i.quote_id = _inst.quote_id and i.position < _inst.position and not public._installment_open(i.id)) then
      raise exception 'Los pagos se abren en orden.' using errcode = 'P0001';
    end if;
    _final := _opens;
  end if;
  insert into public.tracking_events(request_id, stage, happened_on, place, note, attachment_id, corrects, opens_installment, created_by)
  values (_req, _stage, _on, trim(_place), nullif(trim(coalesce(_note, '')), ''), _attachment, _corrects, _final, auth.uid()) returning id into _id;
  perform public._set_stage(_req, _stage, case _stage when 'en_fabrica' then 'Tu pedido está en fábrica' when 'en_camino' then 'Tu pedido va en camino'
                                          when 'aduana' then 'Tu pedido llegó a la aduana' else 'Tu pedido se entregó' end);
  perform public._notify(_req, 'avance', 'avance:' || _id, true);
  if _final is not null and _prev is null then
    perform public._log(_req, 'pago_toca', (select 'Ya toca tu pago ' || position || ': ' || label || '. Súbelo en Tus pagos.' from public.installments where id = _final));
    perform public._notify(_req, 'pago_toca', 'toca:' || _id, true);
  elsif coalesce(_close_opened, false) then
    perform public._log(_req, 'pago_toca', (select 'Tu pago ' || position || ' (' || label || ') todavía no toca. Tu asesor te explica en el avance.' from public.installments where id = _prev));
  end if;
  return _id;
end $$;

revoke all on function public._installment_open(uuid) from public, anon, authenticated;
revoke all on function public.add_tracking(uuid, text, date, text, text, uuid, bigint, uuid, boolean) from public, anon;
grant execute on function public.add_tracking(uuid, text, date, text, text, uuid, bigint, uuid, boolean) to authenticated;
-- report_payment conserva sus permisos: create or replace no los cambia.
commit;
