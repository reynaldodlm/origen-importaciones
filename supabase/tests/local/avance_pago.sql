-- Pruebas de supabase/propuestas/20261229_avance_abre_pago.sql: un avance abre el siguiente pago.
-- Solo en una base local de pruebas (migraciones + datos demo + esta propuesta). Todo se deshace al final.
\ir ayudas.sql

begin;
do $$
declare
  anon uuid := '00000000-0000-0000-0000-000000000000';
  lucia uuid := 'd0000000-0000-4000-8000-000000000001'; oscar uuid := 'd0000000-0000-4000-8000-000000000002';
  marina uuid := 'd0000000-0000-4000-8000-000000000003'; daniel uuid := 'd0000000-0000-4000-8000-000000000004';
  paula uuid := 'd0000000-0000-4000-8000-000000000005';
  fin uuid := gen_random_uuid();
  ropa uuid; orgA uuid; q uuid; i1 uuid; i2 uuid; i3 uuid; p uuid; e_open bigint; e_corr bigint; e_x bigint;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  items text := '[{"concept":"producto","description":"500 kg de ropa","amount":"1000.55","currency":"USD"},{"concept":"flete","description":"Flete marítimo","amount":"5000","currency":"MXN","estimated":true}]';
  partes text := '[{"label":"Anticipo","amount_mxn":"10000.00"},{"label":"Pago 2","amount_mxn":"6755.09"},{"label":"Pago 3","amount_mxn":"6755.09"}]';
