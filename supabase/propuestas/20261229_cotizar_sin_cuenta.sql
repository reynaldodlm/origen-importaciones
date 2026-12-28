-- PROPUESTA. NO ESTÁ APLICADA EN NINGUNA BASE. Va después de 20261228_auditoria.sql.
-- Cotizar sin cuenta: una persona cuenta qué quiere traer y deja cómo contactarla.
--
-- Reglas que la base hace cumplir, aunque la app se equivoque
--   * Lo que manda un visitante vive aparte. No toca requests, organizations ni ningún dato de clientes.
--   * Un visitante no lee nada: ni lo suyo. Solo recibe un folio al azar que no abre nada.
--   * Solo el servidor de la app puede crear, con un sello que la base guarda cifrado. Sin sello configurado no entra nada.
--   * Hay topes por conexión, por contacto y por día. El rechazo dice lo mismo en los tres casos.
--   * Nunca se contesta si un correo ya tiene cuenta.
--   * Pasa a una cuenta solo con la llave de un solo uso del mismo navegador, o con el correo ya confirmado y un sí de la persona.

begin;

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

-- Huella del sello del servidor. El sello nunca se guarda; se carga su huella a mano al activar:
--   insert into privado.sellos(nombre, huella) values ('cotizar', sha256(convert_to('<sello>', 'UTF8')));
create table privado.sellos (
  nombre text primary key,
  huella bytea not null check (octet_length(huella) = 32),
  created_at timestamptz not null default now()
);

