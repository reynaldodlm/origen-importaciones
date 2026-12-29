-- PROPUESTA. NO ESTÁ APLICADA EN NINGUNA BASE. Va después de las migraciones de supabase/migrations/.
-- No necesita las otras propuestas. Reversa: supabase/reversas/cotizacion_completa.sql.
--
-- Qué hace: que una cotización no salga sin decir qué incluye.
--   * Flete internacional, impuestos de importación, aduana y entrega en México son renglones que se esperan.
--     Si alguno falta (no está, o está en cero) y el equipo no marcó que no aplica, la cotización «no lo incluye».
--   * Para enviarla, el equipo confirma exactamente esa lista. Así lo que ve el cliente («No incluye: …») sale de los
--     renglones que faltan y no de que alguien se acuerde de escribirlo.
--   * El equipo elige «IVA incluido» o «más IVA». Sin elección no se envía. La regla fiscal la define el contador;
--     la base no calcula IVA.
--
-- Solo agrega. Las cotizaciones ya enviadas no cambian: se siguen leyendo, y quote_missing dice lo que les falta.
-- send_quote(uuid) se reemplaza por send_quote(uuid, text[] default null): las llamadas con un solo dato siguen
-- funcionando, pero ahora fallan si falta elegir el IVA o confirmar lo que no incluye.

alter table public.quotes
  add column iva text check (iva in ('incluido', 'mas_iva')),
  add column no_aplica text[] not null default '{}' check (no_aplica <@ array['flete', 'impuestos', 'aduana', 'entrega']::text[]);

-- Lo que la cotización no incluye, en orden fijo. La lee quien puede ver la cotización.
create function public.quote_missing(_quote uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(t.c order by t.o), '{}')
  from public.quotes q
  cross join unnest(array['flete', 'impuestos', 'aduana', 'entrega']::text[]) with ordinality as t(c, o)
  where q.id = _quote and public.can_see_quote(_quote)
    and not (t.c = any(q.no_aplica))
    and not exists (select 1 from public.quote_items i where i.quote_id = q.id and i.concept = t.c and i.amount > 0);
$$;

-- IVA y lo que no aplica, en el borrador. Mismo permiso que guardar el borrador.
create function public.save_quote_terms(_quote uuid, _iva text, _no_aplica text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare q public.quotes;
begin
  select * into q from public.quotes where id = _quote;
  if not found then raise exception 'Cotización no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_staff_on(q.request_id, array['direccion','asesor']::public.staff_role[]);
  select * into q from public.quotes where id = _quote for update;
  if q.status <> 'borrador' or q.sent_at is not null then raise exception 'Esta cotización ya se envió.' using errcode = 'P0001'; end if;
  if _iva is not null and _iva not in ('incluido', 'mas_iva') then raise exception 'El IVA va como incluido o más IVA.' using errcode = '22023'; end if;
  if not (coalesce(_no_aplica, '{}') <@ array['flete', 'impuestos', 'aduana', 'entrega']::text[]) then
    raise exception 'Solo flete, impuestos, aduana o entrega pueden marcarse como que no aplican.' using errcode = '22023';
  end if;
  update public.quotes set iva = _iva, no_aplica = (select coalesce(array_agg(distinct x order by x), '{}') from unnest(coalesce(_no_aplica, '{}')) x)
  where id = _quote;
end $$;

drop function public.send_quote(uuid);
create function public.send_quote(_quote uuid, _sin_incluir text[] default null) returns numeric
language plpgsql security definer set search_path = '' as $$
declare q public.quotes; r public.requests; _total numeric; _faltan text[]; _dicho text[];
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
  -- Nuevo: IVA elegido y lo que no incluye, confirmado tal cual.
  if q.iva is null then raise exception 'Elige si el total es con IVA incluido o más IVA.' using errcode = '23514'; end if;
  _faltan := public.quote_missing(_quote);
  select coalesce(array_agg(distinct x order by x), '{}') into _dicho from unnest(coalesce(_sin_incluir, '{}')) x;
  if (select coalesce(array_agg(x order by x), '{}') from unnest(_faltan) x) <> _dicho then
    raise exception 'Antes de enviar, confirma lo que no incluye: %.',
      coalesce(nullif(array_to_string(array(select case x when 'flete' then 'flete internacional' when 'impuestos' then 'impuestos de importación'
        when 'aduana' then 'aduana' else 'entrega en México' end from unnest(_faltan) x), ', '), ''), 'nada')
      using errcode = '23514';
  end if;
  update public.quotes set status = 'sustituida' where request_id = q.request_id and status in ('enviada','cambio_pedido');
  update public.quotes set status = 'enviada', total_mxn = _total, sent_by = auth.uid(), sent_at = now() where id = _quote;
  perform public._set_stage(q.request_id, 'cotizacion', 'Tu cotización está lista');
  perform public._log(q.request_id, 'cotizacion_enviada', 'Cotización versión ' || q.version || ' enviada');
  perform public._notify(q.request_id, 'cotizacion_enviada', 'cotizacion:' || _quote, true);
  return _total;
end $$;

do $$
declare f text;
begin
  foreach f in array array['quote_missing(uuid)', 'save_quote_terms(uuid, text, text[])', 'send_quote(uuid, text[])'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
