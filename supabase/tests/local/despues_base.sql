-- Pruebas de supabase/migrations/20261229011853_proveedores_cotizacion_pago.sql sobre la base como está aplicada hoy (sin 20261228_auditoria.sql ni
-- 20261229_cotizar_sin_cuenta.sql). Solo en una base local de pruebas.
\ir ayudas.sql

begin;
do $$
declare
  anon uuid := '00000000-0000-0000-0000-000000000000';
  lucia uuid := 'd0000000-0000-4000-8000-000000000001'; oscar uuid := 'd0000000-0000-4000-8000-000000000002';
  marina uuid := 'd0000000-0000-4000-8000-000000000003'; daniel uuid := 'd0000000-0000-4000-8000-000000000004';
  paula uuid := 'd0000000-0000-4000-8000-000000000005';
  eva uuid := gen_random_uuid(); fin uuid := gen_random_uuid(); logi uuid := gen_random_uuid(); dir2 uuid := gen_random_uuid();
  ropa uuid; sud uuid; orgA uuid; q1 uuid; q2 uuid; q3 uuid; i1 uuid; i2 uuid; rec uuid; rec2 uuid; p1 uuid; p2 uuid; cta uuid; e1 bigint; tab text;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  items text := '[{"concept":"producto","description":"500 kg de ropa","amount":"1000.55","currency":"USD"},{"concept":"flete","description":"Flete marítimo","amount":"5000","currency":"MXN","estimated":true}]';
  -- 1000.55 x 18.5 = 18510.175, que redondea a 18510.18; más 5000 = 23510.18
  partes text := '[{"label":"Anticipo","amount_mxn":"10000.00"},{"label":"Saldo","amount_mxn":"13510.18"}]';
