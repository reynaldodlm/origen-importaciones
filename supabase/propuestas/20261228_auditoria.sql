-- PROPUESTA DE LA AUDITORÍA DEL 28 DIC 2026. NO ESTÁ APLICADA EN NINGUNA BASE.
-- Los puntos 1 y 2 ya se aplicaron aparte en 20261228223418_solicitud_y_visibilidad.sql; esta se aplica encima.
-- Vive fuera de supabase/migrations a propósito, para que ningún despliegue la aplique solo.
-- Cuando se apruebe: moverla a supabase/migrations con su fecha y aplicarla.
-- Se prueba en un PostgreSQL vacío con supabase/tests/local/correr.sh.
--
-- Qué arregla
--   1. Cada colaborador ve solo lo asignado. Dirección y administración técnica ven todo lo enviado.
--   2. La solicitud ya no se queda en "Te necesitamos" cuando el cliente ya contestó.
--   3. La respuesta a un "no lo sé" se guarda, y queda congelada en la versión de alcance.
--   4. Se puede reabrir un alcance (versión nueva) y cancelar una solicitud.
--   5. Un asesor no le quita solicitudes a otro.
--   6. El tipo y tamaño de cada archivo salen del almacenamiento, no de lo que diga el navegador.
--   7. El servidor también valida el encargo, no solo la app.
--   8. Bitácora más completa, índices que faltaban y políticas más rápidas.

begin;

-- ───────────────────────── 1. ver solo lo asignado ─────────────────────────
-- Personas del equipo que participan en una solicitud además de su asesor.
create table public.request_staff (
  request_id uuid not null references public.requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  added_by uuid references auth.users(id) on delete set null,
  added_at timestamptz not null default now(),
  primary key (request_id, user_id)
);
create index request_staff_user_idx on public.request_staff(user_id);
create index request_staff_added_by_idx on public.request_staff(added_by);
alter table public.request_staff enable row level security;
revoke all on public.request_staff from anon, authenticated;
grant select on public.request_staff to authenticated;

-- Los ayudantes solo contestan sobre quien pregunta, nunca sobre otra persona.
create or replace function public.is_staff(_uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_roles s where s.user_id = _uid and s.user_id = auth.uid() and s.active);
$$;
create or replace function public.has_staff_role(_roles public.staff_role[], _uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_roles s
                 where s.user_id = _uid and s.user_id = auth.uid() and s.active and s.role = any(_roles));
$$;
create or replace function public.is_member(_org uuid, _uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships m where m.org_id = _org and m.user_id = _uid and m.user_id = auth.uid());
$$;
create or replace function public.member_role(_org uuid, _uid uuid default auth.uid())
returns public.org_role language sql stable security definer set search_path = '' as $$
  select m.role from public.memberships m where m.org_id = _org and m.user_id = _uid and m.user_id = auth.uid();
$$;

-- Regla única de visibilidad del equipo. Un borrador del cliente todavía no es de nadie del equipo.
create or replace function public.staff_sees(_req uuid, _advisor uuid, _status public.request_status)
returns boolean language sql stable security definer set search_path = '' as $$
  select _status <> 'borrador' and public.is_staff() and (
    _advisor = auth.uid()
    or public.has_staff_role(array['direccion','admin_tecnico']::public.staff_role[])
    or (_advisor is null and public.has_staff_role(array['asesor','sourcing']::public.staff_role[]))
    or exists (select 1 from public.request_staff x where x.request_id = _req and x.user_id = auth.uid())
  );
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
  select public.is_staff() and (
    exists (select 1 from public.staff_roles s where s.user_id = _user)
    or exists (select 1 from public.memberships m where m.user_id = _user and public.staff_sees_org(m.org_id)));
