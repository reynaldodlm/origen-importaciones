-- Pruebas de supabase/propuestas/20261228_auditoria.sql. Solo en una base local de pruebas.
\set ON_ERROR_STOP 1
create temp table t(n serial, prueba text, ok boolean, detalle text);
grant all on t to public; grant all on sequence t_n_seq to public;
create function pg_temp.como(u uuid) returns void language plpgsql as $f$ begin
  perform set_config('role', case when u is null then 'none' else 'authenticated' end, true);
  perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u)::text end, true); end $f$;
-- Corre sql como la persona u. Si motivo es nulo tiene que funcionar; si no, tiene que fallar por ese motivo.
create function pg_temp.prueba(nombre text, u uuid, sql text, motivo text default null, comprobar text default 'true')
returns void language plpgsql as $f$
declare ok_ boolean;
begin
  begin
    perform pg_temp.como(u);
    execute sql;
    perform pg_temp.como(null);
    if motivo is null then execute 'select ' || comprobar into ok_; insert into t(prueba, ok, detalle) values (nombre, coalesce(ok_, false), '');
    else insert into t(prueba, ok, detalle) values (nombre, false, 'se permitió y no debía'); end if;
  exception when others then
    perform pg_temp.como(null);
    insert into t(prueba, ok, detalle) values (nombre, motivo is not null and sqlerrm ~ motivo, sqlerrm);
  end;
end $f$;
-- Lo que ve una persona: resultado de una consulta de conteo.
create function pg_temp.ve(nombre text, u uuid, consulta text, esperado bigint) returns void language plpgsql as $f$
declare n bigint;
begin
  perform pg_temp.como(u); execute consulta into n; perform pg_temp.como(null);
  insert into t(prueba, ok, detalle) values (nombre, n = esperado, 'vio ' || n || ', esperado ' || esperado);
exception when others then
  perform pg_temp.como(null);
  insert into t(prueba, ok, detalle) values (nombre, false, sqlerrm);
end $f$;

begin;
do $$
declare
  lucia uuid := 'd0000000-0000-4000-8000-000000000001'; oscar uuid := 'd0000000-0000-4000-8000-000000000002';
  marina uuid := 'd0000000-0000-4000-8000-000000000003'; daniel uuid := 'd0000000-0000-4000-8000-000000000004';
  paula uuid := 'd0000000-0000-4000-8000-000000000005';
  eva uuid := gen_random_uuid(); almacen uuid := gen_random_uuid();
  sud uuid; ropa uuid; termos uuid; lamp uuid; orgA uuid;