begin
  insert into auth.users(id, email, raw_app_meta_data, raw_user_meta_data)
    values (fin, 'finanzas@demo.origen.test', '{"skip_org":true}', '{"full_name":"finanzas"}');
  insert into public.staff_roles(user_id, role) values (fin, 'finanzas');
  select id, org_id into ropa, orgA from public.requests where title like 'Ropa%';

  -- Forma de la función
  insert into pg_temp.t(prueba, ok, detalle) select 'Queda una sola add_tracking', count(*) = 1, count(*) || ' funciones' from pg_proc where proname = 'add_tracking';
  insert into pg_temp.t(prueba, ok, detalle) select 'Con los mismos permisos: el equipo y clientes con sesión sí, sin sesión no',
    has_function_privilege('authenticated', 'public.add_tracking(uuid, text, date, text, text, uuid, bigint, uuid, boolean)', 'execute')
    and not has_function_privilege('anon', 'public.add_tracking(uuid, text, date, text, text, uuid, bigint, uuid, boolean)', 'execute'), '';
  insert into pg_temp.t(prueba, ok, detalle) select 'report_payment conserva sus permisos',
    has_function_privilege('authenticated', 'public.report_payment(uuid, numeric, uuid)', 'execute')
    and not has_function_privilege('anon', 'public.report_payment(uuid, numeric, uuid)', 'execute'), '';
  perform pg_temp.prueba('La función interna no la llama nadie', lucia, 'select public._installment_open(gen_random_uuid())', 'permission denied');

  -- Cotización aprobada con tres pagos
  perform pg_temp.prueba('Preparar: proveedor, cotización de 3 pagos, enviar', daniel, format(
    'select public.add_supplier_option(%L, ''Fábrica X'', 2.5, ''USD'', null, 30, null); select public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null)',
    ropa, ropa, items, partes, hoy, hoy + 5));
  select id into q from public.quotes where request_id = ropa;
  perform pg_temp.prueba('Preparar: se envía', daniel, format('select public.send_quote(%L)', q));
  perform pg_temp.prueba('Preparar: el cliente aprueba', lucia, format('select public.decide_quote(%L, true, 23510.18)', q));
  select id into i1 from public.installments where quote_id = q and position = 1;
  select id into i2 from public.installments where quote_id = q and position = 2;
  select id into i3 from public.installments where quote_id = q and position = 3;
  insert into storage.objects(bucket_id, name, metadata)
    select 'expedientes', orgA || '/' || ropa || '/' || n || '.pdf', '{"mimetype":"application/pdf","size":10}' from unnest(array['c1','c2','c3','c4','c5']) n;
  perform pg_temp.prueba('Preparar: comprobantes', lucia, format(
    'select public.register_attachment(%1$L, %2$L || ''/c1.pdf'', ''c1.pdf'', ''application/pdf'', 10), public.register_attachment(%1$L, %2$L || ''/c2.pdf'', ''c2.pdf'', ''application/pdf'', 10),'
    ' public.register_attachment(%1$L, %2$L || ''/c3.pdf'', ''c3.pdf'', ''application/pdf'', 10), public.register_attachment(%1$L, %2$L || ''/c4.pdf'', ''c4.pdf'', ''application/pdf'', 10)',
    ropa, orgA || '/' || ropa));

  -- Regla 2: la base, no solo la pantalla, decide cuándo se abre un pago
  perform pg_temp.prueba('El Pago 2 no se reporta antes de que un avance lo abra', lucia,
    format('select public.report_payment(%L, 6755.09, (select id from public.attachments where file_name = ''c2.pdf''))', i2), 'todavía no toca');
  perform pg_temp.prueba('El anticipo sí se reporta como siempre', lucia,
    format('select public.report_payment(%L, 10000, (select id from public.attachments where file_name = ''c1.pdf''))', i1));
  select id into p from public.payments where installment_id = i1;
  perform pg_temp.prueba('Finanzas lo confirma', fin, format('select public.review_payment(%L, true, 10000, ''RASTREO-A'')', p));

  -- Abrir un pago con el avance
  perform pg_temp.prueba('El cliente no registra avances ni abre pagos', lucia, format('select public.add_tracking(_req => %L, _stage => ''en_fabrica'', _on => %L, _place => ''Guangzhou'', _opens => %L)', ropa, hoy, i2), '.');
  perform pg_temp.prueba('El anticipo no se "abre" con un avance', daniel, format('select public.add_tracking(_req => %L, _stage => ''en_fabrica'', _on => %L, _place => ''Guangzhou'', _opens => %L)', ropa, hoy, i1), 'anticipo ya está abierto');
  perform pg_temp.prueba('No se brinca al Pago 3', daniel, format('select public.add_tracking(_req => %L, _stage => ''en_fabrica'', _on => %L, _place => ''Guangzhou'', _opens => %L)', ropa, hoy, i3), 'en orden');
  perform pg_temp.prueba('Un pago de otra cotización no se abre', daniel, format('select public.add_tracking(_req => %L, _stage => ''en_fabrica'', _on => %L, _place => ''Guangzhou'', _opens => %L)', ropa, hoy, gen_random_uuid()), 'no es de la cotización');
  perform pg_temp.prueba('Quien llamaba con 4 valores sigue igual: entra a fábrica sin abrir pago', daniel, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Guangzhou'')', ropa, hoy), null,
    format('(select stage = ''en_fabrica'' from public.requests where id = %L) and (select count(*) = 0 from public.tracking_events where opens_installment is not null)', ropa));
  perform pg_temp.prueba('Y con 7 valores también', daniel, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Guangzhou'', ''Ya cortaron la tela'', null, null)', ropa, hoy));
  perform pg_temp.prueba('El asesor registra un avance que abre el Pago 2', daniel,
    format('select public.add_tracking(_req => %L, _stage => ''en_fabrica'', _on => %L, _place => ''Guangzhou'', _note => ''Producción a la mitad'', _opens => %L)', ropa, hoy, i2), null,
    format('(select count(*) = 1 from public.tracking_events where opens_installment = %L)', i2));
  select id into e_open from public.tracking_events where opens_installment = i2;
  perform pg_temp.ve('Al cliente le llega el aviso de que ya toca', lucia, 'select count(*) from public.notices where kind = ''pago_toca''', 1);
  perform pg_temp.ve('A quien solo lee no le llega', oscar, 'select count(*) from public.notices where kind = ''pago_toca''', 0);
  perform pg_temp.ve('Y lo ve en su bitácora', lucia, format('select count(*) from public.request_events where request_id = %L and message = ''Ya toca tu pago 2: Pago 2. Súbelo en Tus pagos.''', ropa), 1);
  perform pg_temp.ve('El cliente ve qué pago abrió el avance', lucia, 'select count(*) from public.tracking_events where opens_installment is not null', 1);
  perform pg_temp.ve('Otro cliente no ve nada de esto', marina, 'select count(*) from public.tracking_events', 0);
  perform pg_temp.prueba('El mismo pago no se abre dos veces', daniel, format('select public.add_tracking(_req => %L, _stage => ''en_fabrica'', _on => %L, _place => ''Guangzhou'', _opens => %L)', ropa, hoy, i2), 'ya está abierto');
  perform pg_temp.prueba('Quien solo lee no reporta el Pago 2', oscar, format('select public.report_payment(%L, 6755.09, (select id from public.attachments where file_name = ''c2.pdf''))', i2), 'solo lectura');

  -- Regla 3: corregir el avance que abrió un pago
  perform pg_temp.prueba('Una corrección mantiene el pago abierto aunque no lo diga', daniel,
    format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Dongguan'', ''Era Dongguan, no Guangzhou'', null, %s)', ropa, hoy, e_open), null,
    format('(select count(*) = 1 from public.tracking_events where corrects = %s and opens_installment = %L)', e_open, i2));
  select id into e_corr from public.tracking_events where corrects = e_open;
  perform pg_temp.prueba('El mismo avance no se corrige dos veces (no quedan dos avances abriendo el pago)', daniel,
    format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Foshan'', ''Era Foshan'', null, %s)', ropa, hoy, e_open), 'ya se corrigió');
  insert into pg_temp.t(prueba, ok, detalle) select 'Un solo avance vigente abre el Pago 2', count(*) = 1, count(*) || ' vigentes'
    from public.tracking_events e where e.opens_installment = i2 and not exists (select 1 from public.tracking_events c where c.corrects = e.id);
  perform pg_temp.ve('El aviso no se repite al corregir', lucia, 'select count(*) from public.notices where kind = ''pago_toca''', 1);
  perform pg_temp.prueba('La corrección no cambia qué pago abrió', daniel, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Dongguan'', ''x'', null, %s, %L)', ropa, hoy, e_corr, i3), 'mantiene el pago');
  perform pg_temp.prueba('El asesor no cierra un pago abierto', daniel, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Dongguan'', ''Aún no'', null, %s, null, true)', ropa, hoy, e_corr), 'Solo dirección');
  perform pg_temp.prueba('Cerrar sin corregir el avance no se puede', paula, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Dongguan'', ''Aún no'', null, null, null, true)', ropa, hoy), 'corrige el avance');
  perform pg_temp.prueba('Dirección lo cierra mientras no haya comprobante', paula, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Dongguan'', ''Se abrió por error; aún no toca'', null, %s, null, true)', ropa, hoy, e_corr), null,
    format('(select not public._installment_open(%L))', i2));
  perform pg_temp.prueba('El avance que abrió el pago ya no se corrige otra vez (no lo reabre sin dirección)', daniel,
    format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Dongguan'', ''Otra vez'', null, %s)', ropa, hoy, e_open), 'ya se corrigió');
  perform pg_temp.prueba('Ni la corrección que ya se corrigió', paula,
    format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Dongguan'', ''Otra vez'', null, %s)', ropa, hoy, e_corr), 'ya se corrigió');
  insert into pg_temp.t(prueba, ok, detalle) select 'Cerrado, ningún avance vigente abre el Pago 2', count(*) = 0, count(*) || ' vigentes'
    from public.tracking_events e where e.opens_installment = i2 and not exists (select 1 from public.tracking_events c where c.corrects = e.id);
  perform pg_temp.ve('El cliente lee que todavía no toca', lucia, format('select count(*) from public.request_events where request_id = %L and message like ''Tu pago 2 (Pago 2) todavía no toca%%''', ropa), 1);
  perform pg_temp.prueba('Cerrado, el Pago 2 ya no se reporta', lucia, format('select public.report_payment(%L, 6755.09, (select id from public.attachments where file_name = ''c2.pdf''))', i2), 'todavía no toca');
  perform pg_temp.prueba('Se vuelve a abrir con un avance nuevo', daniel, format('select public.add_tracking(_req => %L, _stage => ''en_camino'', _on => %L, _place => ''Puerto de Shenzhen'', _opens => %L)', ropa, hoy, i2), null,
    format('(select public._installment_open(%L))', i2));
  select id into e_x from public.tracking_events where opens_installment = i2 and stage = 'en_camino';
  perform pg_temp.prueba('El cliente sube su comprobante del Pago 2', lucia, format('select public.report_payment(%L, 6755.09, (select id from public.attachments where file_name = ''c2.pdf''))', i2));
  perform pg_temp.prueba('Con el comprobante en revisión, ni dirección lo cierra', paula, format('select public.add_tracking(%L, ''en_camino'', %L, ''Puerto de Shenzhen'', ''Aún no'', null, %s, null, true)', ropa, hoy, e_x), 'ya subió su comprobante');
  perform pg_temp.prueba('Una corrección del lugar sí entra y el pago sigue abierto', daniel, format('select public.add_tracking(%L, ''en_camino'', %L, ''Puerto de Yantian'', ''El puerto es Yantian'', null, %s)', ropa, hoy, e_x), null,
    format('(select public._installment_open(%L))', i2));
  select id into e_x from public.tracking_events where corrects = e_x;
  select id into p from public.payments where installment_id = i2;
  perform pg_temp.prueba('Finanzas confirma el Pago 2', fin, format('select public.review_payment(%L, true, 6755.09, ''RASTREO-B'')', p));
  perform pg_temp.prueba('Ya pagado, tampoco se cierra', paula, format('select public.add_tracking(%L, ''en_camino'', %L, ''Puerto de Yantian'', ''x'', null, %s, null, true)', ropa, hoy, e_x), 'ya subió su comprobante');
  perform pg_temp.prueba('Un pago ya cubierto no se abre', daniel, format('select public.add_tracking(_req => %L, _stage => ''en_camino'', _on => %L, _place => ''Yantian'', _opens => %L)', ropa, hoy, i2), 'ya está abierto|ya está cubierto');

  -- Si el comprobante se rechaza, dirección sí puede cerrarlo
  perform pg_temp.prueba('Se abre el Pago 3', daniel, format('select public.add_tracking(_req => %L, _stage => ''aduana'', _on => %L, _place => ''Manzanillo'', _opens => %L)', ropa, hoy, i3));
  select id into e_x from public.tracking_events where opens_installment = i3;
  perform pg_temp.prueba('El cliente reporta el Pago 3', lucia, format('select public.report_payment(%L, 6755.09, (select id from public.attachments where file_name = ''c3.pdf''))', i3));
  select id into p from public.payments where installment_id = i3;
  perform pg_temp.prueba('Finanzas lo rechaza', fin, format('select public.review_payment(%L, false, null, null, ''No llegó'')', p));
  perform pg_temp.prueba('Abrir y cerrar a la vez no se puede', paula, format('select public.add_tracking(%L, ''aduana'', %L, ''Manzanillo'', ''x'', null, %s, %L, true)', ropa, hoy, e_x, i3), 'no las dos');
  perform pg_temp.prueba('Con el comprobante rechazado, dirección sí puede cerrarlo', paula, format('select public.add_tracking(%L, ''aduana'', %L, ''Manzanillo'', ''Aún no toca'', null, %s, null, true)', ropa, hoy, e_x), null,
    format('(select not public._installment_open(%L))', i3));
  perform pg_temp.prueba('El avance sigue sin borrarse', null, 'delete from public.tracking_events', 'no se cambia');
end $$;
\ir resultado.sql
