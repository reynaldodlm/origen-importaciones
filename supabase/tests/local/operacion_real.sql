-- Pruebas de supabase/propuestas/20261229_operacion_real.sql: una operación real de principio a fin, por papel.
-- Solo en una base local de pruebas (migraciones + datos demo + la propuesta). Todo se deshace al final.
\ir ayudas.sql

begin;
do $$
declare
  anon uuid := '00000000-0000-0000-0000-000000000000';
  lucia uuid := 'd0000000-0000-4000-8000-000000000001'; daniel uuid := 'd0000000-0000-4000-8000-000000000004';
  paula uuid := 'd0000000-0000-4000-8000-000000000005';
  -- Equipo real (no es de prueba) y una clienta real
  rdir uuid := gen_random_uuid(); rfin uuid := gen_random_uuid(); rcom uuid := gen_random_uuid(); rlog uuid := gen_random_uuid();
  ralm uuid := gen_random_uuid(); rase uuid := gen_random_uuid(); rcli uuid := gen_random_uuid();
  rorg uuid; real_req uuid; demo_req uuid; q uuid; fab uuid; fab_demo uuid; esp uuid; esp_demo uuid; c_mal uuid; sp1 uuid; sp2 uuid; insp uuid;
  i1 uuid; pay uuid; paso uuid; b record; d jsonb;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  items text := '[{"concept":"producto","description":"2,000 piezas","amount":"5000","currency":"USD"},{"concept":"flete","description":"Flete marítimo","amount":"20000","currency":"MXN","estimated":true}]';
  partes text := '[{"label":"Anticipo","amount_mxn":"60000.00"},{"label":"Saldo","amount_mxn":"52500.00"}]';
  tablas text[] := array['suppliers','specialists','operation_terms','operation_costs','purchase_orders','supplier_payments','inspections','shipments','warehouse_entries','next_steps'];
  tb text;