$$;
create or replace function public.can_see_request(_req uuid, _uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select _uid = auth.uid() and (
    public.staff_can_see_request(_req)
    or exists (select 1 from public.requests r join public.memberships m on m.org_id = r.org_id
               where r.id = _req and m.user_id = auth.uid()));
$$;

drop policy org_read on public.organizations;
create policy org_read on public.organizations for select to authenticated
  using (public.is_member(id) or public.staff_sees_org(id));
drop policy profile_read on public.profiles;
create policy profile_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.staff_sees_profile(id) or exists (
    select 1 from public.memberships a join public.memberships b on a.org_id = b.org_id
    where a.user_id = (select auth.uid()) and b.user_id = profiles.id));
drop policy membership_read on public.memberships;
create policy membership_read on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or public.is_member(org_id) or public.staff_sees_org(org_id));
drop policy staff_read on public.staff_roles;
create policy staff_read on public.staff_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
drop policy request_read on public.requests;
create policy request_read on public.requests for select to authenticated
  using (public.is_member(org_id) or public.staff_sees(id, advisor_id, status));
drop policy events_read on public.request_events;
create policy events_read on public.request_events for select to authenticated
  using (public.staff_can_see_request(request_id) or (not internal and public.can_see_request(request_id)));
drop policy notes_read on public.internal_notes;
create policy notes_read on public.internal_notes for select to authenticated
  using (public.staff_can_see_request(request_id));
create policy request_staff_read on public.request_staff for select to authenticated
  using (public.staff_can_see_request(request_id));

-- Quien ve la solicitud ve sus archivos. La política de requests ya decide quién la ve.
drop policy expedientes_read on storage.objects;
create policy expedientes_read on storage.objects for select to authenticated
  using (bucket_id = 'expedientes' and exists (
    select 1 from public.requests r
    where r.id::text = (storage.foldername(name))[2] and r.org_id::text = (storage.foldername(name))[1]));
drop policy expedientes_insert on storage.objects;
create policy expedientes_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'expedientes'
    and array_length(storage.foldername(name), 1) = 2
    and exists (
      select 1 from public.requests r
      where r.id::text = (storage.foldername(name))[2]
        and r.org_id::text = (storage.foldername(name))[1]
        and r.status not in ('alcance_definido','cancelada')
        and (public.staff_can_see_request(r.id) or coalesce(public.member_role(r.org_id)::text, 'lector') <> 'lector')));

create or replace function public._require_staff_on(_req uuid, _roles public.staff_role[] default null)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._require_staff(_roles);
  if not public.staff_can_see_request(_req) then
    raise exception 'Esta solicitud no está asignada a ti.' using errcode = '42501';
  end if;
end $$;

-- El cliente sabe quién lo atiende, sin ver el teléfono ni el resto del perfil.
create or replace function public.advisor_name(_req uuid)
returns text language sql stable security definer set search_path = '' as $$
  select p.full_name from public.requests r join public.profiles p on p.id = r.advisor_id
  where r.id = _req and public.can_see_request(_req);
$$;

