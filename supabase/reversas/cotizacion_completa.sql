-- Reversa de supabase/propuestas/20261229_cotizacion_completa.sql. Deja la base como estaba antes de aplicarla.
-- Las cotizaciones guardadas no se tocan; solo se pierden las dos columnas nuevas (IVA y lo que no aplica).
drop function public.send_quote(uuid, text[]);
drop function public.save_quote_terms(uuid, text, text[]);
drop function public.quote_missing(uuid);
alter table public.quotes drop column iva, drop column no_aplica;

-- send_quote como estaba en supabase/migrations/20261229011853_proveedores_cotizacion_pago.sql.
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
revoke all on function public.send_quote(uuid) from public, anon;
grant execute on function public.send_quote(uuid) to authenticated;
