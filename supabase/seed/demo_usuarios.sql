-- Usuarios DEMO. Correos en el dominio reservado .test, marcados is_demo.
-- La contraseña nunca está en el repositorio: se reemplaza :DEMO_HASH por un hash bcrypt
-- calculado fuera de aquí. La contraseña en claro vive solo en las variables de entorno
-- de la vista previa (DEMO_PASSWORD).
do $$
declare
  _hash text := ':DEMO_HASH';
  u record;
begin
  for u in
    select * from (values
      ('d0000000-0000-4000-8000-000000000001'::uuid, 'cliente.autoriza@demo.origen.test', 'Lucía Ramos',  'Demo · Textiles del Norte', false),
      ('d0000000-0000-4000-8000-000000000002'::uuid, 'cliente.lector@demo.origen.test',   'Óscar Vela',   null,                         true),
      ('d0000000-0000-4000-8000-000000000003'::uuid, 'otro.cliente@demo.origen.test',     'Marina Soto',  'Demo · Casa Aurora',         false),
      ('d0000000-0000-4000-8000-000000000004'::uuid, 'asesor@demo.origen.test',           'Daniel Ibarra',null,                         true),
      ('d0000000-0000-4000-8000-000000000005'::uuid, 'direccion@demo.origen.test',        'Paula Méndez', null,                         true)
    ) as t(id, email, name, org, skip)
  loop
    if exists (select 1 from auth.users where id = u.id) then
      update auth.users set encrypted_password = _hash, updated_at = now() where id = u.id;
      continue;
    end if;
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, _hash, now(),
      jsonb_build_object('provider','demo_seed','providers',jsonb_build_array('email'),'skip_org',u.skip),
      jsonb_build_object('full_name',u.name,'org_name',u.org,'is_demo',true),
      now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text, 'email',
      jsonb_build_object('sub',u.id::text,'email',u.email,'email_verified',true), now(), now(), now());
  end loop;

  -- Lucía autoriza (no es propietaria); Óscar solo lee, en la misma organización.
  update public.memberships set role = 'autorizador'
   where user_id = 'd0000000-0000-4000-8000-000000000001';
  insert into public.memberships(org_id, user_id, role)
  select org_id, 'd0000000-0000-4000-8000-000000000002', 'lector'
    from public.memberships where user_id = 'd0000000-0000-4000-8000-000000000001'
  on conflict do nothing;

  insert into public.staff_roles(user_id, role) values
    ('d0000000-0000-4000-8000-000000000004', 'asesor'),
    ('d0000000-0000-4000-8000-000000000005', 'direccion')
  on conflict do nothing;
end $$;