create or replace function public.set_request_staff(_req uuid, _user uuid, _on boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests;
begin
  perform public._require_staff_on(_req);
  select * into r from public.requests where id = _req for update;
  if r.advisor_id is distinct from auth.uid() and not public.has_staff_role(array['direccion']::public.staff_role[]) then
    raise exception 'Solo su asesor o dirección suman personas a esta solicitud.' using errcode = '42501';
  end if;
  if _on then
    if not exists (select 1 from public.staff_roles s where s.user_id = _user and s.active) then
      raise exception 'La persona no es del equipo.' using errcode = '22023';
    end if;
    insert into public.request_staff(request_id, user_id, added_by) values (_req, _user, auth.uid()) on conflict do nothing;
  else
    delete from public.request_staff where request_id = _req and user_id = _user;
  end if;
  perform public._log(_req, 'participantes', case when _on then 'Se sumó una persona del equipo' else 'Se quitó una persona del equipo' end, true);
end $$;

-- ───────────────────────── 2 y 3. pendientes ─────────────────────────
alter table public.brief_versions add column answers jsonb not null default '[]'::jsonb;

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
  if r.status = 'cancelada' then raise exception 'Esta solicitud está cancelada.' using errcode = 'P0001'; end if;
  if r.status = 'alcance_definido' then raise exception 'El alcance ya se definió.' using errcode = 'P0001'; end if;
  if char_length(trim(coalesce(_answer, ''))) < 1 then raise exception 'Escribe una respuesta.' using errcode = '23514'; end if;
  update public.pending_items set status = 'respondido', answer = left(trim(_answer), 2000),
         answered_by = auth.uid(), answered_at = now() where id = _item;
  perform public._log(r.id, 'respuesta', 'Respondiste: ' || left(p.question, 120));
  perform public._back_to_review(r.id);
end $$;

-- El asesor puede escribir la respuesta que acordó con el cliente al cerrar el pendiente.
drop function public.resolve_pending(uuid, boolean);
create function public.resolve_pending(_item uuid, _discard boolean default false, _answer text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare p public.pending_items; r public.requests; _a text := nullif(trim(coalesce(_answer, '')), '');
begin
  select * into p from public.pending_items where id = _item for update;
  if not found then raise exception 'Pendiente no encontrado.' using errcode = 'P0002'; end if;
  perform public._require_staff_on(p.request_id, array['direccion','asesor','sourcing','especialista']::public.staff_role[]);
  select * into r from public.requests where id = p.request_id for update;
  if p.status not in ('abierto','respondido') then raise exception 'Este pendiente ya se cerró.' using errcode = 'P0001'; end if;
  if r.status in ('alcance_definido','cancelada') then raise exception 'Esta solicitud ya no admite cambios.' using errcode = 'P0001'; end if;
  update public.pending_items
     set status = case when _discard then 'descartado'::public.pending_status else 'resuelto'::public.pending_status end,
         answer = case when _discard then answer else coalesce(left(_a, 2000), answer) end,
         answered_by = case when _discard or _a is null then answered_by else auth.uid() end,
         answered_at = case when _discard or _a is null then answered_at else now() end,
         resolved_by = auth.uid(), resolved_at = now()
   where id = _item;
  perform public._log(p.request_id, 'pendiente_cerrado', 'Pendiente ' || case when _discard then 'descartado' else 'resuelto' end || ': ' || left(p.question, 120), true);
  perform public._back_to_review(p.request_id);
end $$;

create or replace function public.define_scope(_req uuid, _origin text, _summary text)
returns int language plpgsql security definer set search_path = '' as $$
declare r public.requests; v int; _ans jsonb;
begin
  perform public._require_staff_on(_req, array['direccion','asesor','sourcing']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if r.status not in ('en_revision','info_solicitada','enviada') then
    raise exception 'Esta solicitud no está en revisión.' using errcode = 'P0001';
  end if;
  if _origin is null or _origin not in ('CN','TR') then raise exception 'Elige China o Turquía como país de búsqueda.' using errcode = '23514'; end if;
  if char_length(trim(coalesce(_summary, ''))) < 10 then raise exception 'Escribe un resumen de al menos 10 caracteres.' using errcode = '23514'; end if;
  if coalesce(r.brief->>'producto', '') = '' then raise exception 'Falta el producto.' using errcode = '23514'; end if;
  if exists (select 1 from public.pending_items where request_id = _req and status in ('abierto','respondido')) then
    raise exception 'Hay pendientes sin cerrar. Resuélvelos o descártalos antes de definir el alcance.' using errcode = 'P0001';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('campo', field_key, 'pregunta', question, 'respuesta', answer) order by created_at), '[]'::jsonb)
    into _ans from public.pending_items where request_id = _req and status = 'resuelto';
  v := r.scope_version + 1;
  insert into public.brief_versions(request_id, version, brief, answers, origin_country, summary, created_by)
  values (_req, v, r.brief, _ans, _origin, left(trim(_summary), 2000), auth.uid());
  update public.requests set status = 'alcance_definido', scope_version = v, origin_country = _origin,
         scope_defined_at = now(), advisor_id = coalesce(advisor_id, auth.uid()) where id = _req;
  perform public._log(_req, 'alcance_definido', 'Alcance definido (versión ' || v || ')');
  return v;
end $$;

-- ───────────────────────── 4. reabrir y cancelar ─────────────────────────
create or replace function public.reopen_scope(_req uuid, _reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests;
begin
  perform public._require_staff_on(_req, array['direccion','asesor','sourcing']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if r.status <> 'alcance_definido' then raise exception 'Solo se reabre un alcance ya definido.' using errcode = 'P0001'; end if;
  if char_length(trim(coalesce(_reason, ''))) < 3 then raise exception 'Escribe por qué se reabre.' using errcode = '23514'; end if;
  update public.requests set status = 'en_revision' where id = _req;
  perform public._log(_req, 'alcance_reabierto', 'El alcance se ajusta en una versión nueva: ' || left(trim(_reason), 300));
end $$;

create or replace function public.cancel_request(_req uuid, _reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests;
begin
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  if public.is_member(r.org_id) then
    perform public._require_writer(r.org_id);
    if r.status = 'alcance_definido' then
      raise exception 'El alcance ya se definió. Pide a tu asesor que la cancele.' using errcode = 'P0001';
    end if;
  else
    perform public._require_staff_on(_req, array['direccion','asesor']::public.staff_role[]);
  end if;
  if r.status = 'cancelada' then return; end if;
  update public.requests set status = 'cancelada', cancelled_at = now() where id = _req;
  perform public._log(_req, 'cancelada', 'Solicitud cancelada' || coalesce(': ' || nullif(left(trim(_reason), 300), ''), ''));
end $$;

-- ───────────────────────── 5. asignación ─────────────────────────
create or replace function public.take_request(_req uuid, _advisor uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests; _who uuid := coalesce(_advisor, auth.uid()); _dir boolean;
begin
  perform public._require_staff(array['direccion','asesor','sourcing']::public.staff_role[]);
  _dir := public.has_staff_role(array['direccion']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if not found or r.status = 'borrador' then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  if r.status = 'cancelada' then raise exception 'Esta solicitud está cancelada.' using errcode = 'P0001'; end if;
  if r.advisor_id = _who and r.status <> 'enviada' then return; end if;
  if not _dir and (_who <> auth.uid() or (r.advisor_id is not null and r.advisor_id <> auth.uid())) then
    raise exception 'Solo dirección puede cambiar de asesor una solicitud.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.staff_roles s where s.user_id = _who and s.active
                 and s.role in ('direccion','asesor','sourcing')) then
    raise exception 'La persona asignada no puede llevar solicitudes.' using errcode = '22023';
  end if;
  update public.requests set advisor_id = _who,
         status = case when status = 'enviada' then 'en_revision'::public.request_status else status end
   where id = _req;
  perform public._log(_req, 'asignada', case when r.advisor_id is null then 'Un asesor tomó tu solicitud' else 'Cambió tu asesor' end);
end $$;

create or replace function public.request_info(_req uuid, _questions text[])
returns int language plpgsql security definer set search_path = '' as $$
declare r public.requests; q text; n int := 0;
begin
  perform public._require_staff_on(_req, array['direccion','asesor','sourcing','especialista']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if r.status not in ('enviada','en_revision','info_solicitada') then
    raise exception 'No se puede pedir información en este estado.' using errcode = 'P0001';
  end if;
  if coalesce(array_length(_questions, 1), 0) > 10 then raise exception 'Máximo 10 preguntas a la vez.' using errcode = '23514'; end if;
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

create or replace function public.add_internal_note(_req uuid, _body text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_staff_on(_req);
  if char_length(trim(coalesce(_body, ''))) < 1 then raise exception 'Escribe la nota.' using errcode = '23514'; end if;
  insert into public.internal_notes(request_id, author_id, body) values (_req, auth.uid(), left(trim(_body), 4000));
end $$;

-- ───────────────────────── 6. archivos ─────────────────────────
create or replace function public.register_attachment(_req uuid, _path text, _name text, _mime text, _size bigint)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.requests; o storage.objects; _id uuid; _type text; _bytes bigint;
begin
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  if public.is_member(r.org_id) then perform public._require_writer(r.org_id);
  else perform public._require_staff_on(_req); end if;
  -- Con el alcance recién cerrado no entran archivos; con una cotización aprobada sí (comprobantes y documentos).
  if r.status = 'cancelada' or (r.status = 'alcance_definido' and r.stage not in ('pago','en_fabrica','en_camino','aduana','entregada')) then
    raise exception 'Esta solicitud ya no recibe archivos.' using errcode = 'P0001';
  end if;
  if split_part(_path, '/', 1) <> r.org_id::text or split_part(_path, '/', 2) <> r.id::text then
    raise exception 'Ruta de archivo inválida.' using errcode = '22023';
  end if;
  select * into o from storage.objects x where x.bucket_id = 'expedientes' and x.name = _path;
  if not found then raise exception 'El archivo no terminó de subir.' using errcode = 'P0002'; end if;
  if (select count(*) from public.attachments a where a.request_id = r.id) >= 120 then
    raise exception 'Esta importación ya tiene 120 archivos.' using errcode = 'P0001';
  end if;
  _type := o.metadata->>'mimetype';
  _bytes := (o.metadata->>'size')::bigint;
  if _type is null or _bytes is null then
    raise exception 'El archivo no terminó de subir.' using errcode = 'P0002';
  end if;
  insert into public.attachments(request_id, org_id, storage_path, file_name, mime_type, size_bytes, uploaded_by)
  values (r.id, r.org_id, _path, left(_name, 200), _type, _bytes, auth.uid())
  on conflict (storage_path) do nothing
  returning id into _id;
  if _id is null then
    select id into _id from public.attachments where storage_path = _path;
    return _id;
  end if;
  perform public._log(r.id, 'adjunto', 'Archivo agregado: ' || left(_name, 120));
  return _id;
end $$;

-- ───────────────────────── 7. validar el encargo en el servidor ─────────────────────────
create or replace function public._check_brief(_brief jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare k text;
begin
  if _brief is null or jsonb_typeof(_brief) <> 'object' then raise exception 'Formato inválido.' using errcode = '22023'; end if;
  for k in select jsonb_object_keys(_brief) loop
    if k not in ('producto','uso','cantidad','precio_objetivo','especificaciones','referencia','normas',
                 'fecha_deseada','destino','textil_tipo','textil_kg','textil_calidad') then
      raise exception 'Dato desconocido en la solicitud.' using errcode = '22023';
    end if;
    if k <> 'precio_objetivo' and jsonb_typeof(_brief->k) <> 'string' then
      raise exception 'Formato inválido.' using errcode = '22023';
    end if;
  end loop;
  if _brief ? 'precio_objetivo' and (
       coalesce(_brief->'precio_objetivo'->>'monto', '') !~ '^\d{1,9}(\.\d{1,2})?$'
       or coalesce(_brief->'precio_objetivo'->>'moneda', '') not in ('MXN','USD')) then
    raise exception 'El precio necesita monto y moneda.' using errcode = '22023';
  end if;
  if _brief ? 'textil_kg' and (_brief->>'textil_kg') !~ '^\d{1,7}(\.\d{1,3})?$' then
    raise exception 'Los kilos van con números y hasta 3 decimales.' using errcode = '22023';
  end if;
end $$;

create or replace function public.save_request_draft(
  _req uuid, _title text, _brief jsonb, _unknown text[], _origin text, _textile boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests;
begin
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_writer(r.org_id);
  if r.status <> 'borrador' then
    raise exception 'Esta solicitud ya está en revisión; responde los pendientes desde el expediente.' using errcode = 'P0001';
  end if;
  perform public._check_brief(_brief);
  if coalesce(array_length(_unknown, 1), 0) > 20 then raise exception 'Formato inválido.' using errcode = '22023'; end if;
  update public.requests
     set title = coalesce(nullif(trim(_title), ''), title),
         brief = _brief,
         unknown_fields = coalesce(_unknown, '{}'),
         origin_country = coalesce(nullif(_origin, ''), origin_country),
         is_textile_kg = coalesce(_textile, is_textile_kg)
   where id = _req;
end $$;

create or replace function public.submit_request(_req uuid, _questions jsonb default '[]'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests; q jsonb;
begin
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_writer(r.org_id);
  if r.status <> 'borrador' then raise exception 'Esta solicitud ya fue enviada.' using errcode = 'P0001'; end if;
  if coalesce(trim(r.brief->>'producto'), '') = '' then
    raise exception 'Describe al menos qué producto quieres traer.' using errcode = '23514';
  end if;
  if jsonb_typeof(coalesce(_questions, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(_questions, '[]'::jsonb)) > 20 then
    raise exception 'Formato inválido.' using errcode = '22023';
  end if;
  for q in select * from jsonb_array_elements(coalesce(_questions, '[]'::jsonb)) loop
    -- Solo se vuelve pendiente lo que el cliente de verdad marcó como "no lo sé".
    if (q->>'field') = any(r.unknown_fields) then
      insert into public.pending_items(request_id, origin, field_key, question, created_by)
      values (_req, 'no_lo_se', left(q->>'field', 60), left(q->>'question', 600), auth.uid())
      on conflict do nothing;
    end if;
  end loop;
  update public.requests set status = 'enviada', submitted_at = now() where id = _req;
  perform public._log(_req, 'enviada', 'Solicitud enviada para revisión');
end $$;

-- ───────────────────────── permisos de ejecución ─────────────────────────
do $$
declare f text;
begin
  foreach f in array array[
    'staff_sees(uuid, uuid, public.request_status)', 'staff_can_see_request(uuid)', 'staff_sees_org(uuid)',
    'staff_sees_profile(uuid)', 'advisor_name(uuid)', 'set_request_staff(uuid, uuid, boolean)',
    'resolve_pending(uuid, boolean, text)', 'reopen_scope(uuid, text)', 'cancel_request(uuid, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['_require_staff_on(uuid, public.staff_role[])', '_back_to_review(uuid)', '_check_brief(jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

-- ───────────────────────── 8. bitácora, índices ─────────────────────────
create trigger audit_pending after update or delete on public.pending_items
  for each row execute function public.tg_audit();
create trigger audit_attachments after insert or delete on public.attachments
  for each row execute function public.tg_audit();
create trigger audit_organizations after insert or update or delete on public.organizations
  for each row execute function public.tg_audit();
create trigger audit_request_staff after insert or delete on public.request_staff
  for each row execute function public.tg_audit();

create index attachments_org_idx on public.attachments(org_id);
create index attachments_uploaded_by_idx on public.attachments(uploaded_by);
create index brief_versions_created_by_idx on public.brief_versions(created_by);
create index internal_notes_author_idx on public.internal_notes(author_id);
create index internal_notes_request_idx on public.internal_notes(request_id, created_at desc);
create index organizations_created_by_idx on public.organizations(created_by);
create index pending_answered_by_idx on public.pending_items(answered_by);
create index pending_created_by_idx on public.pending_items(created_by);
create index pending_resolved_by_idx on public.pending_items(resolved_by);
create index request_events_actor_idx on public.request_events(actor_id);
create index requests_advisor_idx on public.requests(advisor_id, status);
create index requests_created_by_idx on public.requests(created_by);
create index staff_roles_granted_by_idx on public.staff_roles(granted_by);

-- Solicitudes que ya están atoradas en "Te necesitamos" sin nada que contestar.
update public.requests r set status = 'en_revision'
 where r.status = 'info_solicitada' and not exists (
   select 1 from public.pending_items p
   where p.request_id = r.id and p.status = 'abierto' and p.origin = 'solicitud_equipo');

commit;
