-- ORIGEN · Cimientos (R0) y recorrido 1 (solicitud → alcance)
-- Principios:
--   * La app solo LEE tablas a través de RLS. Toda escritura pasa por funciones
--     (security definer) que validan quién eres, a qué organización perteneces
--     y en qué estado está el objeto. Nada depende de lo que diga el navegador.
--   * Registrarse nunca da un rol interno. Los roles internos viven en staff_roles
--     y solo los asigna alguien con autoridad (dirección o administrador técnico).
--   * Cambios críticos quedan en audit_log por disparador.

create extension if not exists pgcrypto;

-- ───────────────────────── tipos ─────────────────────────
create type public.staff_role as enum (
  'direccion','asesor','sourcing','compras','logistica','almacen',
  'finanzas','especialista','soporte','admin_tecnico'
);
create type public.org_role as enum ('propietario','autorizador','lector');
create type public.request_status as enum (
  'borrador','enviada','en_revision','info_solicitada','alcance_definido','cancelada'
);
create type public.entry_kind as enum (
  'se_que_quiero','foto_o_enlace','reponer','marca_propia','comparar_nacional'
);
create type public.pending_status as enum ('abierto','respondido','resuelto','descartado');
create type public.pending_origin as enum ('no_lo_se','solicitud_equipo');

-- ───────────────────────── identidad ─────────────────────────
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  kind text not null default 'empresa' check (kind in ('empresa','persona')),
  is_demo boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 32),
  import_experience text check (import_experience in ('ninguna','algunas','frecuente')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.memberships (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.org_role not null,
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index memberships_user_idx on public.memberships(user_id);

create table public.staff_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.staff_role not null,
  active boolean not null default true,
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- ───────────────────────── solicitudes ─────────────────────────
create sequence public.request_code_seq start 1001;

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('SOL-' || nextval('public.request_code_seq')::text),
  org_id uuid not null references public.organizations(id) on delete restrict,
  created_by uuid not null references auth.users(id) on delete restrict,
  status public.request_status not null default 'borrador',
  entry_kind public.entry_kind not null,
  title text not null check (char_length(title) between 2 and 140),
  is_textile_kg boolean not null default false,
  origin_country text not null default 'sin_definir' check (origin_country in ('CN','TR','sin_definir')),
  brief jsonb not null default '{}'::jsonb check (jsonb_typeof(brief) = 'object'),
  unknown_fields text[] not null default '{}',
  advisor_id uuid references auth.users(id) on delete set null,
  scope_version int not null default 0,
  submitted_at timestamptz,
  scope_defined_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (octet_length(brief::text) < 20000)
);
create index requests_org_idx on public.requests(org_id, updated_at desc);
create index requests_status_idx on public.requests(status, updated_at desc);

-- Versión de alcance: copia inmutable del brief en el momento en que se define.
create table public.brief_versions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete restrict,
  version int not null check (version > 0),
  brief jsonb not null,
  origin_country text not null,
  summary text not null check (char_length(summary) between 10 and 2000),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (request_id, version)
);

create table public.pending_items (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  origin public.pending_origin not null,
  field_key text,
  question text not null check (char_length(question) between 3 and 600),
  status public.pending_status not null default 'abierto',
  answer text check (char_length(answer) <= 2000),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  answered_by uuid references auth.users(id),
  answered_at timestamptz,
  resolved_by uuid references auth.users(id),
  resolved_at timestamptz
);
create index pending_request_idx on public.pending_items(request_id, status);
-- Un mismo campo "no lo sé" no se duplica mientras siga abierto.
create unique index pending_open_field_uq on public.pending_items(request_id, field_key)
  where field_key is not null and status in ('abierto','respondido');

create table public.request_events (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.requests(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  kind text not null,
  message text not null,
  internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index request_events_idx on public.request_events(request_id, created_at desc);

create table public.internal_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  org_id uuid not null references public.organizations(id),
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 200),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 20971520),
  uploaded_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index attachments_request_idx on public.attachments(request_id);

create table public.audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id text,
  action text not null,
  actor_id uuid,
  old_data jsonb,
  new_data jsonb,
  at timestamptz not null default now()
);

-- ───────────────────────── ayudantes de permisos ─────────────────────────
create or replace function public.is_staff(_uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_roles s where s.user_id = _uid and s.active);
$$;

create or replace function public.has_staff_role(_roles public.staff_role[], _uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_roles s where s.user_id = _uid and s.active and s.role = any(_roles));
$$;

