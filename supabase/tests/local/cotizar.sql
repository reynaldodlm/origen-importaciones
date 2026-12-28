-- Pruebas de supabase/propuestas/20261229_cotizar_sin_cuenta.sql. Solo en una base local de pruebas.
\ir ayudas.sql
-- Una cotización de visitante. c = conexión, k = llave del navegador.
create function pg_temp.cot(c text, k text, mail text, tel text default null, sello text default 'sello-de-prueba', b text default '{"producto":"Tazas con logo"}', priv text default 'v1', faltan text default 'cantidad')
returns text language sql as $f$
  select format('select public.create_guest_request(%L, %L, %L, %L, %L, ''CN'', false, ''Nora Prueba'', %L, %L, %L)', sello,
    encode(sha256(convert_to(c, 'UTF8')), 'hex'), encode(sha256(convert_to(k, 'UTF8')), 'hex'), b, array[faltan], mail, tel, priv);
$f$;

begin;
do $$
declare
  anon uuid := '00000000-0000-0000-0000-000000000000';
  lucia uuid := 'd0000000-0000-4000-8000-000000000001'; oscar uuid := 'd0000000-0000-4000-8000-000000000002';
  marina uuid := 'd0000000-0000-4000-8000-000000000003'; daniel uuid := 'd0000000-0000-4000-8000-000000000004';
  almacen uuid := gen_random_uuid(); sinconf uuid := gen_random_uuid();
  orgA uuid; orgB uuid; orgS uuid; g1 uuid; g2 uuid; g3 uuid; tope text := 'Recibimos muchas';
