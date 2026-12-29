-- Pruebas de supabase/propuestas/20261229_quitar_borrador.sql. Solo en una base local de pruebas. Todo se deshace al final.
\ir ayudas.sql

begin;
do $$
declare
  lucia uuid := 'd0000000-0000-4000-8000-000000000001'; oscar uuid := 'd0000000-0000-4000-8000-000000000002';
  marina uuid := 'd0000000-0000-4000-8000-000000000003'; daniel uuid := 'd0000000-0000-4000-8000-000000000004';
  org uuid; b1 uuid; b2 uuid; enviada uuid;
begin
  select org_id into org from public.memberships where user_id = lucia;
  insert into public.requests(org_id, created_by, status, entry_kind, title) values (org, lucia, 'borrador', 'se_que_quiero', 'Repetido') returning id into b1;
  insert into public.requests(org_id, created_by, status, entry_kind, title) values (org, lucia, 'borrador', 'se_que_quiero', 'Otro') returning id into b2;
  select id into enviada from public.requests where org_id = org and status not in ('borrador','cancelada') limit 1;

  perform pg_temp.prueba('Lucía quita su borrador repetido', lucia, format('select public.discard_draft(%L)', b1),
    null, format('(select status = ''cancelada'' from public.requests where id = %L)', b1));
  perform pg_temp.ve('Queda en el historial', lucia, format('select count(*) from public.request_events where request_id = %L and kind = ''cancelada''', b1), 1);
  perform pg_temp.prueba('Y no lo quita dos veces', lucia, format('select public.discard_draft(%L)', b1), 'todavía no mandas');
  perform pg_temp.prueba('No quita una solicitud ya mandada', lucia, format('select public.discard_draft(%L)', enviada), 'todavía no mandas');
  perform pg_temp.prueba('Óscar (solo mira) no quita borradores', oscar, format('select public.discard_draft(%L)', b2), '.');
  perform pg_temp.prueba('Marina no quita borradores de otra empresa', marina, format('select public.discard_draft(%L)', b2), '.');
  perform pg_temp.prueba('El asesor tampoco', daniel, format('select public.discard_draft(%L)', b2), '.');
  perform pg_temp.prueba('Sin sesión, no', null, format('select public.discard_draft(%L)', b2), '.');
  perform pg_temp.ve('El otro borrador sigue igual', lucia, format('select count(*) from public.requests where id = %L and status = ''borrador''', b2), 1);
end $$;
\ir resultado.sql