create or replace function public.is_member(_org uuid, _uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships m where m.org_id = _org and m.user_id = _uid);
$$;

create or replace function public.member_role(_org uuid, _uid uuid default auth.uid())
returns public.org_role language sql stable security definer set search_path = '' as $$
  select m.role from public.memberships m where m.org_id = _org and m.user_id = _uid;
$$;

create or replace function public.can_see_request(_req uuid, _uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_staff(_uid) or exists (
    select 1 from public.requests r join public.memberships m on m.org_id = r.org_id
    where r.id = _req and m.user_id = _uid
  );
$$;

-- ───────────────────────── RLS ─────────────────────────
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.staff_roles enable row level security;
alter table public.requests enable row level security;
alter table public.brief_versions enable row level security;
alter table public.pending_items enable row level security;
alter table public.request_events enable row level security;
alter table public.internal_notes enable row level security;
alter table public.attachments enable row level security;
alter table public.audit_log enable row level security;

create policy org_read on public.organizations for select to authenticated
  using (public.is_member(id) or public.is_staff());
create policy profile_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff() or exists (
    select 1 from public.memberships a join public.memberships b on a.org_id = b.org_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy membership_read on public.memberships for select to authenticated
  using (user_id = auth.uid() or public.is_member(org_id) or public.is_staff());
create policy staff_read on public.staff_roles for select to authenticated
  using (user_id = auth.uid() or public.is_staff());
create policy request_read on public.requests for select to authenticated
  using (public.is_member(org_id) or public.is_staff());
create policy brief_version_read on public.brief_versions for select to authenticated
  using (public.can_see_request(request_id));
create policy pending_read on public.pending_items for select to authenticated
  using (public.can_see_request(request_id));
create policy events_read on public.request_events for select to authenticated
  using (public.is_staff() or (not internal and public.can_see_request(request_id)));
create policy notes_read on public.internal_notes for select to authenticated
  using (public.is_staff());
create policy attachments_read on public.attachments for select to authenticated
  using (public.can_see_request(request_id));
create policy audit_read on public.audit_log for select to authenticated
  using (public.has_staff_role(array['direccion','admin_tecnico']::public.staff_role[]));

-- Sin INSERT/UPDATE/DELETE directos: solo lectura para la API. Las escrituras van por funciones.
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;
revoke all on all tables in schema public from anon;
grant select on all tables in schema public to authenticated;
revoke usage, select on sequence public.request_code_seq from anon, authenticated;

-- ───────────────────────── bitácora ─────────────────────────
create or replace function public.tg_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_log(table_name, row_id, action, actor_id, old_data, new_data)
  values (tg_table_name,
          coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'id',
                   (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'user_id'),
          tg_op, auth.uid(),
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

create trigger audit_staff_roles after insert or update or delete on public.staff_roles
  for each row execute function public.tg_audit();
create trigger audit_memberships after insert or update or delete on public.memberships
  for each row execute function public.tg_audit();
create trigger audit_brief_versions after insert or update or delete on public.brief_versions
  for each row execute function public.tg_audit();
create trigger audit_requests after update of status, advisor_id, scope_version on public.requests
  for each row execute function public.tg_audit();

-- Versiones de alcance inmutables, aun para quien tenga acceso directo a la base.
create or replace function public.tg_immutable() returns trigger
language plpgsql as $$
begin
  raise exception 'Las versiones de alcance no se modifican ni se borran; crea una nueva versión.'
    using errcode = 'P0001';
end $$;
create trigger brief_versions_immutable before update or delete on public.brief_versions
  for each row execute function public.tg_immutable();

create or replace function public.tg_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger requests_touch before update on public.requests for each row execute function public.tg_touch();
create trigger profiles_touch before update on public.profiles for each row execute function public.tg_touch();

-- ───────────────────────── alta de usuario ─────────────────────────
-- Todo usuario nuevo es cliente: perfil + organización propia como propietario.
-- Lo que venga en los metadatos de registro NUNCA asigna un rol interno.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  _org uuid;
  _name text := nullif(trim(new.raw_user_meta_data->>'full_name'), '');
  _org_name text := nullif(trim(new.raw_user_meta_data->>'org_name'), '');
  _demo boolean := coalesce((new.raw_user_meta_data->>'is_demo')::boolean, false)
                   and coalesce((new.raw_app_meta_data->>'provider'), '') = 'demo_seed';
begin
  insert into public.profiles(id, full_name, is_demo) values (new.id, left(_name, 120), _demo);
  if coalesce((new.raw_app_meta_data->>'skip_org')::boolean, false) then
    return new;
  end if;
  insert into public.organizations(name, kind, created_by, is_demo)
  values (left(coalesce(_org_name, _name, split_part(new.email, '@', 1), 'Mi organización'), 160),
          case when _org_name is null then 'persona' else 'empresa' end, new.id, _demo)
  returning id into _org;
  insert into public.memberships(org_id, user_id, role) values (_org, new.id, 'propietario');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── utilidades internas ─────────────────────────
create or replace function public._log(_req uuid, _kind text, _msg text, _internal boolean default false)
returns void language sql security definer set search_path = '' as $$
  insert into public.request_events(request_id, actor_id, kind, message, internal)
  values (_req, auth.uid(), _kind, _msg, _internal);
$$;
revoke all on function public._log(uuid, text, text, boolean) from public, anon, authenticated;

create or replace function public._require_writer(_org uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión.' using errcode = '42501'; end if;
  if public.member_role(_org) is null then
    raise exception 'No perteneces a esta organización.' using errcode = '42501';
  end if;
  if public.member_role(_org) = 'lector' then
    raise exception 'Tu acceso es de solo lectura. Pide a quien autoriza en tu organización que lo haga.' using errcode = '42501';
  end if;
end $$;
revoke all on function public._require_writer(uuid) from public, anon, authenticated;

create or replace function public._require_staff(_roles public.staff_role[] default null) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_staff() then
    raise exception 'Solo el equipo interno puede hacer esto.' using errcode = '42501';
  end if;
  if _roles is not null and not public.has_staff_role(_roles) then
    raise exception 'Tu rol no permite esta acción.' using errcode = '42501';
  end if;
end $$;
revoke all on function public._require_staff(public.staff_role[]) from public, anon, authenticated;

-- ───────────────────────── acciones del cliente ─────────────────────────
create or replace function public.create_request(_org uuid, _entry public.entry_kind, _title text, _textile boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare _id uuid;
begin
  perform public._require_writer(_org);
  insert into public.requests(org_id, created_by, entry_kind, title, is_textile_kg)
  values (_org, auth.uid(), _entry, trim(_title), coalesce(_textile, false))
  returning id into _id;
  perform public._log(_id, 'creada', 'Borrador creado');
  return _id;
end $$;

create or replace function public.save_request_draft(
  _req uuid, _title text, _brief jsonb, _unknown text[], _origin text, _textile boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests;
begin
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_writer(r.org_id);
  if r.status not in ('borrador','info_solicitada') then
    raise exception 'Esta solicitud ya está en revisión; responde los pendientes desde el expediente.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(_brief) <> 'object' then raise exception 'Formato inválido.' using errcode = '22023'; end if;
  update public.requests
     set title = coalesce(nullif(trim(_title), ''), title),
         brief = _brief,
         unknown_fields = coalesce(_unknown, '{}'),
         origin_country = coalesce(nullif(_origin, ''), origin_country),
         is_textile_kg = coalesce(_textile, is_textile_kg)
   where id = _req;
end $$;

-- Enviar: los campos marcados "no lo sé" se vuelven pendientes concretos.
create or replace function public.submit_request(_req uuid, _questions jsonb default '[]'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests; q jsonb;
begin
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_writer(r.org_id);
  if r.status <> 'borrador' then raise exception 'Esta solicitud ya fue enviada.' using errcode = 'P0001'; end if;
  if coalesce(r.brief->>'producto', '') = '' then
    raise exception 'Describe al menos qué producto quieres traer.' using errcode = '23514';
  end if;
  for q in select * from jsonb_array_elements(coalesce(_questions, '[]'::jsonb)) loop
    insert into public.pending_items(request_id, origin, field_key, question, created_by)
    values (_req, 'no_lo_se', left(q->>'field', 60), left(q->>'question', 600), auth.uid())
    on conflict do nothing;
  end loop;
  update public.requests set status = 'enviada', submitted_at = now() where id = _req;
  perform public._log(_req, 'enviada', 'Solicitud enviada para revisión');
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
  if r.status = 'info_solicitada' and not exists (
       select 1 from public.pending_items where request_id = r.id and status = 'abierto') then
    update public.requests set status = 'en_revision' where id = r.id;
    perform public._log(r.id, 'en_revision', 'Todas las preguntas tienen respuesta; vuelve a revisión');
  end if;
end $$;

-- Registro de adjunto: el archivo ya se subió a Storage bajo {org}/{request}/...
create or replace function public.register_attachment(_req uuid, _path text, _name text, _mime text, _size bigint)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.requests; _id uuid;
begin
  select * into r from public.requests where id = _req;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  if not public.is_staff() then perform public._require_writer(r.org_id); end if;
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

-- ───────────────────────── acciones del equipo ─────────────────────────
create or replace function public.take_request(_req uuid, _advisor uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests; _who uuid := coalesce(_advisor, auth.uid());
begin
  perform public._require_staff(array['direccion','asesor','sourcing']::public.staff_role[]);
  if not public.is_staff(_who) then raise exception 'La persona asignada no es del equipo.' using errcode = '22023'; end if;
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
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
  update public.pending_items set status = case when _discard then 'descartado'::public.pending_status else 'resuelto'::public.pending_status end,
         resolved_by = auth.uid(), resolved_at = now() where id = _item;
  perform public._log(p.request_id, 'pendiente_cerrado', 'Pendiente ' || case when _discard then 'descartado' else 'resuelto' end || ': ' || left(p.question, 120), true);
end $$;

create or replace function public.add_internal_note(_req uuid, _body text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_staff();
  if not exists (select 1 from public.requests where id = _req) then
    raise exception 'Solicitud no encontrada.' using errcode = 'P0002';
  end if;
  insert into public.internal_notes(request_id, author_id, body) values (_req, auth.uid(), left(trim(_body), 4000));
end $$;

-- Definir alcance: exige producto, país de búsqueda y ningún pendiente abierto.
create or replace function public.define_scope(_req uuid, _origin text, _summary text)
returns int language plpgsql security definer set search_path = '' as $$
declare r public.requests; v int;
begin
  perform public._require_staff(array['direccion','asesor','sourcing']::public.staff_role[]);
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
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

-- Asignar roles internos: solo dirección o administración técnica, y nunca a uno mismo.
create or replace function public.grant_staff_role(_user uuid, _role public.staff_role, _active boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_staff(array['direccion','admin_tecnico']::public.staff_role[]);
  if _user = auth.uid() then raise exception 'Nadie puede cambiar sus propios roles.' using errcode = '42501'; end if;
  insert into public.staff_roles(user_id, role, active, granted_by) values (_user, _role, _active, auth.uid())
  on conflict (user_id, role) do update set active = excluded.active, granted_by = excluded.granted_by, granted_at = now();
end $$;

create or replace function public.update_my_profile(_full_name text, _phone text, _experience text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión.' using errcode = '42501'; end if;
  update public.profiles set full_name = left(nullif(trim(_full_name), ''), 120),
         phone = left(nullif(trim(_phone), ''), 32),
         import_experience = nullif(_experience, '')
   where id = auth.uid();
end $$;

-- Permisos de ejecución: solo usuarios autenticados.
do $$
declare f text;
begin
  foreach f in array array[
    'create_request(uuid, public.entry_kind, text, boolean)',
    'save_request_draft(uuid, text, jsonb, text[], text, boolean)',
    'submit_request(uuid, jsonb)',
    'answer_pending(uuid, text)',
    'register_attachment(uuid, text, text, text, bigint)',
    'take_request(uuid, uuid)',
    'request_info(uuid, text[])',
    'resolve_pending(uuid, boolean)',
    'add_internal_note(uuid, text)',
    'define_scope(uuid, text, text)',
    'grant_staff_role(uuid, public.staff_role, boolean)',
    'update_my_profile(text, text, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.tg_audit() from public, anon, authenticated;

-- ───────────────────────── archivos privados ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('expedientes', 'expedientes', false, 20971520,
        array['image/jpeg','image/png','image/webp','application/pdf',
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              'text/csv'])
on conflict (id) do nothing;

-- Ruta obligatoria: {org_id}/{request_id}/{archivo}
create policy expedientes_read on storage.objects for select to authenticated
  using (bucket_id = 'expedientes' and (
    public.is_staff() or exists (
      select 1 from public.memberships m
      where m.user_id = auth.uid() and m.org_id::text = (storage.foldername(name))[1])));

create policy expedientes_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'expedientes'
    and array_length(storage.foldername(name), 1) = 2
    and exists (
      select 1 from public.requests r
      where r.id::text = (storage.foldername(name))[2]
        and r.org_id::text = (storage.foldername(name))[1]
        and r.status not in ('alcance_definido','cancelada')
        and (public.is_staff() or coalesce(public.member_role(r.org_id)::text, 'lector') <> 'lector')
    ));