create table public.guest_requests (
  id uuid primary key default gen_random_uuid(),
  folio text not null unique,
  status text not null default 'nueva' check (status in ('nueva','contactada','convertida','descartada')),
  brief jsonb not null check (jsonb_typeof(brief) = 'object' and octet_length(brief::text) < 6000),
  unknown_fields text[] not null default '{}',
  origin_country text not null default 'sin_definir' check (origin_country in ('CN','TR','sin_definir')),
  is_textile_kg boolean not null default false,
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  contact_email text check (char_length(contact_email) <= 254 and contact_email = lower(contact_email)),
  contact_phone text check (contact_phone ~ '^\+?\d{10,15}$'),
  privacy_version text not null check (char_length(privacy_version) between 1 and 40),
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  token_hash text unique check (token_hash ~ '^[0-9a-f]{64}$'),
  request_id uuid unique references public.requests(id) on delete set null,
  claimed_by uuid references auth.users(id) on delete set null,
  claimed_at timestamptz,
  handled_by uuid references auth.users(id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  -- Plazo por confirmar con quien haga el aviso de privacidad.
  expires_at timestamptz not null default now() + interval '90 days',
  check (contact_email is not null or contact_phone is not null)
);
create index guest_ip_idx on public.guest_requests(ip_hash, created_at desc);
create index guest_email_idx on public.guest_requests(contact_email, created_at desc);
create index guest_phone_idx on public.guest_requests(contact_phone, created_at desc);
create index guest_created_idx on public.guest_requests(created_at desc);
create index guest_status_idx on public.guest_requests(status, created_at desc);
create index guest_claimed_by_idx on public.guest_requests(claimed_by);
create index guest_handled_by_idx on public.guest_requests(handled_by);

alter table public.guest_requests enable row level security;
revoke all on public.guest_requests from anon, authenticated;
-- La conexión y la llave no se le muestran ni al equipo.
grant select (id, folio, status, brief, unknown_fields, origin_country, is_textile_kg, contact_name, contact_email,
              contact_phone, privacy_version, request_id, claimed_at, handled_by, handled_at, created_at, expires_at)
  on public.guest_requests to authenticated;
create policy guest_staff_read on public.guest_requests for select to authenticated
  using ((select public.has_staff_role(array['direccion','asesor','sourcing']::public.staff_role[])));

-- Crear. La llama el servidor de la app, después de revisar la prueba contra robots.
create function public.create_guest_request(
  _seal text, _ip_hash text, _token_hash text, _brief jsonb, _unknown text[], _origin text, _textile boolean,
  _name text, _email text, _phone text, _privacy text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  _folio text;
  _mail text := nullif(lower(trim(coalesce(_email, ''))), '');
  _tel text := nullif(regexp_replace(coalesce(_phone, ''), '[\s().-]', '', 'g'), '');
begin
  if not exists (select 1 from privado.sellos s
                 where s.nombre = 'cotizar' and s.huella = sha256(convert_to(coalesce(_seal, ''), 'UTF8'))) then
    raise exception 'No disponible.' using errcode = '42501';
  end if;
  if coalesce(_ip_hash, '') !~ '^[0-9a-f]{64}$' or coalesce(_token_hash, '') !~ '^[0-9a-f]{64}$'
     or coalesce(array_length(_unknown, 1), 0) > 20 then
    raise exception 'Formato inválido.' using errcode = '22023';
  end if;
  if nullif(trim(coalesce(_privacy, '')), '') is null then
    raise exception 'Falta aceptar el aviso de privacidad.' using errcode = '23514';
  end if;
  perform public._check_brief(_brief);
  if char_length(trim(coalesce(_brief->>'producto', ''))) < 2 then
    raise exception 'Describe al menos qué producto quieres traer.' using errcode = '23514';
  end if;
  if octet_length(_brief::text) >= 6000 then raise exception 'El texto es demasiado largo.' using errcode = '22023'; end if;
  if char_length(trim(coalesce(_name, ''))) not between 2 and 120 then raise exception 'Escribe tu nombre.' using errcode = '23514'; end if;
  if _mail is null and _tel is null then raise exception 'Deja un correo o un WhatsApp para contestarte.' using errcode = '23514'; end if;
  if _mail is not null and (char_length(_mail) > 254 or _mail !~ '^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]{2,}$') then
    raise exception 'Escribe un correo válido.' using errcode = '23514';
  end if;
  if _tel is not null and _tel !~ '^\+?\d{10,15}$' then raise exception 'Escribe un WhatsApp válido, con 10 dígitos o más.' using errcode = '23514'; end if;

  -- Uno a la vez: dos envíos simultáneos no se brincan los topes.
  perform pg_advisory_xact_lock(hashtext('cotizar_sin_cuenta'));
  if (select count(*) from public.guest_requests g where g.ip_hash = _ip_hash and g.created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.guest_requests g where g.ip_hash = _ip_hash and g.created_at > now() - interval '1 day') >= 15
     or (select count(*) from public.guest_requests g where g.contact_email = _mail and g.created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.guest_requests g where g.contact_phone = _tel and g.created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.guest_requests g where g.created_at > now() - interval '1 day') >= 500 then
    raise exception 'Recibimos muchas solicitudes seguidas. Intenta más tarde.' using errcode = 'P0001';
  end if;

  loop
    _folio := 'COT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.guest_requests g where g.folio = _folio);
  end loop;
  insert into public.guest_requests(folio, brief, unknown_fields, origin_country, is_textile_kg, contact_name,
                                    contact_email, contact_phone, privacy_version, ip_hash, token_hash)
  values (_folio, _brief, coalesce(_unknown, '{}'), case when _origin in ('CN','TR') then _origin else 'sin_definir' end,
          coalesce(_textile, false), trim(_name), _mail, _tel, trim(_privacy), _ip_hash, _token_hash);
  return _folio;
end $$;

-- Pasa lo que se cotizó a la cuenta de quien entró. Interna: cada puerta de abajo comprueba que sea suya.
-- Usa el mismo camino que cualquier solicitud (submit_request), así los "no lo sé" también se vuelven pendientes.
create function public._convert_guest(_guest uuid, _org uuid, _questions jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g public.guest_requests; _id uuid; _title text;
begin
  perform public._require_writer(_org);
  select * into g from public.guest_requests where id = _guest for update;
  if g.claimed_at is not null or g.status = 'descartada' or g.expires_at < now() then
    raise exception 'Esa solicitud ya no está disponible.' using errcode = 'P0002';
  end if;
  _title := trim(split_part(trim(g.brief->>'producto'), E'\n', 1));
  insert into public.requests(org_id, created_by, entry_kind, title, is_textile_kg, origin_country, brief, unknown_fields)
  values (_org, auth.uid(), 'se_que_quiero', case when char_length(_title) < 2 then 'Mi solicitud' else left(_title, 140) end,
          g.is_textile_kg, g.origin_country, g.brief, g.unknown_fields)
  returning id into _id;
  perform public.submit_request(_id, _questions);
  update public.guest_requests set status = 'convertida', request_id = _id, claimed_by = auth.uid(), claimed_at = now(), token_hash = null
   where id = _guest;
  return _id;
end $$;

-- Puerta 1: el mismo navegador que cotizó, con su llave de un solo uso.
create function public.claim_guest_by_token(_token text, _org uuid, _questions jsonb default '[]'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _guest uuid;
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión.' using errcode = '42501'; end if;
  select id into _guest from public.guest_requests
   where token_hash = encode(sha256(convert_to(coalesce(_token, ''), 'UTF8')), 'hex');
  if _guest is null then raise exception 'Esa solicitud ya no está disponible.' using errcode = 'P0002'; end if;
  return public._convert_guest(_guest, _org, _questions);
end $$;

-- Correo de quien pregunta, solo si ya demostró que es suyo.
create function public._my_confirmed_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(u.email) from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
$$;

-- Puerta 2: otro dispositivo, con el mismo correo ya confirmado. La persona ve cuáles hay y dice cuál es suya.
create function public.my_guest_requests()
returns table (id uuid, folio text, producto text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select g.id, g.folio, left(g.brief->>'producto', 140), g.created_at from public.guest_requests g
  where g.contact_email = public._my_confirmed_email() and g.claimed_at is null
    and g.status in ('nueva','contactada') and g.expires_at > now()
  order by g.created_at desc limit 10;
$$;

create function public.claim_guest_by_email(_guest uuid, _org uuid, _questions jsonb default '[]'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión.' using errcode = '42501'; end if;
  if not exists (select 1 from public.guest_requests g where g.id = _guest and g.contact_email = public._my_confirmed_email()) then
    raise exception 'Esa solicitud ya no está disponible.' using errcode = 'P0002';
  end if;
  return public._convert_guest(_guest, _org, _questions);
end $$;

create function public.set_guest_status(_guest uuid, _status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_staff(array['direccion','asesor','sourcing']::public.staff_role[]);
  if _status is null or _status not in ('contactada','descartada') then raise exception 'Estado inválido.' using errcode = '22023'; end if;
  update public.guest_requests set status = _status, handled_by = auth.uid(), handled_at = now()
   where id = _guest and status in ('nueva','contactada');
  if not found then raise exception 'Esa solicitud ya no está disponible.' using errcode = 'P0002'; end if;
end $$;

-- Borra datos de contacto vencidos. Se programa una vez al día cuando esté decidido el plazo.
create function public.purge_guest_requests() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.guest_requests where expires_at < now();
  get diagnostics n = row_count;
  return n;
end $$;

do $$
declare f text;
begin
  foreach f in array array['claim_guest_by_token(text, uuid, jsonb)', 'my_guest_requests()', 'claim_guest_by_email(uuid, uuid, jsonb)', 'set_guest_status(uuid, text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['_convert_guest(uuid, uuid, jsonb)', '_my_confirmed_email()', 'purge_guest_requests()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  f := 'create_guest_request(text, text, text, jsonb, text[], text, boolean, text, text, text, text)';
  execute format('revoke all on function public.%s from public', f);
  -- El visitante puede llamarla, pero sin el sello del servidor siempre contesta "No disponible".
  execute format('grant execute on function public.%s to anon, authenticated', f);
end $$;
grant execute on function public.purge_guest_requests() to service_role;

commit;
