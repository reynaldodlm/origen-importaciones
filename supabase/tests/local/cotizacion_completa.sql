-- Pruebas de supabase/propuestas/20261229_cotizacion_completa.sql: una cotización no sale sin IVA elegido
-- ni sin confirmar lo que no incluye. Solo en una base local de pruebas. Todo se deshace al final.
\ir ayudas.sql

begin;
do $$
declare
  rase uuid := gen_random_uuid(); rcli uuid := gen_random_uuid(); otro uuid := gen_random_uuid();
  rorg uuid; req uuid; q uuid; q2 uuid;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  solo_producto text := '[{"concept":"producto","description":"2,000 piezas","amount":"50000","currency":"MXN"},{"concept":"impuestos","description":"Pendiente","amount":"0","currency":"MXN"}]';
  completa text := '[{"concept":"producto","description":"2,000 piezas","amount":"50000","currency":"MXN"},{"concept":"flete","description":"Marítimo","amount":"20000","currency":"MXN"},{"concept":"impuestos","description":"IGI","amount":"5000","currency":"MXN"},{"concept":"aduana","description":"Agente","amount":"4000","currency":"MXN"},{"concept":"entrega","description":"A Guadalajara","amount":"1000","currency":"MXN"}]';
  p50 text := '[{"label":"Todo","amount_mxn":"50000.00"}]';
  p80 text := '[{"label":"Todo","amount_mxn":"80000.00"}]';
begin
  insert into auth.users(id, email, raw_app_meta_data, raw_user_meta_data) values
    (rase, 'ase@real.test', '{"skip_org":true}', '{"full_name":"Asesor real"}'),
    (otro, 'otro@real.test', '{"skip_org":true}', '{"full_name":"Otra persona"}'),
    (rcli, 'cli@real.test', '{}', '{"full_name":"Clienta real","org_name":"Tienda Real"}');
  insert into public.staff_roles(user_id, role) values (rase, 'asesor');
  select org_id into rorg from public.memberships where user_id = rcli;
  insert into public.requests(org_id, created_by, status, stage, entry_kind, title, origin_country, submitted_at, scope_version, scope_defined_at)
    values (rorg, rcli, 'alcance_definido', 'alcance', 'se_que_quiero', 'Termos reales', 'CN', now(), 1, now()) returning id into req;
  perform pg_temp.prueba('El asesor guarda un borrador con solo producto (impuestos en cero)', rase,
    format('select public.add_supplier_option(%L, ''Fábrica A'', 25, ''MXN'', null, 30, null); select public.save_quote_draft(%L, %L, %L, null, null, null, %L, null)',
      req, req, solo_producto, p50, hoy + 5));
  select id into q from public.quotes where request_id = req;

  perform pg_temp.ve('Le faltan flete, impuestos (en cero cuenta como falta), aduana y entrega', rase,
    format('select (public.quote_missing(%L) = array[''flete'',''impuestos'',''aduana'',''entrega''])::int', q), 1);
  perform pg_temp.prueba('Sin elegir IVA no se envía', rase, format('select public.send_quote(%L, public.quote_missing(%L))', q, q), 'IVA incluido o más IVA');
  perform pg_temp.prueba('La clienta no guarda el IVA', rcli, format('select public.save_quote_terms(%L, ''incluido'', ''{}'')', q), 'Solo el equipo|no está asignada|Tu rol|permission');
  perform pg_temp.prueba('Sin sesión tampoco', '00000000-0000-0000-0000-000000000000', format('select public.save_quote_terms(%L, ''incluido'', ''{}'')', q), 'permission denied');
  perform pg_temp.prueba('Un IVA inventado no entra', rase, format('select public.save_quote_terms(%L, ''exento'', ''{}'')', q), 'incluido o más IVA');
  perform pg_temp.prueba('Solo esos cuatro pueden no aplicar', rase, format('select public.save_quote_terms(%L, ''mas_iva'', ''{producto}'')', q), 'Solo flete');
  perform pg_temp.prueba('El asesor elige más IVA y marca que la entrega no aplica', rase, format('select public.save_quote_terms(%L, ''mas_iva'', ''{entrega}'')', q), null,
    format('(select iva = ''mas_iva'' and no_aplica = ''{entrega}'' from public.quotes where id = %L)', q));
  perform pg_temp.ve('Ya no cuenta la entrega como faltante', rase, format('select (public.quote_missing(%L) = array[''flete'',''impuestos'',''aduana''])::int', q), 1);
  perform pg_temp.prueba('Sin confirmar lo que no incluye no se envía', rase, format('select public.send_quote(%L)', q), 'confirma lo que no incluye: flete internacional, impuestos de importación, aduana');
  perform pg_temp.prueba('Confirmando solo una parte tampoco', rase, format('select public.send_quote(%L, ''{flete}'')', q), 'confirma lo que no incluye');
  perform pg_temp.prueba('Confirmando de más tampoco', rase, format('select public.send_quote(%L, ''{flete,impuestos,aduana,entrega}'')', q), 'confirma lo que no incluye');
  perform pg_temp.prueba('Guardar el borrador otra vez no borra el IVA', rase,
    format('select public.save_quote_draft(%L, %L, %L, null, null, null, %L, null)', req, solo_producto, p50, hoy + 5), null,
    format('(select iva = ''mas_iva'' from public.quotes where id = %L)', q));
  perform pg_temp.prueba('Confirmando exactamente lo que falta, en otro orden, se envía', rase, format('select public.send_quote(%L, ''{aduana,flete,impuestos}'')', q), null,
    format('(select status = ''enviada'' from public.quotes where id = %L)', q));
  perform pg_temp.prueba('Enviada, ya no cambia el IVA', rase, format('select public.save_quote_terms(%L, ''incluido'', ''{}'')', q), 'ya se envió');
  perform pg_temp.ve('La clienta lee lo que no incluye', rcli, format('select cardinality(public.quote_missing(%L))', q), 3);
  perform pg_temp.ve('Y lee el IVA', rcli, format('select count(*) from public.quotes where id = %L and iva = ''mas_iva''', q), 1);
  perform pg_temp.ve('Alguien de fuera no lee lo que falta', otro, format('select coalesce(cardinality(public.quote_missing(%L)), 0)', q), 0);

  -- Versión 2 completa: nada que confirmar.
  perform pg_temp.prueba('La versión 2 lleva todo', rase, format('select public.save_quote_draft(%L, %L, %L, null, null, null, %L, null)', req, completa, p80, hoy + 5));
  select id into q2 from public.quotes where request_id = req and status = 'borrador';
  perform pg_temp.ve('Completa no le falta nada', rase, format('select cardinality(public.quote_missing(%L))', q2), 0);
  perform pg_temp.prueba('Aún completa, sin IVA no sale', rase, format('select public.send_quote(%L)', q2), 'IVA incluido o más IVA');
  perform pg_temp.prueba('Con IVA incluido y nada que confirmar, sale', rase,
    format('select public.save_quote_terms(%L, ''incluido'', null); select public.send_quote(%L)', q2, q2), null,
    format('(select status = ''enviada'' and iva = ''incluido'' from public.quotes where id = %L) and (select status = ''sustituida'' from public.quotes where id = %L)', q2, q));
end $$;
\ir resultado.sql
