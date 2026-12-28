-- Aprobado por el dueño del proyecto el 28 dic 2026. Hace solo dos cosas:
--   A. La solicitud ya no se queda en "Te necesitamos" cuando el cliente ya contestó.
--   B. Cada persona del equipo ve y trabaja solo sus solicitudes, más las enviadas que nadie ha tomado
--      (asesor y sourcing, para poder tomarlas). Dirección y administración técnica conservan todo.
-- No borra ni cambia datos. Se deshace con supabase/reversas/solicitud_y_visibilidad.sql.

-- ───────────────────────── A. solicitud atorada ─────────────────────────
-- "Te necesitamos" depende solo de lo que el cliente puede contestar: las preguntas de su asesor.
create or replace function public._back_to_review(_req uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.requests set status = 'en_revision'
   where id = _req and status = 'info_solicitada' and not exists (
     select 1 from public.pending_items where request_id = _req and status = 'abierto' and origin = 'solicitud_equipo');
  if found then perform public._log(_req, 'en_revision', 'Ya no hay preguntas para ti; vuelve a revisión'); end if;
end $$;

create or replace function public.answer_pending(_item uuid, _answer text)
returns void language plpgsql security definer set search_path = '' as $$
declare p public.pending_items; r public.requests;
begin
  select * into p from public.pending_items where id = _item for update;
  if not found then raise exception 'Pendiente no encontrado.' using errcode = 'P0002'; end if;
  select * into r from public.requests where id = p.request_id for update;
  perform public._require_writer(r.org_id);
  if p.status not in ('abierto','respondido') then raise exception 'Este pendiente ya se cerró.' using errcode = 'P0001'; end if;
  if r.status in ('alcance_definido','cancelada') then raise exception 'El alcance ya se definió.' using errcode = 'P0001'; end if;
  if char_length(trim(coalesce(_answer, ''))) < 1 then raise exception 'Escribe una respuesta.' using errcode = '23514'; end if;
  update public.pending_items set status = 'respondido', answer = left(trim(_answer), 2000),
         answered_by = auth.uid(), answered_at = now() where id = _item;
  perform public._log(r.id, 'respuesta', 'Respondiste: ' || left(p.question, 120));
  perform public._back_to_review(r.id);
end $$;

-- ───────────────────────── B. cada quien ve lo suyo ─────────────────────────
create or replace function public.staff_sees(_req uuid, _advisor uuid, _status public.request_status)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_staff_role(array['direccion','admin_tecnico']::public.staff_role[])
      or (public.is_staff() and _status <> 'borrador' and (
            _advisor = auth.uid()
            or (_advisor is null and public.has_staff_role(array['asesor','sourcing']::public.staff_role[]))));
$$;
create or replace function public.staff_can_see_request(_req uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select public.staff_sees(r.id, r.advisor_id, r.status) from public.requests r where r.id = _req), false);
$$;
create or replace function public.staff_sees_org(_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_staff_role(array['direccion','admin_tecnico']::public.staff_role[])
      or (public.is_staff() and exists (
            select 1 from public.requests r where r.org_id = _org and public.staff_sees(r.id, r.advisor_id, r.status)));
$$;
create or replace function public.staff_sees_profile(_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_staff_role(array['direccion','admin_tecnico']::public.staff_role[])
      or (public.is_staff() and (
            exists (select 1 from public.staff_roles s where s.user_id = _user)
            or exists (select 1 from public.memberships m where m.user_id = _user and public.staff_sees_org(m.org_id))));
$$;
create or replace function public.can_see_request(_req uuid, _uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select _uid = auth.uid() and (
    public.staff_can_see_request(_req)
    or exists (select 1 from public.requests r join public.memberships m on m.org_id = r.org_id
               where r.id = _req and m.user_id = auth.uid()));
$$;
create or replace function public._require_staff_on(_req uuid, _roles public.staff_role[] default null)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._require_staff(_roles);
  if exists (select 1 from public.requests where id = _req) and not public.staff_can_see_request(_req) then
    raise exception 'Esta solicitud no está asignada a ti.' using errcode = '42501';
  end if;
end $$;

alter policy org_read on public.organizations
  using (public.is_member(id) or public.staff_sees_org(id));
alter policy profile_read on public.profiles
  using (id = auth.uid() or public.staff_sees_profile(id) or exists (
    select 1 from public.memberships a join public.memberships b on a.org_id = b.org_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
alter policy membership_read on public.memberships
  using (user_id = auth.uid() or public.is_member(org_id) or public.staff_sees_org(org_id));
alter policy request_read on public.requests
  using (public.is_member(org_id) or public.staff_sees(id, advisor_id, status));
alter policy events_read on public.request_events
  using (public.staff_can_see_request(request_id) or (not internal and public.can_see_request(request_id)));
alter policy notes_read on public.internal_notes
  using (public.staff_can_see_request(request_id));
alter policy expedientes_read on storage.objects
  using (bucket_id = 'expedientes' and (
    exists (select 1 from public.requests r
      where r.id::text = (storage.foldername(name))[2] and r.org_id::text = (storage.foldername(name))[1]
        and public.staff_can_see_request(r.id))
    or exists (
      select 1 from public.memberships m
      where m.user_id = auth.uid() and m.org_id::text = (storage.foldername(name))[1])));
alter policy expedientes_insert on storage.objects
  with check (
    bucket_id = 'expedientes'
    and array_length(storage.foldername(name), 1) = 2
    and exists (
      select 1 from public.requests r
      where r.id::text = (storage.foldername(name))[2]
        and r.org_id::text = (storage.foldername(name))[1]
        and r.status not in ('alcance_definido','cancelada')
        and (public.staff_can_see_request(r.id) or coalesce(public.member_role(r.org_id)::text, 'lector') <> 'lector')
    ));

-- Las acciones del equipo respetan la misma regla. El resto de cada función queda igual.
create or replace function public.take_request(_req uuid, _advisor uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests; _who uuid := coalesce(_advisor, auth.uid());
begin
  perform public._require_staff(array['direccion','asesor','sourcing']::public.staff_role[]);
  if not public.is_staff(_who) then raise exception 'La persona asignada no es del equipo.' using errcode = '22023'; end if;
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_staff_on(_req);
  if r.status in ('borrador','cancelada') then raise exception 'Esta solicitud no está enviada.' using errcode = 'P0001'; end if;
  update public.requests set advisor_id = _who,
         status = case when status = 'enviada' then 'en_revision'::public.request_status else status end
   where id = _req;
  perform public._log(_req, 'asignada', 'Un asesor tomó tu solicitud');
end $$;

create or replace function public.request_info(_req uuid, _questions text[])
returns int language plpgsql security definer set search_path = '' as $$
declare r public.requests; q text; n int := 0;
begin
  perform public._require_staff(array['direccion','asesor','sourcing','especialista']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_staff_on(_req);
  if r.status not in ('enviada','en_revision','info_solicitada') then
    raise exception 'No se puede pedir información en este estado.' using errcode = 'P0001';
  end if;
  foreach q in array coalesce(_questions, '{}') loop
    if char_length(trim(q)) >= 3 then
      insert into public.pending_items(request_id, origin, question, created_by)
      values (_req, 'solicitud_equipo', left(trim(q), 600), auth.uid());
      n := n + 1;
    end if;
  end loop;
  if n = 0 then raise exception 'Escribe al menos una pregunta.' using errcode = '23514'; end if;
  update public.requests set status = 'info_solicitada',
         advisor_id = coalesce(advisor_id, auth.uid()) where id = _req;
  perform public._log(_req, 'info_solicitada', 'Tu asesor necesita ' || n || case when n = 1 then ' dato más' else ' datos más' end);
  return n;
end $$;

create or replace function public.resolve_pending(_item uuid, _discard boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare p public.pending_items;
begin
  perform public._require_staff(array['direccion','asesor','sourcing','especialista']::public.staff_role[]);
  select * into p from public.pending_items where id = _item for update;
  if not found then raise exception 'Pendiente no encontrado.' using errcode = 'P0002'; end if;
  perform public._require_staff_on(p.request_id);
  update public.pending_items set status = case when _discard then 'descartado'::public.pending_status else 'resuelto'::public.pending_status end,
         resolved_by = auth.uid(), resolved_at = now() where id = _item;
  perform public._log(p.request_id, 'pendiente_cerrado', 'Pendiente ' || case when _discard then 'descartado' else 'resuelto' end || ': ' || left(p.question, 120), true);
  perform public._back_to_review(p.request_id);
end $$;

create or replace function public.add_internal_note(_req uuid, _body text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_staff();
  if not exists (select 1 from public.requests where id = _req) then
    raise exception 'Solicitud no encontrada.' using errcode = 'P0002';
  end if;
  perform public._require_staff_on(_req);
  insert into public.internal_notes(request_id, author_id, body) values (_req, auth.uid(), left(trim(_body), 4000));
end $$;

create or replace function public.define_scope(_req uuid, _origin text, _summary text)
returns int language plpgsql security definer set search_path = '' as $$
declare r public.requests; v int;
begin
  perform public._require_staff(array['direccion','asesor','sourcing']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_staff_on(_req);
  if r.status not in ('en_revision','info_solicitada','enviada') then
    raise exception 'Esta solicitud no está en revisión.' using errcode = 'P0001';
  end if;
  if _origin not in ('CN','TR') then raise exception 'Elige China o Turquía como país de búsqueda.' using errcode = '23514'; end if;
  if coalesce(r.brief->>'producto', '') = '' then raise exception 'Falta el producto.' using errcode = '23514'; end if;
  if exists (select 1 from public.pending_items where request_id = _req and status in ('abierto','respondido')) then
    raise exception 'Hay pendientes sin cerrar. Resuélvelos o descártalos antes de definir el alcance.' using errcode = 'P0001';
  end if;
  v := r.scope_version + 1;
  insert into public.brief_versions(request_id, version, brief, origin_country, summary, created_by)
  values (_req, v, r.brief, _origin, trim(_summary), auth.uid());
  update public.requests set status = 'alcance_definido', scope_version = v, origin_country = _origin,
         scope_defined_at = now(), advisor_id = coalesce(advisor_id, auth.uid()) where id = _req;
  perform public._log(_req, 'alcance_definido', 'Alcance definido (versión ' || v || ')');
  return v;
end $$;

create or replace function public.register_attachment(_req uuid, _path text, _name text, _mime text, _size bigint)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.requests; _id uuid;
begin
  select * into r from public.requests where id = _req;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  if not public.staff_can_see_request(_req) then perform public._require_writer(r.org_id); end if;
  if split_part(_path, '/', 1) <> r.org_id::text or split_part(_path, '/', 2) <> r.id::text then
    raise exception 'Ruta de archivo inválida.' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'expedientes' and o.name = _path) then
    raise exception 'El archivo no terminó de subir.' using errcode = 'P0002';
  end if;
  insert into public.attachments(request_id, org_id, storage_path, file_name, mime_type, size_bytes, uploaded_by)
  values (r.id, r.org_id, _path, left(_name, 200), _mime, _size, auth.uid())
  on conflict (storage_path) do update set file_name = excluded.file_name
  returning id into _id;
  perform public._log(r.id, 'adjunto', 'Archivo agregado: ' || left(_name, 120));
  return _id;
end $$;

do $$
declare f text;
begin
  foreach f in array array['staff_sees(uuid, uuid, public.request_status)', 'staff_can_see_request(uuid)',
                           'staff_sees_org(uuid)', 'staff_sees_profile(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['_require_staff_on(uuid, public.staff_role[])', '_back_to_review(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;