begin
  insert into auth.users(id, email, raw_app_meta_data, raw_user_meta_data) values
    (rdir, 'dir@real.test', '{"skip_org":true}', '{"full_name":"Dirección real"}'),
    (rfin, 'fin@real.test', '{"skip_org":true}', '{"full_name":"Finanzas real"}'),
    (rcom, 'com@real.test', '{"skip_org":true}', '{"full_name":"Compras real"}'),
    (rlog, 'log@real.test', '{"skip_org":true}', '{"full_name":"Logística real"}'),
    (ralm, 'alm@real.test', '{"skip_org":true}', '{"full_name":"Almacén real"}'),
    (rase, 'ase@real.test', '{"skip_org":true}', '{"full_name":"Asesor real"}'),
    -- Quien intenta colarse marcándose de prueba en su registro no queda como cuenta de prueba
    (rcli, 'cli@real.test', '{}', '{"full_name":"Clienta real","org_name":"Tienda Real","is_demo":true}');
  insert into public.staff_roles(user_id, role) values (rdir, 'direccion'), (rfin, 'finanzas'), (rcom, 'compras'), (rlog, 'logistica'),
    (ralm, 'almacen'), (rase, 'asesor');
  select org_id into rorg from public.memberships where user_id = rcli;
  insert into public.requests(org_id, created_by, status, stage, entry_kind, title, origin_country, submitted_at, scope_version, scope_defined_at)
    values (rorg, rcli, 'alcance_definido', 'alcance', 'se_que_quiero', 'Termos reales', 'CN', now(), 1, now()) returning id into real_req;
  select id into demo_req from public.requests where title like 'Ropa%';
  insert into pg_temp.t(prueba, ok, detalle) select 'Una persona que se registra no queda como cuenta de prueba', not is_demo, '' from public.profiles where id = rcli;
  insert into pg_temp.t(prueba, ok, detalle) select 'Y su organización tampoco', not is_demo, '' from public.organizations where id = rorg;

  -- ── Nadie de fuera ──
  foreach tb in array tablas loop
    perform pg_temp.prueba('Sin sesión no se lee ' || tb, anon, format('select count(*) from public.%I', tb), 'permission denied');
    perform pg_temp.ve('La clienta real no lee nada de ' || tb, rcli, format('select count(*) from public.%I', tb), 0);
    perform pg_temp.prueba('Nadie escribe directo en ' || tb, rdir, format('insert into public.%I default values', tb), 'permission denied');
  end loop;
  insert into pg_temp.t(prueba, ok, detalle)
    select 'Sin sesión no se llama ninguna función nueva', bool_and(not has_function_privilege('anon', p.oid, 'execute')), string_agg(p.proname, ', ') filter (where has_function_privilege('anon', p.oid, 'execute'))
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('ops_board','op_detail','team_board','ops_log','save_supplier','save_specialist',
      'set_next_step','done_next_step','set_profit_mode','add_cost','void_cost','save_purchase_order','set_purchase_status','add_supplier_payment','mark_supplier_paid',
      'void_supplier_payment','schedule_inspection','close_inspection','save_shipment','save_warehouse','staff_on_operation','staff_money_on');
  perform pg_temp.prueba('Las funciones internas no las llama nadie', rdir, format('select public._require_operation(%L, null)', gen_random_uuid()), 'permission denied');
  perform pg_temp.prueba('Sin sesión ni siquiera se pregunta quién es de prueba', anon, 'select public._caller_demo()', 'permission denied');
  perform pg_temp.prueba('La clienta no abre el tablero', rcli, 'select * from public.ops_board()', 'Solo el equipo');
  perform pg_temp.prueba('La clienta no abre el detalle interno', rcli, format('select public.op_detail(%L)', real_req), 'Solo el equipo');
  perform pg_temp.prueba('La clienta no anota costos', rcli, format('select public.add_cost(%L, ''producto'', 1, ''MXN'')', real_req), 'Solo el equipo');
  perform pg_temp.prueba('La clienta no ve el equipo', rcli, 'select * from public.team_board()', 'Solo el equipo');

  -- ── Directorios ──
  perform pg_temp.prueba('Compras da de alta una fábrica real', rcom, 'select public.save_supplier(null, ''Fábrica Real A'', ''CN'', ''Ningbo'', ''Termos'')');
  select id into fab from public.suppliers where name = 'Fábrica Real A';
  perform pg_temp.prueba('Dirección demo da de alta una fábrica de prueba', paula, 'select public.save_supplier(null, ''Fábrica de ejemplo'', ''CN'')');
  select id into fab_demo from public.suppliers where name = 'Fábrica de ejemplo';
  insert into pg_temp.t(prueba, ok, detalle) select 'La fábrica real queda real y la de prueba queda de prueba',
    (select not is_demo from public.suppliers where id = fab) and (select is_demo from public.suppliers where id = fab_demo), '';
  perform pg_temp.ve('El equipo real no ve la fábrica de prueba', rcom, 'select count(*) from public.suppliers', 1);
  perform pg_temp.ve('Dirección demo no ve la fábrica real', paula, 'select count(*) from public.suppliers', 1);
  perform pg_temp.prueba('Dirección demo no cambia la fábrica real', paula, format('select public.save_supplier(%L, ''Cambiada'', ''CN'')', fab), 'no encontrada');
  perform pg_temp.prueba('Almacén no da de alta fábricas', ralm, 'select public.save_supplier(null, ''X fábrica'', ''CN'')', 'Tu rol');
  perform pg_temp.prueba('Sin país no entra', rcom, 'select public.save_supplier(null, ''Sin país'', null)', 'Elige el país');
  perform pg_temp.prueba('Logística da de alta un agente aduanal real', rlog, 'select public.save_specialist(null, ''Agente Real'', ''agente_aduanal'', ''Manzanillo'')');
  select id into esp from public.specialists where name = 'Agente Real';
  perform pg_temp.prueba('Dirección demo da de alta un especialista de prueba', paula, 'select public.save_specialist(null, ''Inspector de ejemplo'', ''inspeccion'')');
  select id into esp_demo from public.specialists where name = 'Inspector de ejemplo';

  -- ── Antes de que la clienta apruebe ──
  perform pg_temp.ve('Antes de aprobar, logística todavía no ve la operación', rlog, 'select count(*) from public.ops_board()', 0);
  perform pg_temp.ve('El asesor real sí la ve (nadie la ha tomado)', rase, 'select count(*) from public.ops_board()', 1);
  perform pg_temp.prueba('Antes de aprobar, compras todavía no puede comprar', rcom,
    format('select public.save_purchase_order(%L, %L, 4000, ''USD'', 18, %L)', real_req, fab, hoy), 'no te toca');
  perform pg_temp.prueba('Ni dirección: la compra a fábrica empieza con la cotización aprobada', rdir,
    format('select public.save_purchase_order(%L, %L, 4000, ''USD'', 18, %L)', real_req, fab, hoy), 'cuando el cliente aprobó');
  perform pg_temp.prueba('El asesor arma y envía la cotización', rase, format(
    'select public.add_supplier_option(%L, ''Fábrica Real A'', 2.5, ''USD'', null, 30, null); select public.save_quote_draft(%L, %L, %L, 18.5, ''DOF'', %L, %L, null)',
    real_req, real_req, items, partes, hoy, hoy + 5));
  select id into q from public.quotes where request_id = real_req;
  perform pg_temp.prueba('Se envía', rase, format('select public.send_quote(%L)', q));
  perform pg_temp.prueba('La clienta aprueba', rcli, format('select public.decide_quote(%L, true, (select total_mxn from public.quotes where id = %L))', q, q));
  insert into pg_temp.t(prueba, ok, detalle) select 'El precio es el total de la cotización: 112,500', total_mxn = 112500, total_mxn::text from public.quotes where id = q;
  perform pg_temp.ve('Ya aprobada, logística ve la operación', rlog, 'select count(*) from public.ops_board()', 1);
  perform pg_temp.ve('Almacén también', ralm, 'select count(*) from public.ops_board()', 1);

  -- ── Separación de prueba y real ──
  perform pg_temp.ve('Dirección real solo ve operaciones reales en el tablero', rdir, 'select count(*) from public.ops_board() where is_demo', 0);
  perform pg_temp.ve('Dirección demo no ve la operación real en el tablero', paula, format('select count(*) from public.ops_board() where request_id = %L', real_req), 0);
  perform pg_temp.ve('Dirección demo sí ve las de prueba', paula, 'select count(*) from public.ops_board()', 3);
  perform pg_temp.prueba('Dirección demo no abre la operación real', paula, format('select public.op_detail(%L)', real_req), 'no te toca');
  perform pg_temp.prueba('Dirección demo no le anota costos', paula, format('select public.add_cost(%L, ''producto'', 1, ''MXN'')', real_req), 'no te toca');
  perform pg_temp.prueba('Asesor demo tampoco', daniel, format('select public.set_next_step(%L, ''Algo'', ''finanzas'', %L)', real_req, hoy), 'no te toca');
  perform pg_temp.prueba('Una cuenta real no usa una fábrica de prueba', rcom,
    format('select public.save_purchase_order(%L, %L, 4000, ''USD'', 18, %L)', real_req, fab_demo, hoy), 'Elige una fábrica');

  -- ── Costos y ganancia ──
  perform pg_temp.prueba('Sin tipo de cambio no entra un costo en dólares', rfin, format('select public.add_cost(%L, ''producto'', 4000, ''USD'')', real_req), 'tipo de cambio');
  perform pg_temp.prueba('Monto cero no entra', rfin, format('select public.add_cost(%L, ''flete'', 0, ''MXN'')', real_req), 'mayor a cero');
  perform pg_temp.prueba('Más de 2 decimales no entra', rfin, format('select public.add_cost(%L, ''flete'', 10.555, ''MXN'')', real_req), '2 decimales');
  perform pg_temp.prueba('Sin concepto no entra', rfin, format('select public.add_cost(%L, null, 10, ''MXN'')', real_req), 'concepto');
  perform pg_temp.prueba('Compras anota el producto en dólares', rcom, format('select public.add_cost(%L, ''producto'', 4000, ''USD'', 18.2, ''Termos'')', real_req), null,
    format('(select amount_mxn = 72800 from public.operation_costs where request_id = %L and concept = ''producto'')', real_req));
  perform pg_temp.prueba('Finanzas anota el flete estimado en pesos', rfin, format('select public.add_cost(%L, ''flete'', 18000, ''MXN'', null, null, true)', real_req));
  perform pg_temp.prueba('Y un costo equivocado', rfin, format('select public.add_cost(%L, ''otro'', 999, ''MXN'')', real_req));
  select id into c_mal from public.operation_costs where amount = 999;
  perform pg_temp.prueba('Anularlo pide motivo', rfin, format('select public.void_cost(%L, '''')', c_mal), 'el motivo');
  perform pg_temp.prueba('Se anula con motivo', rfin, format('select public.void_cost(%L, ''Iba en otra operación'')', c_mal));
  perform pg_temp.prueba('Un costo no se borra', rdir, format('delete from public.operation_costs where id = %L', c_mal), 'permission denied');
  perform pg_temp.prueba('Logística no anota costos', rlog, format('select public.add_cost(%L, ''flete'', 1, ''MXN'')', real_req), 'Tu rol');
  perform pg_temp.ve('Logística no lee costos', rlog, 'select count(*) from public.operation_costs', 0);
  perform pg_temp.ve('Almacén no lee costos', ralm, 'select count(*) from public.operation_costs', 0);
  perform pg_temp.ve('Finanzas sí (los 3, con el anulado)', rfin, 'select count(*) from public.operation_costs', 3);
  perform pg_temp.ve('No hay ganancia por defecto: nadie la ha elegido', rdir, format('select count(*) from public.ops_board() where request_id = %L and profit_mode is null', real_req), 1);
  perform pg_temp.prueba('Una forma de ganancia que no existe no entra', rdir, format('select public.set_profit_mode(%L, ''30%%'')', real_req), 'Elige cómo');
  perform pg_temp.prueba('Dirección elige «servicio aparte»', rdir, format('select public.set_profit_mode(%L, ''servicio_aparte'')', real_req));
  perform pg_temp.prueba('Logística no elige la ganancia', rlog, format('select public.set_profit_mode(%L, ''dentro_del_precio'')', real_req), 'Tu rol');

  -- ── Compra y pagos a fábrica ──
  perform pg_temp.prueba('Sin orden no hay pagos a fábrica', rcom, format('select public.add_supplier_payment(%L, ''Anticipo'', 1200, ''USD'', 18.2)', real_req), 'Primero coloca');
  perform pg_temp.prueba('La orden no lleva fecha futura', rcom, format('select public.save_purchase_order(%L, %L, 4000, ''USD'', 18.2, %L)', real_req, fab, hoy + 3), 'de hoy o antes');
  perform pg_temp.prueba('Logística no coloca órdenes', rlog, format('select public.save_purchase_order(%L, %L, 4000, ''USD'', 18.2, %L)', real_req, fab, hoy), 'Tu rol');
  perform pg_temp.prueba('Compras coloca la orden', rcom, format('select public.save_purchase_order(%L, %L, 4000, ''USD'', 18.2, %L, %L)', real_req, fab, hoy, hoy + 25));
  perform pg_temp.prueba('Y la pasa a producción', rcom, format('select public.set_purchase_status(%L, ''en_produccion'')', real_req));
  perform pg_temp.prueba('Compras programa el anticipo (30%%)', rcom, format('select public.add_supplier_payment(%L, ''Anticipo 30%%'', 1200, ''USD'', 18.2, %L)', real_req, hoy));
  perform pg_temp.prueba('Y el saldo, después de calidad', rcom, format('select public.add_supplier_payment(%L, ''Saldo 70%%'', 2800, ''USD'', 18.2, %L, true)', real_req, hoy + 25));
  select id into sp1 from public.supplier_payments where label like 'Anticipo%'; select id into sp2 from public.supplier_payments where label like 'Saldo%';
  perform pg_temp.ve('Lo programado a la fábrica cuenta como deuda', rdir, format('select supplier_due_mxn::bigint from public.ops_board() where request_id = %L', real_req), 72800);
  -- Orden cancelada: lo pendiente deja de ser deuda, no se paga ni se programa más; guardarla otra vez la reactiva.
  perform pg_temp.prueba('Compras cancela la orden', rcom, format('select public.set_purchase_status(%L, ''cancelada'')', real_req));
  perform pg_temp.ve('Con la orden cancelada, lo pendiente ya no es deuda', rdir, format('select supplier_due_mxn::bigint from public.ops_board() where request_id = %L', real_req), 0);
  perform pg_temp.prueba('Un pago de una orden cancelada no se marca pagado', rfin, format('select public.mark_supplier_paid(%L, %L, ''T0'')', sp1, hoy), 'está cancelada');
  perform pg_temp.prueba('Ni se programan pagos nuevos', rcom, format('select public.add_supplier_payment(%L, ''Extra'', 100, ''USD'', 18.2)', real_req), 'está cancelada');
  perform pg_temp.prueba('Guardar la orden otra vez la vuelve a colocar', rcom, format('select public.save_purchase_order(%L, %L, 4000, ''USD'', 18.2, %L, %L)', real_req, fab, hoy, hoy + 25), null,
    format('(select status = ''colocada'' from public.purchase_orders where request_id = %L)', real_req));
  perform pg_temp.ve('Y sus pagos vuelven a contar', rdir, format('select supplier_due_mxn::bigint from public.ops_board() where request_id = %L', real_req), 72800);
  perform pg_temp.prueba('Vuelve a producción', rcom, format('select public.set_purchase_status(%L, ''en_produccion'')', real_req));
  perform pg_temp.prueba('Guardarla viva no le quita el estado', rcom, format('select public.save_purchase_order(%L, %L, 4000, ''USD'', 18.2, %L, %L)', real_req, fab, hoy, hoy + 25), null,
    format('(select status = ''en_produccion'' from public.purchase_orders where request_id = %L)', real_req));
  perform pg_temp.prueba('Compras no registra un pago como hecho', rcom, format('select public.mark_supplier_paid(%L, %L, ''T1'')', sp1, hoy), 'Tu rol');
  perform pg_temp.prueba('La fecha del pago no es futura', rfin, format('select public.mark_supplier_paid(%L, %L, ''T1'')', sp1, hoy + 1), 'de hoy o antes');
  perform pg_temp.prueba('Finanzas registra el anticipo pagado', rfin, format('select public.mark_supplier_paid(%L, %L, ''SWIFT-001'')', sp1, hoy));
  perform pg_temp.prueba('No se registra dos veces', rfin, format('select public.mark_supplier_paid(%L, %L, ''SWIFT-001'')', sp1, hoy), 'ya estaba');
  perform pg_temp.prueba('Un pago hecho no se anula', rfin, format('select public.void_supplier_payment(%L, ''Error'')', sp1), 'no se anula');
  perform pg_temp.prueba('Con pagos hechos la orden ya no cambia', rcom, format('select public.save_purchase_order(%L, %L, 9000, ''USD'', 18.2, %L)', real_req, fab, hoy), 'ya no cambia');
  perform pg_temp.prueba('El saldo no se paga antes de calidad', rfin, format('select public.mark_supplier_paid(%L, %L, ''SWIFT-002'')', sp2, hoy), 'después de calidad');

  -- ── Calidad ──
  perform pg_temp.prueba('Una cuenta real no usa un especialista de prueba', rlog, format('select public.schedule_inspection(%L, %L, %L)', real_req, hoy, esp_demo), 'del directorio');
  perform pg_temp.prueba('Logística programa la revisión', rlog, format('select public.schedule_inspection(%L, %L)', real_req, hoy));
  perform pg_temp.prueba('No hay dos programadas a la vez', rlog, format('select public.schedule_inspection(%L, %L)', real_req, hoy), 'Ya hay una');
  select id into insp from public.inspections where request_id = real_req;
  perform pg_temp.prueba('Rechazar pide qué se encontró', rlog, format('select public.close_inspection(%L, ''rechazada'', %L)', insp, hoy), 'qué se encontró');
  perform pg_temp.prueba('Se rechaza con nota', rlog, format('select public.close_inspection(%L, ''rechazada'', %L, ''Logo chueco en 40 piezas'')', insp, hoy));
  perform pg_temp.prueba('Con calidad rechazada el saldo sigue sin pagarse', rfin, format('select public.mark_supplier_paid(%L, %L, ''SWIFT-002'')', sp2, hoy), 'después de calidad');
  perform pg_temp.prueba('Segunda revisión', rlog, format('select public.schedule_inspection(%L, %L)', real_req, hoy + 1));
  select id into insp from public.inspections where request_id = real_req and result = 'programada';
  perform pg_temp.prueba('Cerrarla con fecha futura no', rlog, format('select public.close_inspection(%L, ''aprobada'', %L)', insp, hoy + 1), 'de hoy o antes');
  perform pg_temp.prueba('Se aprueba', rlog, format('select public.close_inspection(%L, ''aprobada'', %L)', insp, hoy));
  -- Mismo día: una revisión rechazada anotada después de la aprobada manda. (En la prueba todo va en una transacción:
  -- se recorre su hora de anotado para que sea posterior, como pasa en la vida real.)
  perform pg_temp.prueba('Otra revisión el mismo día', rlog, format('select public.schedule_inspection(%L, %L)', real_req, hoy + 1));
  select id into insp from public.inspections where request_id = real_req and result = 'programada';
  update public.inspections set created_at = now() + interval '1 minute' where id = insp;
  perform pg_temp.prueba('Y sale rechazada', rlog, format('select public.close_inspection(%L, ''rechazada'', %L, ''Costuras abiertas en 12 piezas'')', insp, hoy));
  perform pg_temp.prueba('Con la última del día rechazada, el saldo no se paga', rfin, format('select public.mark_supplier_paid(%L, %L, ''SWIFT-002'')', sp2, hoy), 'después de calidad');
  perform pg_temp.como(rdir); d := public.op_detail(real_req); perform pg_temp.como(null);
  insert into pg_temp.t(prueba, ok, detalle) values ('El detalle pone primero la última del día (la rechazada)', d->'inspections'->0->>'result' = 'rechazada', d->'inspections'->0->>'result');
  perform pg_temp.ve('Y el tablero también', rdir, format('select count(*) from public.ops_board() where request_id = %L and inspection_result = ''rechazada''', real_req), 1);
  perform pg_temp.prueba('Se revisa de nuevo ese día', rlog, format('select public.schedule_inspection(%L, %L)', real_req, hoy + 1));
  select id into insp from public.inspections where request_id = real_req and result = 'programada';
  update public.inspections set created_at = now() + interval '2 minutes' where id = insp;
  perform pg_temp.prueba('Y ahora se aprueba', rlog, format('select public.close_inspection(%L, ''aprobada'', %L)', insp, hoy));
  perform pg_temp.prueba('Ahora sí se registra el saldo pagado', rfin, format('select public.mark_supplier_paid(%L, %L, ''SWIFT-002'')', sp2, hoy));
  perform pg_temp.ve('Logística ve la calidad', rlog, 'select count(*) from public.inspections', 4);
  perform pg_temp.ve('Logística no ve los pagos a fábrica', rlog, 'select count(*) from public.supplier_payments', 0);
  perform pg_temp.ve('Ni la orden con su monto', rlog, 'select count(*) from public.purchase_orders', 0);

  -- ── Envío, aduana, almacén y entrega ──
  perform pg_temp.prueba('La salida no es futura', rlog, format('select public.save_shipment(%L, ''maritimo'', _departed_on => %L)', real_req, hoy + 2), 'de hoy o antes');
  perform pg_temp.prueba('Sin forma de viaje no entra', rlog, format('select public.save_shipment(%L, null)', real_req), 'cómo viaja');
  perform pg_temp.prueba('Almacén no llena el envío', ralm, format('select public.save_shipment(%L, ''maritimo'')', real_req), 'Tu rol');
  perform pg_temp.prueba('Logística guarda el envío con su agente', rlog, format(
    'select public.save_shipment(%L, ''maritimo'', ''MSKU1234567'', ''Ningbo'', ''Manzanillo'', %L, %L, null, null, %L, ''Falta la carta de origen'')', real_req, hoy, hoy + 30, esp));
  perform pg_temp.prueba('Entregar pide quién recibió', ralm, format('select public.save_warehouse(%L, ''Bodega Guadalajara'', %L, 12, null, %L, %L)', real_req, hoy, hoy, hoy), 'quién recibió');
  perform pg_temp.prueba('Almacén registra la entrada', ralm, format('select public.save_warehouse(%L, ''Bodega Guadalajara'', %L, 12, ''2 cajas golpeadas'', %L)', real_req, hoy, hoy + 2));
  perform pg_temp.prueba('Una cuenta no se apropia del envío escribiendo directo', ralm, format('update public.shipments set mode = ''aereo'' where request_id = %L', real_req), 'permission denied');

  -- ── Lo que sigue y equipo ──
  perform pg_temp.prueba('Lo que sigue pide fecha de hoy en adelante', rcom, format('select public.set_next_step(%L, ''Pagar saldo'', ''finanzas'', %L)', real_req, hoy - 5), 'de hoy en adelante');
  perform pg_temp.prueba('Una persona sin ese papel no se asigna', rcom, format('select public.set_next_step(%L, ''Pagar saldo'', ''finanzas'', %L, %L)', real_req, hoy, rlog), 'no tiene ese papel');
  perform pg_temp.prueba('Compras deja lo que sigue a finanzas', rcom, format('select public.set_next_step(%L, ''Pedir factura a la fábrica'', ''finanzas'', %L, %L)', real_req, hoy, rfin));
  perform pg_temp.ve('Finanzas real tiene 1 pendiente', rdir, format('select open_steps from public.team_board() where user_id = %L', rfin), 1);
  perform pg_temp.ve('El equipo real no muestra cuentas de prueba', rdir, 'select count(*) from public.team_board() where full_name in (''Paula Méndez'', ''Daniel Ibarra'')', 0);
  perform pg_temp.ve('Y el de prueba no muestra a nadie real', paula, 'select count(*) from public.team_board()', 2);
  perform pg_temp.prueba('Al poner el siguiente, el anterior queda hecho', rlog, format('select public.set_next_step(%L, ''Mandar carta de origen al agente'', ''logistica'', %L)', real_req, hoy + 1), null,
    format('(select count(*) = 1 from public.next_steps where request_id = %L and done_at is null)', real_req));
  select id into paso from public.next_steps where request_id = real_req and done_at is null;
  perform pg_temp.prueba('Se marca hecho', rlog, format('select public.done_next_step(%L)', paso));
  perform pg_temp.prueba('Y no dos veces', rlog, format('select public.done_next_step(%L)', paso), 'ya estaba hecho');

  -- ── Los números cuadran ──
  -- La clienta paga el anticipo y finanzas lo confirma con el flujo que ya existe.
  select id into i1 from public.installments where quote_id = q and position = 1;
  insert into storage.objects(bucket_id, name, metadata) values ('expedientes', rorg || '/' || real_req || '/c1.pdf', '{"mimetype":"application/pdf","size":10}');
  perform pg_temp.prueba('La clienta reporta el anticipo', rcli, format(
    'select public.report_payment(%L, 60000, public.register_attachment(%L, %L, ''c1.pdf'', ''application/pdf'', 10))', i1, real_req, rorg || '/' || real_req || '/c1.pdf'));
  select id into pay from public.payments where installment_id = i1;
  perform pg_temp.prueba('Finanzas lo confirma', rfin, format('select public.review_payment(%L, true, 60000, ''RASTREO-REAL-1'')', pay));
  perform pg_temp.como(rdir);
  select * into b from public.ops_board() where request_id = real_req;
  begin d := public.op_detail(real_req); exception when others then perform pg_temp.como(null); d := '{}'; insert into pg_temp.t(prueba, ok, detalle) values ('Abrir el detalle', false, sqlerrm); end;
  perform pg_temp.como(null);
  insert into pg_temp.t(prueba, ok, detalle) values
    ('Tablero: precio 112,500', b.price_mxn = 112500, b.price_mxn::text),
    ('Tablero: costo 72,800 + 18,000 = 90,800, sin el anulado', b.cost_mxn = 90800 and b.cost_estimated, b.cost_mxn::text),
    ('Tablero: ganancia 21,700', b.price_mxn - b.cost_mxn = 21700, (b.price_mxn - b.cost_mxn)::text),
    ('Tablero: cobrado 60,000 y por cobrar 52,500 cuando toque', b.collected_mxn = 60000 and b.due_now_mxn = 0 and b.due_later_mxn = 52500,
      b.collected_mxn || ' / ' || b.due_now_mxn || ' / ' || b.due_later_mxn),
    ('Tablero: pagado a fábrica 72,800 de 72,800', b.supplier_paid_mxn = 72800 and b.supplier_total_mxn = 72800 and b.supplier_due_mxn = 0, b.supplier_paid_mxn::text),
    ('Tablero: calidad aprobada, envío, almacén y fábrica', b.inspection_result = 'aprobada' and b.ship_mode = 'maritimo' and b.warehouse = 'Bodega Guadalajara'
      and b.supplier_name = 'Fábrica Real A' and b.profit_mode = 'servicio_aparte', ''),
    ('Detalle y tablero dicen lo mismo de costos', (select sum((c->>'amount_mxn')::numeric) from jsonb_array_elements(d->'costs') c where c->>'voided_at' is null) = b.cost_mxn, ''),
    ('Detalle y tablero dicen lo mismo de lo cobrado', (select sum((i->>'paid_mxn')::numeric) from jsonb_array_elements(d->'installments') i) = b.collected_mxn, ''),
    ('Detalle y tablero dicen lo mismo de pagos a fábrica',
      (select sum((p->>'amount_mxn')::numeric) from jsonb_array_elements(d->'supplier_payments') p where p->>'paid_on' is not null) = b.supplier_paid_mxn, '');
  perform pg_temp.como(rlog);
  select * into b from public.ops_board() where request_id = real_req;
  begin d := public.op_detail(real_req); exception when others then perform pg_temp.como(null); d := '{}'; insert into pg_temp.t(prueba, ok, detalle) values ('Abrir el detalle', false, sqlerrm); end;
  perform pg_temp.como(null);
  insert into pg_temp.t(prueba, ok, detalle) values
    ('Logística ve la operación sin montos', not b.sees_money and b.price_mxn is null and b.cost_mxn is null and b.collected_mxn is null and b.supplier_paid_mxn is null
      and b.supplier_name is null and b.ship_mode = 'maritimo', ''),
    ('Y el detalle tampoco le da montos', d->'costs' = 'null'::jsonb and d->'price_mxn' = 'null'::jsonb and d->'supplier_payments' = 'null'::jsonb
      and d->'purchase_order' = 'null'::jsonb and d->'installments' = 'null'::jsonb and jsonb_array_length(d->'inspections') = 4, '');

  -- ── Lo que ve la clienta no cambió ──
  perform pg_temp.ve('La clienta sigue viendo su solicitud', rcli, 'select count(*) from public.requests', 1);
  perform pg_temp.ve('Pero no la bitácora interna (fábrica, pagos a fábrica, calidad)', rcli,
    format('select count(*) from public.request_events where request_id = %L and kind in (''compra'',''pago_fabrica'',''calidad'',''envio'',''almacen'',''sigue'')', real_req), 0);
  perform pg_temp.ve('El equipo sí la ve', rdir,
    format('select count(*) from public.request_events where request_id = %L and kind in (''compra'',''pago_fabrica'',''calidad'',''envio'',''almacen'',''sigue'')', real_req), 18);
  perform pg_temp.ve('La clienta no ve el nombre de la fábrica en ningún lado', rcli,
    'select count(*) from public.request_events where message like ''%Fábrica Real%''', 0);
  insert into pg_temp.t(prueba, ok, detalle) select 'Cada cambio queda en la bitácora de auditoría', count(*) >= 15, count(*) || ' registros'
    from public.audit_log where table_name in ('operation_costs','purchase_orders','supplier_payments','inspections','shipments','warehouse_entries','next_steps');
  perform pg_temp.ve('La bitácora del equipo real no trae nada de prueba', rdir, 'select count(*) from public.ops_log(200) where code in (select code from public.requests r join public.organizations o on o.id = r.org_id where o.is_demo)', 0);
  perform pg_temp.ve('La de prueba no trae nada real', paula, format('select count(*) from public.ops_log(200) where code = (select code from public.requests where id = %L)', real_req), 0);
end $$;
\ir resultado.sql
