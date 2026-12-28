import sys
A="'d0000000-0000-4000-8000-000000000001'::uuid"
L="'d0000000-0000-4000-8000-000000000002'::uuid"
B="'d0000000-0000-4000-8000-000000000003'::uuid"
ADV="'d0000000-0000-4000-8000-000000000004'::uuid"
DIR="'d0000000-0000-4000-8000-000000000005'::uuid"
out=[]
def q(s): return s.replace("'","''")
def as_(u): return "perform pg_temp.as_user(%s);"%u if u not in ("anon","admin") else ("perform pg_temp.as_anon();" if u=="anon" else "perform pg_temp.as_admin();")
# Cada rechazo exige SU motivo: un error cualquiera (un nombre mal escrito, por ejemplo) ya no cuenta como aprobado.
def fail(name, user, body, motivo):
    out.append(f"""  begin
    {as_(user)}
    {body}
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','{q(name)}','ok',false,'detalle','se permitió y no debía');
  exception when others then
    r := r || jsonb_build_object('prueba','{q(name)}','ok',sqlerrm ~ '{q(motivo)}','detalle',sqlerrm);
  end;""")
def ok(name, user, body, check, detail="''"):
    out.append(f"""  begin
    {as_(user)}
    {body}
    ok_ := ({check});
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','{q(name)}','ok',coalesce(ok_,false),'detalle',{detail});
  exception when others then
    perform pg_temp.as_admin();
    r := r || jsonb_build_object('prueba','{q(name)}','ok',false,'detalle','error: '||sqlerrm);
  end;""")

# --- R1 completo + aislamiento ---
ok("Cliente autorizador crea un borrador en su organización", A,
   "reqA := public.create_request(orgA, 'se_que_quiero', 'Hoodies 400 g');",
   "(select status::text from public.requests where id = reqA) = 'borrador'")
fail("Cliente A no puede crear solicitudes en la organización de B", A,
   "perform public.create_request(orgB, 'se_que_quiero', 'Intento');",
   "No perteneces")
fail("Usuario lector no puede crear solicitudes", L,
   "perform public.create_request(orgA, 'se_que_quiero', 'Intento lector');",
   "solo lectura")
ok("Cliente guarda borrador y envía con un 'no lo sé' que se vuelve pendiente", A,
   """perform public.save_request_draft(reqA, 'Hoodies 400 g', '{"producto":"Hoodies de algodón"}'::jsonb, array['cantidad'], 'sin_definir', false);
    perform public.submit_request(reqA, '[{"field":"cantidad","question":"¿Cuántas piezas necesitas?"}]'::jsonb);""",
   "(select status::text from public.requests where id = reqA) = 'enviada' and (select count(*) from public.pending_items where request_id = reqA and status='abierto') = 1")
fail("Lector no puede responder pendientes", L,
   "perform public.answer_pending((select id from public.pending_items where request_id = reqA limit 1), 'mil');",
   "solo lectura")
ok("Cliente B no ve la solicitud de A (ni pendientes ni bitácora)", B, "null;",
   "(select count(*) from public.requests where id = reqA) = 0 and (select count(*) from public.pending_items where request_id = reqA) = 0 and (select count(*) from public.request_events where request_id = reqA) = 0")
fail("Cliente B no puede editar la solicitud de A", B,
   """perform public.save_request_draft(reqA, 'x', '{"producto":"x"}'::jsonb, '{}', null, false);""",
   "No perteneces")
fail("Cliente B no puede subir archivos a la solicitud de A", B,
   "perform public.register_attachment(reqA, orgA::text||'/'||reqA::text||'/x.pdf', 'x.pdf', 'application/pdf', 10);",
   "No perteneces|Solo el equipo")
ok("Lector de la misma organización sí ve la solicitud", L, "null;",
   "(select count(*) from public.requests where id = reqA) = 1")
fail("Cliente no puede insertar directo en la tabla de solicitudes", A,
   "insert into public.requests(org_id, created_by, entry_kind, title) values (orgA, auth.uid(), 'se_que_quiero', 'directo');",
   "permission denied for table requests")
fail("Cliente no puede cambiar el estado directo en la tabla", A,
   "update public.requests set status = 'alcance_definido' where id = reqA;",
   "permission denied for table requests")
fail("Cliente no puede darse un rol interno insertando en staff_roles", A,
   "insert into public.staff_roles(user_id, role) values (auth.uid(), 'direccion');",
   "permission denied for table staff_roles")
fail("Cliente no puede darse un rol interno por función", A,
   "perform public.grant_staff_role(auth.uid(), 'direccion');",
   "Solo el equipo interno")
fail("Cliente no puede tomar solicitudes como asesor", A,
   "perform public.take_request(reqA);",
   "Solo el equipo interno")
