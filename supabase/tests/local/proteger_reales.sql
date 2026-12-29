-- Pruebas de supabase/propuestas/20261229_proteger_reales.sql: la entrada demo no ve ni toca lo real.
-- Solo en una base local de pruebas (migraciones + datos demo + operacion_real + proteger_reales). Todo se deshace al final.
\ir ayudas.sql

begin;
do $$
declare
  lucia uuid := 'd0000000-0000-4000-8000-000000000001'; daniel uuid := 'd0000000-0000-4000-8000-000000000004';
  paula uuid := 'd0000000-0000-4000-8000-000000000005';
  rdir uuid := gen_random_uuid(); rfin uuid := gen_random_uuid(); rcli uuid := gen_random_uuid();
  rorg uuid; real_req uuid; libre_req uuid; demo_req uuid; q uuid; i1 uuid; pay uuid; ba uuid;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  items text := '[{"concept":"producto","description":"2,000 piezas","amount":"5000","currency":"USD"}]';
  partes text := '[{"label":"Anticipo","amount_mxn":"92500.00"}]';
begin
  insert into auth.users(id, email, raw_app_meta_data, raw_user_meta_data) values
    (rdir, 'dir@real.test', '{"skip_org":true}', '{"full_name":"Dirección real"}'),
    (rfin, 'fin@real.test', '{"skip_org":true}', '{"full_name":"Finanzas real"}'),
    (rcli, 'cli@real.test', '{}', '{"full_name":"Clienta real","org_name":"Tienda Real"}');
  insert into public.staff_roles(user_id, role) values (rdir, 'direccion'), (rfin, 'finanzas');
  select org_id into rorg from public.memberships where user_id = rcli;
  insert into public.requests(org_id, created_by, status, stage, entry_kind, title, origin_country, submitted_at, scope_version, scope_defined_at)
    values (rorg, rcli, 'alcance_definido', 'alcance', 'se_que_quiero', 'Termos reales', 'CN', now(), 1, now()) returning id into real_req;
  -- Una solicitud real que nadie ha tomado: hoy la vería el asesor demo.
  insert into public.requests(org_id, created_by, status, entry_kind, title, submitted_at)
    values (rorg, rcli, 'enviada', 'se_que_quiero', 'Lámparas reales', now()) returning id into libre_req;
  select id into demo_req from public.requests where title like 'Ropa%';

  -- La operación real llega hasta un pago reportado
  perform pg_temp.prueba('Dirección real arma, envía y la clienta aprueba', rdir, format(
    'select public.add_supplier_option(%L, ''Fábrica Real A'', 2.5, ''USD'', null, 30, null); select public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null)',
    real_req, real_req, items, partes, hoy, hoy + 5));
  select id into q from public.quotes where request_id = real_req;
  perform pg_temp.prueba('Se envía', rdir, format('select public.send_quote(%L)', q));
  perform pg_temp.prueba('La clienta aprueba', rcli, format('select public.decide_quote(%L, true, (select total_mxn from public.quotes where id = %L))', q, q));
  select id into i1 from public.installments where quote_id = q and position = 1;
  insert into storage.objects(bucket_id, name, metadata) values ('expedientes', rorg || '/' || real_req || '/c1.pdf', '{"mimetype":"application/pdf","size":10}');
  perform pg_temp.prueba('La clienta reporta su pago', rcli, format(
    'select public.report_payment(%L, 92500, public.register_attachment(%L, %L, ''c1.pdf'', ''application/pdf'', 10))', i1, real_req, rorg || '/' || real_req || '/c1.pdf'));
  select id into pay from public.payments where installment_id = i1;

  -- Ver
  perform pg_temp.ve('Dirección demo no ve solicitudes reales', paula, format('select count(*) from public.requests where org_id = %L', rorg), 0);
  perform pg_temp.ve('Asesor demo no ve la real que nadie ha tomado', daniel, format('select count(*) from public.requests where id = %L', libre_req), 0);
  perform pg_temp.ve('Dirección demo no ve la organización real', paula, format('select count(*) from public.organizations where id = %L', rorg), 0);
  perform pg_temp.ve('Ni a la clienta real', paula, format('select count(*) from public.profiles where id = %L', rcli), 0);
  perform pg_temp.ve('Ni al equipo real', paula, format('select count(*) from public.staff_roles where user_id in (%L, %L)', rdir, rfin), 0);
  perform pg_temp.ve('Ni pagos reales', paula, format('select count(*) from public.payments where request_id = %L', real_req), 0);
  perform pg_temp.ve('Ni en la lista de pagos por revisar', paula, 'select count(*) from public.payments_to_review() where not is_demo', 0);
  perform pg_temp.ve('Ni la cotización real', paula, format('select count(*) from public.quotes where request_id = %L', real_req), 0);
  perform pg_temp.ve('Ni la bitácora real', paula, format('select count(*) from public.request_events where request_id = %L', real_req), 0);
  perform pg_temp.ve('Ni la auditoría', paula, 'select count(*) from public.audit_log', 0);
  perform pg_temp.ve('Ni archivos reales', paula, format('select count(*) from public.attachments where request_id = %L', real_req), 0);
  perform pg_temp.ve('Ni el comprobante real en el almacén de archivos', paula, format('select count(*) from storage.objects where name like %L', rorg || '%'), 0);

  -- Tocar
  perform pg_temp.prueba('Dirección demo no confirma un pago real', paula, format('select public.review_payment(%L, true, 92500, ''RASTREO-X'')', pay), 'solo cambia operaciones de prueba');
  perform pg_temp.prueba('Ni lo rechaza', paula, format('select public.review_payment(%L, false, null, null, ''No llegó'')', pay), 'solo cambia operaciones de prueba');
  perform pg_temp.prueba('No da de alta una cuenta de depósito', paula, 'select public.add_bank_account(''Alguien'', ''Banco'', ''000000000000000000'')', 'cuentas de depósito');
  perform pg_temp.prueba('No le da papeles del equipo a una cuenta real', paula, format('select public.grant_staff_role(%L, ''direccion'')', rcli), 'solo da papeles a cuentas de prueba');
  perform pg_temp.prueba('No mueve la etapa real', paula, format('select public.add_tracking(%L, ''en_fabrica'', %L, ''Ningbo'')', real_req, hoy), '.');
  perform pg_temp.prueba('No toma la solicitud real', paula, format('select public.take_request(%L, %L)', libre_req, daniel), '.');
  perform pg_temp.prueba('No cancela la cotización real ni escribe directo', paula, format('update public.quotes set notes = ''x'' where request_id = %L', real_req), 'permission denied|prueba');
  perform pg_temp.prueba('No le anota costos a lo real', paula, format('select public.add_cost(%L, ''producto'', 1, ''MXN'')', real_req), 'no te toca');

  -- Lo de prueba sigue funcionando para la demo
  perform pg_temp.ve('Dirección demo sigue viendo lo de prueba', paula, 'select count(*) from public.requests where status <> ''borrador''', 3);
  perform pg_temp.ve('La clienta demo sigue viendo lo suyo', lucia, 'select count(*) from public.requests', 3);
  perform pg_temp.prueba('Dirección demo sigue trabajando en lo de prueba', paula, format('select public.add_cost(%L, ''producto'', 100, ''MXN'')', demo_req));
  perform pg_temp.prueba('Y deja lo que sigue', paula, format('select public.set_next_step(%L, ''Probar la demo'', ''asesor'', %L)', demo_req, hoy));

  -- El equipo real no cambia
  perform pg_temp.ve('Dirección real ve todo como antes', rdir, 'select count(*) from public.requests where status <> ''borrador''', 5);
  perform pg_temp.prueba('Finanzas real confirma el pago real', rfin, format('select public.review_payment(%L, true, 92500, ''RASTREO-REAL'')', pay));
  perform pg_temp.prueba('Dirección real da de alta una cuenta (sin aprobarla)', rdir, 'select public.add_bank_account(''Titular'', ''Banco'', ''000000000000000000'')');
  perform pg_temp.ve('Y la ve', rdir, 'select count(*) from public.bank_accounts', 1);
  perform pg_temp.ve('Dirección demo no la ve', paula, 'select count(*) from public.bank_accounts', 0);
  perform pg_temp.prueba('Dirección demo no aprueba la cuenta que dio de alta Dirección real', paula,
    format('select public.approve_bank_account(%L)', (select id from public.bank_accounts limit 1)), 'cuentas de depósito');
  perform pg_temp.ve('Y la cuenta sigue sin aprobar', rdir, 'select count(*) from public.bank_accounts where approved_by is not null', 0);
  perform pg_temp.prueba('Dirección demo no le quita el papel a Dirección real', paula, format('select public.grant_staff_role(%L, ''direccion'', false)', rdir), 'solo da papeles a cuentas de prueba');
  perform pg_temp.ve('Y Dirección real lo conserva', rdir, format('select count(*) from public.staff_roles where user_id = %L and active', rdir), 1);
end $$;
\ir resultado.sql
