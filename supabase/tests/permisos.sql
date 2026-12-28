-- Pruebas de permisos (R0 + R1). Se ejecutan como postgres y suplantan usuarios demo
-- con request.jwt.claims + rol authenticated/anon, igual que PostgREST.
-- Todo se deshace al final: el bloque termina con una excepción controlada.
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $f$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
end $f$;
create or replace function pg_temp.as_anon() returns void language plpgsql as $f$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
end $f$;
create or replace function pg_temp.as_admin() returns void language plpgsql as $f$
begin
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
end $f$;
create temp table if not exists t_resultados(res jsonb);
truncate t_resultados;
do $$
declare
  r jsonb := '[]';
  ok_ boolean; c bigint; c2 bigint;
  orgA uuid; orgB uuid; reqA uuid;
  fake uuid := gen_random_uuid();
begin
  select org_id into orgA from public.memberships where user_id = 'd0000000-0000-4000-8000-000000000001'::uuid;
  select org_id into orgB from public.memberships where user_id = 'd0000000-0000-4000-8000-000000000003'::uuid;
  begin
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    reqA := public.create_request(orgA, 'se_que_quiero', 'Hoodies 400 g');
    ok_ := ((select status::text from public.requests where id = reqA) = 'borrador');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente autorizador crea un borrador en su organización','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente autorizador crea un borrador en su organización','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    perform public.create_request(orgB, 'se_que_quiero', 'Intento');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente A no puede crear solicitudes en la organización de B','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente A no puede crear solicitudes en la organización de B','ok',sqlerrm ~ 'No perteneces','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000002'::uuid);
    perform public.create_request(orgA, 'se_que_quiero', 'Intento lector');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Usuario lector no puede crear solicitudes','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Usuario lector no puede crear solicitudes','ok',sqlerrm ~ 'solo lectura','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    perform public.save_request_draft(reqA, 'Hoodies 400 g', '{"producto":"Hoodies de algodón"}'::jsonb, array['cantidad'], 'sin_definir', false);
    perform public.submit_request(reqA, '[{"field":"cantidad","question":"¿Cuántas piezas necesitas?"}]'::jsonb);
    ok_ := ((select status::text from public.requests where id = reqA) = 'enviada' and (select count(*) from public.pending_items where request_id = reqA and status='abierto') = 1);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente guarda borrador y envía con un ''no lo sé'' que se vuelve pendiente','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente guarda borrador y envía con un ''no lo sé'' que se vuelve pendiente','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000002'::uuid);
    perform public.answer_pending((select id from public.pending_items where request_id = reqA limit 1), 'mil');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Lector no puede responder pendientes','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Lector no puede responder pendientes','ok',sqlerrm ~ 'solo lectura','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000003'::uuid);
    null;
    ok_ := ((select count(*) from public.requests where id = reqA) = 0 and (select count(*) from public.pending_items where request_id = reqA) = 0 and (select count(*) from public.request_events where request_id = reqA) = 0);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente B no ve la solicitud de A (ni pendientes ni bitácora)','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente B no ve la solicitud de A (ni pendientes ni bitácora)','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000003'::uuid);
    perform public.save_request_draft(reqA, 'x', '{"producto":"x"}'::jsonb, '{}', null, false);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente B no puede editar la solicitud de A','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente B no puede editar la solicitud de A','ok',sqlerrm ~ 'No perteneces','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000003'::uuid);
    perform public.register_attachment(reqA, orgA::text||'/'||reqA::text||'/x.pdf', 'x.pdf', 'application/pdf', 10);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente B no puede subir archivos a la solicitud de A','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente B no puede subir archivos a la solicitud de A','ok',sqlerrm ~ 'No perteneces|Solo el equipo','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000002'::uuid);
    null;
    ok_ := ((select count(*) from public.requests where id = reqA) = 1);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Lector de la misma organización sí ve la solicitud','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Lector de la misma organización sí ve la solicitud','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    insert into public.requests(org_id, created_by, entry_kind, title) values (orgA, auth.uid(), 'se_que_quiero', 'directo');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente no puede insertar directo en la tabla de solicitudes','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente no puede insertar directo en la tabla de solicitudes','ok',sqlerrm ~ 'permission denied for table requests','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    update public.requests set status = 'alcance_definido' where id = reqA;
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente no puede cambiar el estado directo en la tabla','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente no puede cambiar el estado directo en la tabla','ok',sqlerrm ~ 'permission denied for table requests','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    insert into public.staff_roles(user_id, role) values (auth.uid(), 'direccion');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente no puede darse un rol interno insertando en staff_roles','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente no puede darse un rol interno insertando en staff_roles','ok',sqlerrm ~ 'permission denied for table staff_roles','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    perform public.grant_staff_role(auth.uid(), 'direccion');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente no puede darse un rol interno por función','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente no puede darse un rol interno por función','ok',sqlerrm ~ 'Solo el equipo interno','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    perform public.take_request(reqA);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente no puede tomar solicitudes como asesor','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente no puede tomar solicitudes como asesor','ok',sqlerrm ~ 'Solo el equipo interno','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    null;
    ok_ := (public.is_staff() = false);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente normal no es equipo interno (no entra a /admin)','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente normal no es equipo interno (no entra a /admin)','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000004'::uuid);
    perform public.take_request(reqA); perform public.add_internal_note(reqA, 'Nota interna de prueba');
    ok_ := ((select status::text from public.requests where id = reqA) = 'en_revision');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Asesor toma la solicitud y pasa a revisión','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Asesor toma la solicitud y pasa a revisión','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    null;
    ok_ := ((select count(*) from public.internal_notes where request_id = reqA) = 0 and (select count(*) from public.request_events where request_id = reqA and internal) = 0);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente no ve notas internas ni eventos internos','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente no ve notas internas ni eventos internos','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000004'::uuid);
    perform public.define_scope(reqA, 'CN', 'Alcance de prueba');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Asesor no puede cerrar el alcance con pendientes abiertos','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Asesor no puede cerrar el alcance con pendientes abiertos','ok',sqlerrm ~ 'pendientes sin cerrar','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000004'::uuid);
    perform public.request_info(reqA, array['¿Qué colores?']);
    ok_ := ((select status::text from public.requests where id = reqA) = 'info_solicitada' and (select count(*) from public.pending_items where request_id = reqA and status='abierto') = 2);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Asesor pide un dato más','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Asesor pide un dato más','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    perform public.answer_pending(id, 'Respuesta de prueba') from public.pending_items where request_id = reqA and status = 'abierto';
    ok_ := ((select status::text from public.requests where id = reqA) = 'en_revision');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente responde todo y la solicitud vuelve a revisión','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente responde todo y la solicitud vuelve a revisión','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000004'::uuid);
    perform public.resolve_pending(id) from public.pending_items where request_id = reqA and status in ('abierto','respondido');
    perform public.define_scope(reqA, 'CN', 'Alcance de prueba');
    ok_ := ((select status::text from public.requests where id = reqA) = 'alcance_definido' and (select count(*) from public.brief_versions where request_id = reqA and version = 1) = 1);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Asesor cierra pendientes y define el alcance (versión 1)','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Asesor cierra pendientes y define el alcance (versión 1)','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid);
    perform public.save_request_draft(reqA, 'x', '{"producto":"x"}'::jsonb, '{}', null, false);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente ya no puede editar después del alcance','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente ya no puede editar después del alcance','ok',sqlerrm ~ 'ya está en revisión','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_admin();
    update public.brief_versions set summary = 'cambiado' where request_id = reqA;
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','La versión de alcance es inmutable (ni el dueño de la base la cambia)','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','La versión de alcance es inmutable (ni el dueño de la base la cambia)','ok',sqlerrm ~ 'no se modifican','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000004'::uuid);
    perform public.grant_staff_role('d0000000-0000-4000-8000-000000000001'::uuid, 'finanzas');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Asesor no puede dar roles internos','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Asesor no puede dar roles internos','ok',sqlerrm ~ 'Tu rol no permite','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000005'::uuid);
    perform public.grant_staff_role(auth.uid(), 'finanzas');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Dirección no puede cambiarse sus propios roles','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Dirección no puede cambiarse sus propios roles','ok',sqlerrm ~ 'sus propios roles','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000005'::uuid);
    perform public.grant_staff_role('d0000000-0000-4000-8000-000000000004'::uuid, 'sourcing');
    ok_ := ((select count(*) from public.staff_roles where user_id = 'd0000000-0000-4000-8000-000000000004'::uuid and role = 'sourcing') = 1);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Dirección sí puede dar un rol a otra persona del equipo','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Dirección sí puede dar un rol a otra persona del equipo','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_anon();
    perform count(*) from public.requests;
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Visitante sin sesión no puede leer solicitudes','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Visitante sin sesión no puede leer solicitudes','ok',sqlerrm ~ 'permission denied for table requests','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_anon();
    perform public.create_request(orgA, 'se_que_quiero', 'anon');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Visitante sin sesión no puede crear solicitudes','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Visitante sin sesión no puede crear solicitudes','ok',sqlerrm ~ 'permission denied for function create_request','detalle',sqlerrm);
  end;
  begin
    perform pg_temp.as_admin();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', fake, 'authenticated', 'authenticated', 'intruso@ejemplo.test', '', '{"provider":"email"}',
            '{"full_name":"Intruso","is_demo":true,"role":"direccion","staff":["direccion"]}', now(), now());
    ok_ := (not exists (select 1 from public.staff_roles where user_id = fake) and (select is_demo from public.profiles where id = fake) = false and (select role::text from public.memberships where user_id = fake) = 'propietario');
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Registro con metadatos falsos no da rol interno ni marca demo','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Registro con metadatos falsos no da rol interno ni marca demo','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_admin();
    insert into storage.objects(bucket_id, name, owner) values ('expedientes', orgA::text||'/'||reqA::text||'/prueba.pdf', 'd0000000-0000-4000-8000-000000000001'::uuid);
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000003'::uuid); c := (select count(*) from storage.objects where bucket_id='expedientes' and name like orgA::text||'/%');
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000001'::uuid); c2 := (select count(*) from storage.objects where bucket_id='expedientes' and name like orgA::text||'/%');
    ok_ := (c = 0 and c2 = 1);
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Archivo privado: B no ve el archivo de A, A sí','ok',coalesce(ok_,false),'detalle','');
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Archivo privado: B no ve el archivo de A, A sí','ok',false,'detalle','error: '||sqlerrm);
  end;
  begin
    perform pg_temp.as_user('d0000000-0000-4000-8000-000000000003'::uuid);
    insert into storage.objects(bucket_id, name, owner) values ('expedientes', orgA::text||'/'||reqA::text||'/malo.pdf', auth.uid());
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','Cliente B no puede subir a la carpeta de A','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','Cliente B no puede subir a la carpeta de A','ok',sqlerrm ~ 'row-level security','detalle',sqlerrm);
  end;
    raise exception 'deshacer';
  exception when others then
    if sqlerrm <> 'deshacer' then
      r := r || jsonb_build_object('prueba','(corrida)','ok',false,'detalle',sqlerrm);
    end if;
  end;
  perform pg_temp.as_admin();
  insert into t_resultados values (r);
end $$;
select e->>'prueba' as prueba, (e->>'ok')::boolean as ok, e->>'detalle' as detalle
  from t_resultados, jsonb_array_elements(res) with ordinality as x(e, i) order by i;