begin
  -- Segunda persona asesora y una de almacén.
  insert into auth.users(id, email, raw_app_meta_data, raw_user_meta_data) values
    (eva, 'eva@demo.origen.test', '{"skip_org":true}', '{"full_name":"Eva Prueba"}'),
    (almacen, 'almacen@demo.origen.test', '{"skip_org":true}', '{"full_name":"Almacén Prueba"}');
  insert into public.staff_roles(user_id, role) values (eva, 'asesor'), (almacen, 'almacen');
  select id, org_id into sud, orgA from public.requests where title like 'Sudaderas%';
  select id into ropa from public.requests where title like 'Ropa%';
  select id into termos from public.requests where title like 'Termos%';
  select id into lamp from public.requests where title like 'Lámparas%';

  -- 1. Ver solo lo asignado
  perform pg_temp.ve('Asesor ve lo suyo y lo que nadie ha tomado', daniel, 'select count(*) from public.requests', 3);
  perform pg_temp.ve('Otra asesora no ve lo que lleva Daniel', eva, 'select count(*) from public.requests', 1);
  perform pg_temp.ve('Otra asesora no ve preguntas de solicitudes ajenas', eva, format('select count(*) from public.pending_items where request_id = %L', sud), 0);
  perform pg_temp.ve('Otra asesora no ve notas internas ajenas', eva, 'select count(*) from public.internal_notes', 0);
  perform pg_temp.ve('Otra asesora no ve el perfil de un cliente ajeno', eva, format('select count(*) from public.profiles where id = %L', lucia), 0);
  perform pg_temp.ve('Otra asesora no ve la empresa de un cliente ajeno', eva, format('select count(*) from public.organizations where id = %L', orgA), 0);
  perform pg_temp.ve('Almacén no ve nada sin asignación', almacen, 'select count(*) from public.requests', 0);
  perform pg_temp.ve('Dirección ve todo lo enviado', paula, 'select count(*) from public.requests', 3);
  perform pg_temp.ve('Nadie del equipo ve un borrador del cliente', paula, format('select count(*) from public.requests where id = %L', termos), 0);
  perform pg_temp.ve('El cliente sigue viendo su borrador', lucia, format('select count(*) from public.requests where id = %L', termos), 1);
  perform pg_temp.ve('Lector ve las tres de su organización', oscar, 'select count(*) from public.requests', 3);
  perform pg_temp.ve('Otro cliente solo ve la suya', marina, 'select count(*) from public.requests', 1);
  perform pg_temp.ve('Nadie averigua si otra persona es del equipo', marina, format('select public.is_staff(%L)::int', paula), 0);

  -- 5. Asignación
  perform pg_temp.prueba('Otra asesora no pide datos en una solicitud ajena', eva, format('select public.request_info(%L, array[''¿Color?''])', sud), 'no está asignada a ti');
  perform pg_temp.prueba('Otra asesora no se queda con una solicitud ajena', eva, format('select public.take_request(%L)', sud), 'Solo dirección');
  perform pg_temp.prueba('Asesor no asigna a otra persona', daniel, format('select public.take_request(%L, %L)', lamp, eva), 'Solo dirección');
  perform pg_temp.prueba('Asesor suma a almacén a su solicitud', daniel, format('select public.set_request_staff(%L, %L)', sud, almacen));
  perform pg_temp.ve('Almacén ya ve esa solicitud y ninguna más', almacen, 'select count(*) from public.requests', 1);
  perform pg_temp.prueba('Almacén no define alcance', almacen, format('select public.define_scope(%L, ''CN'', ''Resumen de prueba'')', sud), 'Tu rol no permite');
  perform pg_temp.prueba('Dirección reasigna a otra asesora', paula, format('select public.take_request(%L, %L)', lamp, eva), null,
    format('(select advisor_id = %L and status = ''en_revision'' from public.requests where id = %L)', eva, lamp));
  perform pg_temp.ve('Daniel deja de ver la que ahora lleva Eva', daniel, format('select count(*) from public.requests where id = %L', lamp), 0);
  perform pg_temp.ve('El cliente ve el nombre de quien lo atiende', marina, format('select (public.advisor_name(%L) = ''Eva Prueba'')::int', lamp), 1);
  perform pg_temp.ve('Otro cliente no ve ese nombre', lucia, format('select (public.advisor_name(%L) is null)::int', lamp), 1);

  -- 2 y 3. Pendientes
  perform pg_temp.prueba('Al contestar la última pregunta, la solicitud vuelve a revisión', lucia,
    format('select public.answer_pending(id, ''Más de M y L'') from public.pending_items where request_id = %L and origin = ''solicitud_equipo''', sud), null,
    format('(select status = ''en_revision'' from public.requests where id = %L)', sud));
  perform pg_temp.prueba('El asesor guarda la respuesta de un "no lo sé"', daniel,
    format('select public.resolve_pending(id, false, ''NOM-004'') from public.pending_items where request_id = %L and field_key = ''normas''', sud), null,
    format('(select answer = ''NOM-004'' and status = ''resuelto'' from public.pending_items where request_id = %L and field_key = ''normas'')', sud));
  perform pg_temp.prueba('Un pendiente cerrado no se vuelve a cerrar', daniel,
    format('select public.resolve_pending(id, true) from public.pending_items where request_id = %L and field_key = ''normas''', sud), 'ya se cerró');
  perform pg_temp.prueba('La llamada actual de la app (sin respuesta) sigue sirviendo', daniel,
    format('select public.resolve_pending(_item => id, _discard => false) from public.pending_items where request_id = %L and status in (''abierto'',''respondido'')', sud));
  perform pg_temp.prueba('La versión de alcance congela preguntas y respuestas', daniel,
    format('select public.define_scope(%L, ''CN'', ''Sudaderas 400 g, 1,200 piezas'')', sud), null,
    format('(select answers @> ''[{"campo":"normas","respuesta":"NOM-004"}]'' and jsonb_array_length(answers) = 3 from public.brief_versions where request_id = %L and version = 1)', sud));

  -- 4. Reabrir y cancelar
  perform pg_temp.prueba('Cliente no reabre un alcance', lucia, format('select public.reopen_scope(%L, ''cambio'')', sud), 'Solo el equipo');
  perform pg_temp.prueba('Asesor reabre y define la versión 2', daniel, format('select public.reopen_scope(%L, ''Cambió la cantidad''), public.define_scope(%L, ''CN'', ''Sudaderas 400 g, 2,000 piezas'')', sud, sud), null,
    format('(select count(*) = 2 from public.brief_versions where request_id = %L)', sud));
  perform pg_temp.prueba('Lector no cancela', oscar, format('select public.cancel_request(%L)', termos), 'solo lectura');
  perform pg_temp.prueba('Cliente no cancela solo un alcance ya definido', lucia, format('select public.cancel_request(%L)', sud), 'Pide a tu asesor');
  perform pg_temp.prueba('Otro cliente no cancela', marina, format('select public.cancel_request(%L)', termos), 'Solo el equipo');
  perform pg_temp.prueba('Cliente cancela la suya', marina, format('select public.cancel_request(%L, ''Ya no la necesito'')', lamp), null,
    format('(select status = ''cancelada'' and cancelled_at is not null from public.requests where id = %L)', lamp));

  -- 6. Archivos
  insert into storage.objects(bucket_id, name, metadata) values
    ('expedientes', orgA || '/' || termos || '/a.pdf', '{"mimetype":"application/pdf","size":1234}');
  perform pg_temp.prueba('El tipo y tamaño salen del almacenamiento', lucia,
    format('select public.register_attachment(%L, %L, ''a.pdf'', ''image/png'', 1)', termos, orgA || '/' || termos || '/a.pdf'), null,
    format('(select mime_type = ''application/pdf'' and size_bytes = 1234 from public.attachments where request_id = %L)', termos));
  perform pg_temp.ve('El cliente ve su archivo', lucia, 'select count(*) from storage.objects', 1);
  perform pg_temp.ve('El equipo no ve archivos de un borrador', paula, 'select count(*) from storage.objects', 0);
  perform pg_temp.ve('Otro cliente no ve ese archivo', marina, 'select count(*) from storage.objects', 0);
  perform pg_temp.prueba('Lector no sube archivos', oscar,
    format('insert into storage.objects(bucket_id, name) values (''expedientes'', %L)', orgA || '/' || termos || '/b.pdf'), 'row-level security');
  perform pg_temp.prueba('No se registran archivos con el alcance definido', lucia,
    format('select public.register_attachment(%L, %L, ''a.pdf'', ''application/pdf'', 1)', sud, orgA || '/' || sud || '/a.pdf'), 'ya no recibe archivos');

  -- 7. Encargo
  perform pg_temp.prueba('El servidor rechaza datos inventados', lucia,
    format('select public.save_request_draft(%L, ''x'', ''{"producto":"x","margen":"30"}'', ''{}'', null, false)', termos), 'Dato desconocido');
  perform pg_temp.prueba('El servidor rechaza un precio sin moneda', lucia,
    format('select public.save_request_draft(%L, ''x'', ''{"producto":"x","precio_objetivo":{"monto":"12"}}'', ''{}'', null, false)', termos), 'monto y moneda');
  perform pg_temp.prueba('Solo lo marcado como "no lo sé" se vuelve pendiente', lucia,
    format('select public.submit_request(%L, ''[{"field":"cantidad","question":"Definir cantidad."},{"field":"inventado","question":"Relleno falso."}]'')', termos), null,
    format('(select count(*) = 1 from public.pending_items where request_id = %L)', termos));
end $$;
\pset format unaligned
\pset fieldsep ' | '
select case when ok then 'bien' else 'FALLA' end as r, prueba, detalle from t order by n;
select count(*) filter (where ok) || ' de ' || count(*) || ' pruebas bien' from t;
do $$ begin if exists (select 1 from t where not ok) then raise exception 'Hay pruebas que fallan.'; end if; end $$;
rollback;