ok("Cliente normal no es equipo interno (no entra a /admin)", A, "null;", "public.is_staff() = false")
ok("Asesor toma la solicitud y pasa a revisión", ADV,
   "perform public.take_request(reqA); perform public.add_internal_note(reqA, 'Nota interna de prueba');",
   "(select status::text from public.requests where id = reqA) = 'en_revision'")
ok("Cliente no ve notas internas ni eventos internos", A, "null;",
   "(select count(*) from public.internal_notes where request_id = reqA) = 0 and (select count(*) from public.request_events where request_id = reqA and internal) = 0")
fail("Asesor no puede cerrar el alcance con pendientes abiertos", ADV,
   "perform public.define_scope(reqA, 'CN', 'Alcance de prueba');",
   "pendientes sin cerrar")
ok("Asesor pide un dato más", ADV,
   "perform public.request_info(reqA, array['¿Qué colores?']);",
   "(select status::text from public.requests where id = reqA) = 'info_solicitada' and (select count(*) from public.pending_items where request_id = reqA and status='abierto') = 2")
ok("Cliente responde todo y la solicitud vuelve a revisión", A,
   """perform public.answer_pending(id, 'Respuesta de prueba') from public.pending_items where request_id = reqA and status = 'abierto';""",
   "(select status::text from public.requests where id = reqA) = 'en_revision'")
ok("Asesor cierra pendientes y define el alcance (versión 1)", ADV,
   """perform public.resolve_pending(id) from public.pending_items where request_id = reqA and status in ('abierto','respondido');
    perform public.define_scope(reqA, 'CN', 'Alcance de prueba');""",
   "(select status::text from public.requests where id = reqA) = 'alcance_definido' and (select count(*) from public.brief_versions where request_id = reqA and version = 1) = 1")
fail("Cliente ya no puede editar después del alcance", A,
   """perform public.save_request_draft(reqA, 'x', '{"producto":"x"}'::jsonb, '{}', null, false);""",
   "ya está en revisión")
fail("La versión de alcance es inmutable (ni el dueño de la base la cambia)", "admin",
   "update public.brief_versions set summary = 'cambiado' where request_id = reqA;",
   "no se modifican")
fail("Asesor no puede dar roles internos", ADV,
   "perform public.grant_staff_role(%s, 'finanzas');" % A,
   "Tu rol no permite")
fail("Dirección no puede cambiarse sus propios roles", DIR,
   "perform public.grant_staff_role(auth.uid(), 'finanzas');",
   "sus propios roles")
ok("Dirección sí puede dar un rol a otra persona del equipo", DIR,
   "perform public.grant_staff_role(%s, 'sourcing');" % ADV,
   "(select count(*) from public.staff_roles where user_id = %s and role = 'sourcing') = 1" % ADV)
fail("Visitante sin sesión no puede leer solicitudes", "anon",
   "perform count(*) from public.requests;",
   "permission denied for table requests")
fail("Visitante sin sesión no puede crear solicitudes", "anon",
   "perform public.create_request(orgA, 'se_que_quiero', 'anon');",
   "permission denied for function create_request")
ok("Registro con metadatos falsos no da rol interno ni marca demo", "admin",
   """insert into auth.users (instance_id, id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', fake, 'authenticated', 'authenticated', 'intruso@ejemplo.test', '', '{"provider":"email"}',
            '{"full_name":"Intruso","is_demo":true,"role":"direccion","staff":["direccion"]}', now(), now());""",
   "not exists (select 1 from public.staff_roles where user_id = fake) and (select is_demo from public.profiles where id = fake) = false and (select role::text from public.memberships where user_id = fake) = 'propietario'")
ok("Archivo privado: B no ve el archivo de A, A sí", "admin",
   """insert into storage.objects(bucket_id, name, owner) values ('expedientes', orgA::text||'/'||reqA::text||'/prueba.pdf', %s);
    perform pg_temp.as_user(%s); c := (select count(*) from storage.objects where bucket_id='expedientes' and name like orgA::text||'/%%');
    perform pg_temp.as_user(%s); c2 := (select count(*) from storage.objects where bucket_id='expedientes' and name like orgA::text||'/%%');""" % (A, B, A),
   "c = 0 and c2 = 1")
fail("Cliente B no puede subir a la carpeta de A", B,
   "insert into storage.objects(bucket_id, name, owner) values ('expedientes', orgA::text||'/'||reqA::text||'/malo.pdf', auth.uid());",
   "row-level security")

sql = """-- Pruebas de permisos (R0 + R1). Se ejecutan como postgres y suplantan usuarios demo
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
  select org_id into orgA from public.memberships where user_id = %s;
  select org_id into orgB from public.memberships where user_id = %s;
  begin
%s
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
""" % (A, B, "\n".join(out))
open(sys.argv[1],'w').write(sql)