begin
  insert into auth.users(id, email, raw_app_meta_data, raw_user_meta_data)
    select x.id, x.n || '@demo.origen.test', '{"skip_org":true}', jsonb_build_object('full_name', x.n)
    from (values (eva,'eva'), (fin,'finanzas'), (logi,'logistica'), (dir2,'direccion2')) x(id, n);
  insert into public.staff_roles(user_id, role) values (eva,'asesor'), (fin,'finanzas'), (logi,'logistica'), (dir2,'direccion');
  select id, org_id into ropa, orgA from public.requests where title like 'Ropa%';
  select id into sud from public.requests where title like 'Sudaderas%';
  perform pg_temp.ve('Una solicitud con alcance definido queda en la etapa Alcance', lucia, format('select count(*) from public.requests where id = %L and stage = ''alcance''', ropa), 1);

  -- Nadie de fuera
  foreach tab in array array['supplier_options','quotes','quote_items','installments','payments','bank_accounts','tracking_events','notices'] loop
    perform pg_temp.prueba('Sin sesión no se lee ' || tab, anon, 'select * from public.' || tab, 'permission denied');
    perform pg_temp.prueba('El cliente no escribe directo en ' || tab, lucia, 'delete from public.' || tab, 'permission denied');
    perform pg_temp.prueba('El equipo no escribe directo en ' || tab, paula, 'delete from public.' || tab, 'permission denied');
  end loop;
  perform pg_temp.prueba('Nadie mueve la etapa a mano', paula, format('update public.requests set stage = ''entregada'' where id = %L', ropa), 'permission denied');
  perform pg_temp.prueba('La función interna de etapa no se llama', paula, format('select public._set_stage(%L, ''entregada'', ''x'')', ropa), 'permission denied');
  perform pg_temp.prueba('La fila de correos no la toma una persona', paula, 'select * from public.take_notices(5)', 'permission denied');

  -- Proveedores
  perform pg_temp.prueba('El cliente no agrega proveedores', lucia, format('select public.add_supplier_option(%L, ''Fábrica X'', 2.5, ''USD'', null, 30, null)', ropa), '.');
  perform pg_temp.prueba('Otra asesora no agrega en una ajena', eva, format('select public.add_supplier_option(%L, ''Fábrica X'', 2.5, ''USD'', null, 30, null)', ropa), 'no está asignada');
  perform pg_temp.prueba('Sin alcance no hay proveedores', daniel, format('select public.add_supplier_option(%L, ''Fábrica X'', 2.5, ''USD'', null, 30, null)', sud), 'define el alcance');
  perform pg_temp.prueba('El asesor agrega un proveedor y avanza la etapa', daniel, format('select public.add_supplier_option(%L, ''Fábrica X'', 2.5, ''USD'', ''300 kg'', 30, null)', ropa), null,
    format('(select stage = ''proveedores'' from public.requests where id = %L)', ropa));
  perform pg_temp.ve('El cliente no ve proveedores ni su costo', lucia, 'select count(*) from public.supplier_options', 0);

  -- Cotización
  perform pg_temp.prueba('El cliente no arma cotizaciones', lucia, format('select public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null)', ropa, items, partes, hoy, hoy + 5), '.');
  perform pg_temp.prueba('El asesor guarda el borrador', daniel, format('select public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null)', ropa, items, partes, hoy, hoy + 5));
  select id into q1 from public.quotes where request_id = ropa;
  perform pg_temp.ve('El cliente no ve el borrador', lucia, 'select count(*) from public.quotes', 0);
  perform pg_temp.ve('Ni sus conceptos', lucia, 'select count(*) from public.quote_items', 0);
  perform pg_temp.prueba('Un monto con notación rara no pasa', daniel, format('select public.save_quote_draft(%L, ''[{"concept":"producto","description":"xx","amount":"1e9","currency":"USD"}]'', ''[]'', 18.5, ''DOF'', %L, %L, null)', ropa, hoy, hoy + 5), '2 decimales');
  perform pg_temp.prueba('No se envía si los pagos no suman', daniel, format('select public.save_quote_draft(%L, %L, ''[{"label":"Todo","amount_mxn":"1.00"}]'', 18.5, ''DOF'', %L, %L, null), public.send_quote(%L)', ropa, items, hoy, hoy + 5, q1), 'no suman');
  perform pg_temp.prueba('No se envía sin fuente del tipo de cambio', daniel, format('select public.save_quote_draft(%L, %L, %L, 18.5, '''', %L, %L, null); select public.send_quote(%L)', ropa, items, partes, hoy, hoy + 5, q1), 'tipo de cambio');
  perform pg_temp.prueba('No se envía ya vencida', daniel, format('select public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null); select public.send_quote(%L)', ropa, items, partes, hoy, hoy - 1, q1), 'vigencia');
  perform pg_temp.prueba('Otra asesora no la envía', eva, format('select public.send_quote(%L)', q1), 'no está asignada');
  perform pg_temp.prueba('El asesor la envía y el total queda fijo', daniel, format('select public.send_quote(%L)', q1), null,
    format('(select total_mxn = 23510.18 and status = ''enviada'' from public.quotes where id = %L) and (select stage = ''cotizacion'' from public.requests where id = %L)', q1, ropa));
  perform pg_temp.prueba('No se envía dos veces', daniel, format('select public.send_quote(%L)', q1), 'ya se envió');
  perform pg_temp.ve('El cliente ya la ve', lucia, 'select count(*) from public.quotes', 1);
  perform pg_temp.ve('Lector también la ve', oscar, 'select count(*) from public.quotes', 1);
  perform pg_temp.ve('Otro cliente no la ve', marina, 'select (select count(*) from public.quotes) + (select count(*) from public.quote_items) + (select count(*) from public.installments)', 0);
  perform pg_temp.ve('Ni averigua el total', marina, format('select (public.quote_total(%L) is null)::int', q1), 1);
  perform pg_temp.prueba('Ni con acceso directo se cambia un monto enviado', null, format('update public.quote_items set amount = 1 where quote_id = %L', q1), 'no se modifica');
  perform pg_temp.prueba('Ni el total', null, format('update public.quotes set total_mxn = 1 where id = %L', q1), 'no se modifica');
  perform pg_temp.prueba('Ni se borra', null, format('delete from public.quotes where id = %L', q1), 'no se borra|no se modifica');

  -- Decidir
  perform pg_temp.prueba('Lector no aprueba', oscar, format('select public.decide_quote(%L, true, 23510.18)', q1), 'solo lectura');
  perform pg_temp.prueba('Otro cliente no aprueba', marina, format('select public.decide_quote(%L, true, 23510.18)', q1), '.');
  perform pg_temp.prueba('El asesor no aprueba por el cliente', daniel, format('select public.decide_quote(%L, true, 23510.18)', q1), '.');
  perform pg_temp.prueba('No se aprueba con otro total en pantalla', lucia, format('select public.decide_quote(%L, true, 23510.17)', q1), 'total cambió');
  perform pg_temp.prueba('Pedir un cambio exige decir cuál', lucia, format('select public.decide_quote(%L, false, null, '' '')', q1), 'qué quieres cambiar');
  perform pg_temp.prueba('El cliente pide un cambio', lucia, format('select public.decide_quote(%L, false, null, ''Menos flete'')', q1), null, format('(select status = ''cambio_pedido'' from public.quotes where id = %L)', q1));
  perform pg_temp.prueba('Sale la versión 2', daniel, format('select public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null)', ropa, items, partes, hoy, hoy + 5));
  select id into q2 from public.quotes where request_id = ropa and version = 2;
  perform pg_temp.prueba('Se envía la 2 y la 1 queda sustituida', daniel, format('select public.send_quote(%L)', q2), null, format('(select status = ''sustituida'' from public.quotes where id = %L)', q1));
  perform pg_temp.prueba('La versión vieja ya no se aprueba', lucia, format('select public.decide_quote(%L, true, 23510.18)', q1), 'ya no está abierta');
  perform pg_temp.prueba('El cliente aprueba', lucia, format('select public.decide_quote(%L, true, 23510.18)', q2));
  perform pg_temp.prueba('Doble toque al aprobar no rompe nada', lucia, format('select public.decide_quote(%L, true, 23510.18)', q2), null,
    format('(select stage = ''pago'' from public.requests where id = %L) and (select count(*) = 1 from public.quotes where request_id = %L and status = ''aprobada'')', ropa, ropa));
  perform pg_temp.prueba('Con una aprobada no se arma otra', daniel, format('select public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null)', ropa, items, partes, hoy, hoy + 5), 'Ya hay una cotización aprobada');
  perform pg_temp.prueba('Con una aprobada no se regresa la solicitud a revisión', null, format('update public.requests set status = ''en_revision'' where id = %L', ropa), 'Ya hay una cotización aprobada');

  -- Cuenta para depositar. Las CLABE son inventadas; solo cumplen el dígito de control.
  perform pg_temp.prueba('El asesor no da de alta cuentas', daniel, 'select public.add_bank_account(''Empresa Prueba'', ''Banco'', ''000000000000000000'')', '.');
  perform pg_temp.prueba('Una CLABE con un dígito mal no pasa', fin, 'select public.add_bank_account(''Empresa Prueba'', ''Banco'', ''000000000000000001'')', 'no es válida');
  perform pg_temp.prueba('Dirección da de alta la cuenta', paula, 'select public.add_bank_account(''Empresa Prueba'', ''Banco'', ''000000000000000000'')');
  select id into cta from public.bank_accounts;
  select id into i1 from public.installments where quote_id = q2 and position = 1;
  select id into i2 from public.installments where quote_id = q2 and position = 2;
  perform pg_temp.ve('Sin aprobar, el cliente no ve a dónde depositar', lucia, format('select count(*) from public.payment_instructions(%L)', i1), 0);
  perform pg_temp.prueba('Quien la dio de alta no la aprueba', paula, format('select public.approve_bank_account(%L)', cta), 'otra persona');
  perform pg_temp.prueba('Finanzas no la aprueba', fin, format('select public.approve_bank_account(%L)', cta), '.');
  perform pg_temp.prueba('La aprueba otra persona de dirección', dir2, format('select public.approve_bank_account(%L)', cta));
  perform pg_temp.ve('El cliente con cotización aprobada ve la cuenta', lucia, format('select count(*) from public.payment_instructions(%L)', i1), 1);
  perform pg_temp.ve('Otro cliente no la ve', marina, format('select count(*) from public.payment_instructions(%L)', i1), 0);
  perform pg_temp.ve('El cliente no lista cuentas', lucia, 'select count(*) from public.bank_accounts', 0);

  -- Subir el archivo del comprobante: regla nueva, las de antes no cambian.
  perform pg_temp.prueba('Con cotización aprobada el cliente sube su comprobante', lucia,
    format('insert into storage.objects(bucket_id, name, metadata) values (''expedientes'', %L, ''{}'')', orgA || '/' || ropa || '/subido.pdf'));
  perform pg_temp.prueba('Quien solo lee no sube comprobantes', oscar,
    format('insert into storage.objects(bucket_id, name, metadata) values (''expedientes'', %L, ''{}'')', orgA || '/' || ropa || '/lector.pdf'), 'row-level security');
  perform pg_temp.prueba('Con el alcance recién definido sigue sin entrar nada (regla de antes)', marina,
    (select format('insert into storage.objects(bucket_id, name, metadata) values (''expedientes'', %L, ''{}'')', r.org_id || '/' || r.id || '/x.pdf')
       from public.requests r where r.code = 'SOL-1002'), 'row-level security');
  perform pg_temp.prueba('Antes del alcance se sube como antes', lucia,
    format('insert into storage.objects(bucket_id, name, metadata) values (''expedientes'', %L, ''{}'')', orgA || '/' || sud || '/antes.pdf'));
  -- Pago
  insert into storage.objects(bucket_id, name, metadata)
    select 'expedientes', orgA || '/' || ropa || '/' || n || '.pdf', '{"mimetype":"application/pdf","size":10}' from unnest(array['r1','r2']) n;
  perform pg_temp.prueba('Después del alcance sí entran comprobantes', lucia, format('select public.register_attachment(%L, %L, ''r1.pdf'', ''application/pdf'', 10), public.register_attachment(%L, %L, ''r2.pdf'', ''application/pdf'', 10)',
    ropa, orgA || '/' || ropa || '/r1.pdf', ropa, orgA || '/' || ropa || '/r2.pdf'));
  select id into rec from public.attachments where file_name = 'r1.pdf'; select id into rec2 from public.attachments where file_name = 'r2.pdf';
  perform pg_temp.ve('Finanzas no ve la solicitud antes de un pago', fin, format('select count(*) from public.requests where id = %L', ropa), 0);
  perform pg_temp.prueba('Lector no reporta pagos', oscar, format('select public.report_payment(%L, 10000, %L)', i1, rec), 'solo lectura');
  perform pg_temp.prueba('Otro cliente no reporta pagos', marina, format('select public.report_payment(%L, 10000, %L)', i1, rec), '.');
  perform pg_temp.prueba('Un monto negativo no pasa', lucia, format('select public.report_payment(%L, -5, %L)', i1, rec), 'monto');
  perform pg_temp.prueba('El cliente reporta su pago y no queda confirmado', lucia, format('select public.report_payment(%L, 10000, %L)', i1, rec), null, format('(select status = ''en_revision'' from public.payments where receipt_id = %L)', rec));
  perform pg_temp.prueba('El mismo comprobante no se usa dos veces', lucia, format('select public.report_payment(%L, 10000, %L)', i2, rec), 'ya se usó');
  select id into p1 from public.payments;
  perform pg_temp.ve('Finanzas sigue sin abrir la solicitud completa', fin, format('select count(*) from public.requests where id = %L', ropa), 0);
  perform pg_temp.ve('Finanzas ve el pago en su lista', fin, 'select count(*) from public.payments_to_review()', 1);
  perform pg_temp.ve('Finanzas lee el pago', fin, 'select count(*) from public.payments', 1);
  perform pg_temp.prueba('El asesor no abre la lista de finanzas', daniel, 'select * from public.payments_to_review()', '.');
  perform pg_temp.ve('Finanzas abre el comprobante', fin, 'select count(*) from storage.objects where name like ''%r1.pdf''', 1);
  perform pg_temp.ve('Finanzas no abre un archivo que no es comprobante', fin, 'select count(*) from storage.objects where name like ''%r2.pdf''', 0);
  perform pg_temp.ve('Otro cliente no ve el pago', marina, 'select count(*) from public.payments', 0);
  perform pg_temp.prueba('Sin pago confirmado no entra a fábrica', daniel, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Guangzhou'')', ropa, hoy), 'primer pago');
  perform pg_temp.prueba('El cliente no confirma su pago', lucia, format('select public.review_payment(%L, true, 10000, ''RASTREO1'')', p1), '.');
  perform pg_temp.prueba('El asesor no confirma pagos', daniel, format('select public.review_payment(%L, true, 10000, ''RASTREO1'')', p1), '.');
  perform pg_temp.prueba('Confirmar exige la clave de rastreo', fin, format('select public.review_payment(%L, true, 10000)', p1), 'clave de rastreo');
  perform pg_temp.prueba('Finanzas confirma', fin, format('select public.review_payment(%L, true, 10000, ''RASTREO1'')', p1), null, format('(select status = ''confirmado'' from public.payments where id = %L)', p1));
  perform pg_temp.prueba('No se revisa dos veces', fin, format('select public.review_payment(%L, false, null, null, ''x'')', p1), 'ya se revisó');
  perform pg_temp.prueba('Una parte ya cubierta no recibe otro pago', lucia, format('select public.report_payment(%L, 10000, %L)', i1, rec2), 'ya está cubierto');
  perform pg_temp.prueba('El cliente reporta el saldo', lucia, format('select public.report_payment(%L, 13510.18, %L)', i2, rec2));
  select id into p2 from public.payments where receipt_id = rec2;
  perform pg_temp.prueba('La misma clave de rastreo no cuenta dos veces', fin, format('select public.review_payment(%L, true, 13510.18, ''rastreo1'')', p2), 'ya se usó');
  perform pg_temp.prueba('Rechazar exige un motivo', fin, format('select public.review_payment(%L, false)', p2), 'por qué');
  insert into public.staff_roles(user_id, role) values (lucia, 'finanzas');
  perform pg_temp.prueba('Quien reportó el pago no lo confirma, aunque tenga rol de finanzas', lucia, format('select public.review_payment(%L, true, 13510.18, ''RASTREO2'')', p2), 'otra persona');
  delete from public.staff_roles where user_id = lucia;
  perform pg_temp.prueba('Un pago revisado no se borra ni con acceso directo', null, format('delete from public.payments where id = %L', p1), 'no se cambia');

  -- Avance
  perform pg_temp.prueba('El cliente no registra avance', lucia, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Guangzhou'')', ropa, hoy), '.');
  perform pg_temp.prueba('Logística sin asignar no registra avance', logi, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Guangzhou'')', ropa, hoy), '.');
  perform pg_temp.prueba('No se brinca una etapa', daniel, format('select public.add_tracking(%L, ''en_camino'', %L, ''Guangzhou'')', ropa, hoy), 'en orden');
  perform pg_temp.prueba('No se anota una fecha futura', daniel, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Guangzhou'')', ropa, hoy + 1), 'fecha');
  perform pg_temp.prueba('Con el primer pago entra a fábrica', daniel, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Guangzhou'')', ropa, hoy), null, format('(select stage = ''en_fabrica'' from public.requests where id = %L)', ropa));
  perform pg_temp.prueba('El asesor registra el siguiente avance', daniel, format('select public.add_tracking(%L, ''en_camino'', %L, ''Shenzhen'')', ropa, hoy));
  select max(id) into e1 from public.tracking_events;
  perform pg_temp.prueba('El asesor no regresa una etapa', daniel, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Guangzhou'', ''Error'', null, %s)', ropa, hoy, e1), 'Solo dirección');
  perform pg_temp.prueba('Dirección la regresa con motivo', paula, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Guangzhou'', ''Aún no salía'', null, %s)', ropa, hoy, e1), null, format('(select stage = ''en_fabrica'' from public.requests where id = %L)', ropa));
  perform pg_temp.prueba('El avance no se borra ni con acceso directo', null, 'delete from public.tracking_events', 'no se cambia');
  perform pg_temp.ve('El cliente ve los tres avances', lucia, 'select count(*) from public.tracking_events', 3);
  perform pg_temp.ve('Otro cliente no ve ninguno', marina, 'select count(*) from public.tracking_events', 0);
  perform pg_temp.prueba('Algo ya comprado no se cancela ni con acceso directo', null, format('update public.requests set status = ''cancelada'' where id = %L', ropa), 'Ya hay una cotización aprobada');

  -- Alcance que cambia con una cotización abierta, y cotización vencida. Con la otra solicitud de Lucía.
  update public.pending_items set status = 'descartado' where request_id = sud and status in ('abierto','respondido');
  perform pg_temp.prueba('Segunda importación: alcance y cotización', daniel, format('select public.define_scope(%L, ''CN'', ''Sudaderas 400 g, 1,200 piezas''), public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null)', sud, sud, items, partes, hoy, hoy));
  select id into q3 from public.quotes where request_id = sud;
  perform pg_temp.prueba('Se envía', daniel, format('select public.send_quote(%L)', q3));
  perform pg_temp.prueba('Se regresa a revisión (como admin; la base de hoy no tiene botón para reabrir)', null, format('update public.requests set status = ''en_revision'' where id = %L', sud), null, format('(select stage = ''solicitud'' from public.requests where id = %L)', sud));
  perform pg_temp.prueba('Se define otro alcance', daniel, format('select public.define_scope(%L, ''CN'', ''Sudaderas 400 g, 2,000 piezas'')', sud), null, format('(select stage = ''alcance'' from public.requests where id = %L)', sud));
  perform pg_temp.prueba('La cotización del alcance anterior no se aprueba', lucia, format('select public.decide_quote(%L, true, 23510.18)', q3), 'alcance cambió');
  perform pg_temp.prueba('Se cotiza el alcance nuevo', daniel, format('select public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null)', sud, items, partes, hoy, hoy));
  select id into q3 from public.quotes where request_id = sud and version = 2;
  perform pg_temp.prueba('Se envía la nueva', daniel, format('select public.send_quote(%L)', q3));
  alter table public.quotes disable trigger quotes_frozen;
  update public.quotes set valid_until = hoy - 1 where id = q3;
  alter table public.quotes enable trigger quotes_frozen;
  perform pg_temp.prueba('Una cotización vencida no se aprueba', lucia, format('select public.decide_quote(%L, true, 23510.18)', q3), 'venció');

  -- Avisos
  insert into pg_temp.t(prueba, ok, detalle) select 'Cada aviso existe una sola vez y ninguno va a quien solo lee',
    count(*) = count(distinct (user_id, event_key)) and count(*) filter (where user_id = oscar) = 0 and count(*) > 5, count(*) || ' avisos' from public.notices;
  perform pg_temp.ve('Cada quien ve solo sus avisos', marina, 'select count(*) from public.notices', 0);
  insert into pg_temp.t(prueba, ok, detalle) select 'Un aviso apartado no se toma dos veces',
    (select count(*) from public.take_notices(100)) > 0 and (select count(*) from public.take_notices(100)) = 0, '';
end $$;
\ir resultado.sql
