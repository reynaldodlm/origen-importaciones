-- REVERSA de supabase/propuestas/20261229_avance_abre_pago.sql. Deja add_tracking y report_payment como estaban.
-- Borra la columna opens_installment (qué pago abrió cada avance) y los avisos 'pago_toca'. Los avances y pagos se quedan.
begin;
drop function if exists public.add_tracking(uuid, text, date, text, text, uuid, bigint, uuid, boolean);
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
revoke all on function public.add_tracking(uuid, text, date, text, text, uuid, bigint) from public, anon;
grant execute on function public.add_tracking(uuid, text, date, text, text, uuid, bigint) to authenticated;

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

drop function if exists public._installment_open(uuid);
delete from public.notices where kind = 'pago_toca';
alter table public.notices drop constraint notices_kind_check;
alter table public.notices add constraint notices_kind_check
  check (kind in ('cotizacion_enviada','cotizacion_aprobada','cambio_pedido','pago_por_revisar','pago_confirmado','pago_rechazado','avance'));
drop index if exists public.tracking_opens_idx;
alter table public.tracking_events drop column if exists opens_installment;
commit;
