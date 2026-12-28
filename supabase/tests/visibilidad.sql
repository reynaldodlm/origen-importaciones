-- Prueba de 20261228223418_solicitud_y_visibilidad con los datos demo. Sirve en local y en la base real:
-- termina SIEMPRE con un error a propósito ("RESULTADOS …"), así nada de lo que hace se guarda.
do $prueba$
declare
  lucia uuid := 'd0000000-0000-4000-8000-000000000001'; marina uuid := 'd0000000-0000-4000-8000-000000000003';
  daniel uuid := 'd0000000-0000-4000-8000-000000000004'; paula uuid := 'd0000000-0000-4000-8000-000000000005';
  s2 uuid; s3 uuid; s4 uuid; s5 uuid; orga uuid; orgb uuid; it uuid; sin uuid;
  n int := 0; mal text := ''; b boolean; e text; f text; quien uuid;
begin
  select id, org_id into s2, orga from public.requests where title like 'Sudaderas%' and created_by in (lucia, marina);
  select id into s3 from public.requests where title like 'Ropa%' and created_by in (lucia, marina);
  select id into s4 from public.requests where title like 'Termos%' and created_by in (lucia, marina);
  select id, org_id into s5, orgb from public.requests where title like 'Lámparas%' and created_by in (lucia, marina);
  insert into storage.objects(bucket_id, name, owner) values ('expedientes', orga||'/'||s2||'/prueba-visibilidad.pdf', lucia);

  create function pg_temp.soy(u uuid) returns void language sql as $f$
    select set_config('request.jwt.claims', case when u is null then '{"role":"anon"}'
             else json_build_object('sub', u, 'role', 'authenticated')::text end, true),
           set_config('role', case when u is null then 'anon' else 'authenticated' end, true); $f$;
  -- Lo que ve quien pregunta: las demo son Lámparas, Ropa, Sudaderas y Termos; sus archivos y si alcanza lo demás de la solicitud dada.
  create function pg_temp.veo() returns text language sql as $f$
    select coalesce(string_agg(left(title, 1), '' order by left(title, 1) collate "C"), '') from public.requests; $f$;
  create function pg_temp.toco(_r uuid) returns int language sql as $f$
    select (select count(*) from public.pending_items where request_id = _r)::int
         + (select count(*) from public.request_events where request_id = _r)::int
         + (select count(*) from public.internal_notes where request_id = _r)::int
         + (select count(*) from public.brief_versions where request_id = _r)::int
         + (select count(*) from public.attachments where request_id = _r)::int
         + (select count(*) from storage.objects where bucket_id = 'expedientes' and name like '%/' || _r || '/%')::int; $f$;

  -- Quién ve qué
  perform pg_temp.soy(daniel);
  n := n + 1; if pg_temp.veo() <> 'LRS' then mal := mal || ' | asesor ve '||pg_temp.veo()||' y no LRS'; end if;
  n := n + 1; if pg_temp.toco(s2) < 5 then mal := mal || ' | asesor no ve el detalle de la suya'; end if;
  n := n + 1; if pg_temp.toco(s4) <> 0 then mal := mal || ' | asesor ve algo de un borrador'; end if;
  perform pg_temp.soy(paula);
  n := n + 1; if pg_temp.veo() <> 'LRST' then mal := mal || ' | dirección ve '||pg_temp.veo(); end if;
  n := n + 1; if (select count(*) from public.profiles) < 5 then mal := mal || ' | dirección no ve todos los perfiles'; end if;
  n := n + 1; if (select count(*) from public.audit_log) = 0 then mal := mal || ' | dirección no ve la bitácora'; end if;
  perform pg_temp.soy(lucia);
  n := n + 1; if pg_temp.veo() <> 'RST' then mal := mal || ' | clienta A ve '||pg_temp.veo(); end if;
  n := n + 1; if pg_temp.toco(s5) <> 0 then mal := mal || ' | clienta A ve algo de B'; end if;
  n := n + 1; if (select count(*) from public.internal_notes) <> 0 then mal := mal || ' | clienta A ve notas internas'; end if;
  n := n + 1; if (select count(*) from storage.objects where name like orga||'/%') < 1 then mal := mal || ' | clienta A no ve su archivo'; end if;
  perform pg_temp.soy(marina);
  n := n + 1; if pg_temp.veo() <> 'L' then mal := mal || ' | clienta B ve '||pg_temp.veo(); end if;
  n := n + 1; if pg_temp.toco(s2) + pg_temp.toco(s3) + pg_temp.toco(s4) <> 0 then mal := mal || ' | clienta B ve algo de A'; end if;
  n := n + 1; if exists (select 1 from public.organizations where id = orga) or exists (select 1 from public.profiles where id = lucia)
    then mal := mal || ' | clienta B ve la empresa o el perfil de A'; end if;
  begin
    n := n + 1; perform pg_temp.soy(null); perform count(*) from public.requests; mal := mal || ' | visitante lee solicitudes';
  exception when insufficient_privilege then null; end;
  foreach f in array array['public.staff_sees_org('''||orga||''')', 'public.staff_can_see_request('''||s2||''')'] loop
    begin
      n := n + 1; perform pg_temp.soy(null); execute 'select '||f; mal := mal || ' | visitante ejecuta '||f;
    exception when insufficient_privilege then null; end;
  end loop;
  begin
    n := n + 1; perform pg_temp.soy(lucia); perform public._back_to_review(s2); mal := mal || ' | clienta ejecuta _back_to_review';
  exception when insufficient_privilege then null; end;

  -- La solicitud avanza al contestar la pregunta del asesor, aunque queden "no lo sé" abiertos
  perform pg_temp.soy(daniel);
  perform public.request_info(s2, array['¿Segunda pregunta de prueba?']);
  perform pg_temp.soy(lucia);
  n := n + 1; if (select count(*) from public.pending_items where request_id = s2 and status = 'abierto' and origin = 'no_lo_se') = 0
    then mal := mal || ' | la demo ya no tiene "no lo sé" abiertos'; end if;
  select id into it from public.pending_items where request_id = s2 and status = 'abierto' and origin = 'solicitud_equipo' limit 1;
  perform public.answer_pending(it, 'Respuesta de prueba');
  n := n + 1; if (select status::text from public.requests where id = s2) <> 'info_solicitada' then mal := mal || ' | avanzó con una pregunta sin contestar'; end if;
  for it in select id from public.pending_items where request_id = s2 and status = 'abierto' and origin = 'solicitud_equipo' loop
    perform public.answer_pending(it, 'Respuesta de prueba');
  end loop;
  n := n + 1; if (select status::text from public.requests where id = s2) <> 'en_revision' then mal := mal || ' | sigue atorada tras contestar'; end if;
  -- y también cuando el asesor cierra su propia pregunta
  perform pg_temp.soy(daniel);
  perform public.request_info(s2, array['¿Pregunta que el asesor descarta?']);
  select id into it from public.pending_items where request_id = s2 and status = 'abierto' and origin = 'solicitud_equipo';
  perform public.resolve_pending(it, true);
  n := n + 1; if (select status::text from public.requests where id = s2) <> 'en_revision' then mal := mal || ' | sigue atorada tras descartar'; end if;
  select id into it from public.pending_items where request_id = s2 and status = 'respondido' limit 1;

  -- Pasan a otra persona: el asesor deja de verlas y de poder tocarlas
  perform pg_temp.soy(paula);
  perform public.take_request(s2, paula); perform public.take_request(s3, paula);
  perform pg_temp.soy(daniel);
  n := n + 1; if pg_temp.veo() <> 'L' then mal := mal || ' | asesor ve '||pg_temp.veo()||' tras reasignar'; end if;
  n := n + 1; if pg_temp.toco(s2) + pg_temp.toco(s3) <> 0 then mal := mal || ' | asesor ve detalle ajeno'; end if;
  n := n + 1; if exists (select 1 from public.organizations where id = orga) or exists (select 1 from public.profiles where id = lucia)
      or exists (select 1 from public.memberships where org_id = orga) then mal := mal || ' | asesor ve la empresa o el perfil de un cliente ajeno'; end if;
  foreach f in array array[
    'public.take_request('''||s2||''')', 'public.request_info('''||s2||''', array[''¿Intento ajeno?''])',
    'public.resolve_pending('''||it||''')', 'public.add_internal_note('''||s2||''', ''Intento'')',
    'public.define_scope('''||s2||''', ''CN'', ''Intento de alcance'')'] loop
    begin
      n := n + 1; execute 'select '||f; mal := mal || ' | asesor pudo '||split_part(f, '(', 1);
    exception when insufficient_privilege then
      get stacked diagnostics e = message_text;
      if e <> 'Esta solicitud no está asignada a ti.' then mal := mal || ' | '||e; end if;
    end;
  end loop;
  begin
    n := n + 1; perform public.register_attachment(s2, orga||'/'||s2||'/prueba-visibilidad.pdf', 'x.pdf', 'application/pdf', 1);
    mal := mal || ' | asesor registró archivo ajeno';
  exception when insufficient_privilege then null; end;
  begin
    n := n + 1; insert into storage.objects(bucket_id, name, owner) values ('expedientes', orga||'/'||s2||'/ajeno.pdf', daniel);
    mal := mal || ' | asesor subió archivo ajeno';
  exception when insufficient_privilege then null; end;

  -- La que nadie ha tomado sí la puede tomar, y sigue viéndola
  perform public.take_request(s5);
  n := n + 1; if not exists (select 1 from public.requests where id = s5 and advisor_id = daniel and status = 'en_revision')
    then mal := mal || ' | asesor no pudo tomar una libre'; end if;
  -- Dirección sigue trabajando cualquiera
  perform pg_temp.soy(paula);
  perform public.add_internal_note(s5, 'Nota de prueba');
  n := n + 1; if not exists (select 1 from public.internal_notes where request_id = s5) then mal := mal || ' | dirección no pudo anotar'; end if;

  perform set_config('role', 'none', true);
  raise exception 'RESULTADOS % pruebas. %', n, case when mal = '' then 'TODO BIEN' else 'FALLA'||mal end;
end $prueba$;