begin
  insert into auth.users(id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data) values
    (almacen, 'almacen@demo.origen.test', now(), '{"skip_org":true}', '{"full_name":"Almacén Prueba"}'),
    (sinconf, 'ajeno@ejemplo.test', null, '{}', '{"full_name":"Sin Confirmar"}');
  insert into public.staff_roles(user_id, role) values (almacen, 'almacen');
  select org_id into orgA from public.memberships where user_id = lucia limit 1;
  select org_id into orgB from public.memberships where user_id = marina limit 1;
  select org_id into orgS from public.memberships where user_id = sinconf limit 1;

  -- Sello
  perform pg_temp.prueba('Sin sello configurado no entra nada', anon, pg_temp.cot('ip1','k1','nora@ejemplo.test'), 'No disponible');
  insert into privado.sellos(nombre, huella) values ('cotizar', sha256(convert_to('sello-de-prueba', 'UTF8')));
  perform pg_temp.prueba('Con un sello falso no entra', anon, pg_temp.cot('ip1','k1','nora@ejemplo.test', null, 'otro'), 'No disponible');
  perform pg_temp.prueba('Con el sello vacío no entra', anon, pg_temp.cot('ip1','k1','nora@ejemplo.test', null, null), 'No disponible');
  perform pg_temp.prueba('Un visitante no lee el sello', anon, 'select * from privado.sellos', 'permission denied');
  perform pg_temp.prueba('Una persona con cuenta no lee el sello', lucia, 'select * from privado.sellos', 'permission denied');

  -- Datos
  perform pg_temp.prueba('Sin aviso de privacidad no se guarda', anon, pg_temp.cot('ip1','k1','nora@ejemplo.test', priv => ''), 'aviso de privacidad');
  perform pg_temp.prueba('Sin contacto no se guarda', anon, pg_temp.cot('ip1','k1',null), 'correo o un WhatsApp');
  perform pg_temp.prueba('Un correo con dos destinatarios no pasa', anon, pg_temp.cot('ip1','k1','a@b.com,c@d.com'), 'correo válido');
  perform pg_temp.prueba('Un campo inventado no pasa', anon, pg_temp.cot('ip1','k1','nora@ejemplo.test', b => '{"producto":"Tazas","org_id":"x"}'), 'Dato desconocido');
  perform pg_temp.prueba('Sin producto no pasa', anon, pg_temp.cot('ip1','k1','nora@ejemplo.test', b => '{}'), 'producto');
  perform pg_temp.prueba('Visitante cotiza sin cuenta', anon, pg_temp.cot('ip1','k1','Nora@Ejemplo.test'), null,
    '(select count(*) = 1 from public.guest_requests where folio ~ ''^COT-[0-9A-F]{8}$'' and contact_email = ''nora@ejemplo.test'' and status = ''nueva'')');
  select id into g1 from public.guest_requests;

  -- Nadie de fuera lee
  perform pg_temp.prueba('El visitante no lee cotizaciones', anon, 'select id from public.guest_requests', 'permission denied');
  perform pg_temp.prueba('El visitante no escribe directo', anon, 'insert into public.guest_requests(folio) values (''x'')', 'permission denied');
  perform pg_temp.ve('Un cliente no ve cotizaciones de visitantes', lucia, 'select count(id) from public.guest_requests', 0);
  perform pg_temp.ve('El asesor sí las ve', daniel, 'select count(id) from public.guest_requests', 1);
  perform pg_temp.ve('Almacén no las ve', almacen, 'select count(id) from public.guest_requests', 0);
  perform pg_temp.prueba('Ni el asesor lee la conexión o la llave', daniel, 'select ip_hash, token_hash from public.guest_requests', 'permission denied');
  perform pg_temp.prueba('Un cliente no la marca', lucia, format('select public.set_guest_status(%L, ''descartada'')', g1), '.');
  perform pg_temp.prueba('El visitante no lista cotizaciones por correo', anon, 'select * from public.my_guest_requests()', 'permission denied');
  perform pg_temp.prueba('Un cliente no llama la función interna', lucia, format('select public._convert_guest(%L, %L, ''[]'')', g1, orgA), 'permission denied');
  perform pg_temp.prueba('Un cliente no borra vencidas', lucia, 'select public.purge_guest_requests()', 'permission denied');
  perform pg_temp.ve('Cotizar no crea solicitudes en ninguna empresa', null, 'select count(*) from public.requests', 4);

  -- Quedarse con ella
  perform pg_temp.prueba('Con otra llave no se reclama', marina, format('select public.claim_guest_by_token(''k9'', %L)', orgB), 'ya no está disponible');
  perform pg_temp.prueba('Con la huella en vez de la llave no se reclama', marina, format('select public.claim_guest_by_token(%L, %L)', encode(sha256('k1'), 'hex'), orgB), 'ya no está disponible');
  perform pg_temp.prueba('Con la llave no se mete en la empresa de otro', marina, format('select public.claim_guest_by_token(''k1'', %L)', orgA), '.');
  perform pg_temp.prueba('Lector no la mete a su empresa', oscar, format('select public.claim_guest_by_token(''k1'', %L)', orgA), 'solo lectura');
  perform pg_temp.prueba('Por correo, quien no es dueño del correo no la reclama', marina, format('select public.claim_guest_by_email(%L, %L)', g1, orgB), 'ya no está disponible');
  perform pg_temp.prueba('Con la llave pasa a su cuenta, con sus pendientes', marina,
    format('select public.claim_guest_by_token(''k1'', %L, ''[{"field":"cantidad","question":"Definir cantidad."},{"field":"otro","question":"Falso"}]'')', orgB), null,
    format('(select count(*) = 1 from public.requests r join public.guest_requests g on g.request_id = r.id where r.org_id = %L and r.status = ''enviada'' and r.title = ''Tazas con logo'' and r.created_by = %L and (select count(*) from public.pending_items p where p.request_id = r.id) = 1)', orgB, marina));
  perform pg_temp.prueba('La llave sirve una sola vez', marina, format('select public.claim_guest_by_token(''k1'', %L)', orgB), 'ya no está disponible');
  perform pg_temp.ve('Otro cliente no ve la solicitud que salió de ahí', lucia, 'select count(*) from public.requests where title = ''Tazas con logo''', 0);

  -- Por correo confirmado
  perform pg_temp.prueba('Cotiza con un correo que alguien registró sin confirmar', anon, pg_temp.cot('ip2','k2','ajeno@ejemplo.test'));
  select id into g2 from public.guest_requests where contact_email = 'ajeno@ejemplo.test';
  perform pg_temp.ve('Con el correo sin confirmar no ve nada', sinconf, 'select count(*) from public.my_guest_requests()', 0);
  perform pg_temp.prueba('Con el correo sin confirmar no la reclama', sinconf, format('select public.claim_guest_by_email(%L, %L)', g2, orgS), 'ya no está disponible');
  update auth.users set email_confirmed_at = now() where id = sinconf;
  perform pg_temp.ve('Con el correo confirmado ve la suya', sinconf, 'select count(*) from public.my_guest_requests()', 1);
  perform pg_temp.ve('Otra persona no la ve', lucia, 'select count(*) from public.my_guest_requests()', 0);
  perform pg_temp.prueba('Con el correo confirmado la reclama', sinconf, format('select public.claim_guest_by_email(%L, %L)', g2, orgS));
  perform pg_temp.prueba('No se reclama dos veces', sinconf, format('select public.claim_guest_by_email(%L, %L)', g2, orgS), 'ya no está disponible');

  -- Vencida y descartada
  perform pg_temp.prueba('Cotiza solo con WhatsApp', anon, pg_temp.cot('ip3','k3',null,'322 000 0000'));
  select id into g3 from public.guest_requests where contact_phone = '3220000000';
  perform pg_temp.prueba('El asesor la marca contactada', daniel, format('select public.set_guest_status(%L, ''contactada'')', g3));
  update public.guest_requests set expires_at = now() - interval '1 day' where id = g3;
  perform pg_temp.prueba('Una vencida no se reclama', marina, format('select public.claim_guest_by_token(''k3'', %L)', orgB), 'ya no está disponible');
  perform pg_temp.prueba('La limpieza borra solo las vencidas', null, 'select public.purge_guest_requests()', null, '(select count(*) = 2 from public.guest_requests)');

  -- Topes. Los tres dan el mismo mensaje.
  for i in 1..5 loop perform pg_temp.prueba('Conexión: entra la ' || i, anon, pg_temp.cot('ip4','a'||i,'uno'||i||'@ejemplo.test')); end loop;
  perform pg_temp.prueba('Conexión: la sexta en una hora no entra', anon, pg_temp.cot('ip4','a6','uno6@ejemplo.test'), tope);
  for i in 1..3 loop perform pg_temp.prueba('Correo: entra la ' || i, anon, pg_temp.cot('ip5'||i,'b'||i,'dos@ejemplo.test')); end loop;
  perform pg_temp.prueba('Correo: la cuarta en un día no entra, aunque cambie de conexión', anon, pg_temp.cot('ip59','b4','DOS@ejemplo.test'), tope);
  perform pg_temp.prueba('Correo de un cliente con cuenta: contesta igual que cualquiera', anon, pg_temp.cot('ip6','c1',(select email from auth.users where id = lucia)));
  update public.guest_requests set created_at = now() - interval '2 hours' where contact_email like 'uno%';
  perform pg_temp.prueba('Pasada la hora, la misma conexión vuelve a entrar', anon, pg_temp.cot('ip4','a7','uno7@ejemplo.test'));
  insert into public.guest_requests(folio, brief, contact_name, contact_email, privacy_version, ip_hash)
    select 'COT-R' || n, '{}', 'Relleno', 'r'||n||'@ejemplo.test', 'v1', encode(sha256(convert_to('r'||n, 'UTF8')), 'hex') from generate_series(1, 500) n;
  perform pg_temp.prueba('Tope de todo el día', anon, pg_temp.cot('ip7','d1','tres@ejemplo.test'), tope);
end $$;
\ir resultado.sql
