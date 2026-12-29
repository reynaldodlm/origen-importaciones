-- Ayudas para las pruebas locales. La persona 0000… es un visitante sin sesión.
\set ON_ERROR_STOP 1
create temp table t(n serial, prueba text, ok boolean, detalle text);
grant all on t to public; grant all on sequence t_n_seq to public;
create function pg_temp.como(u uuid) returns void language plpgsql as $f$ begin
  perform set_config('role', case when u is null then 'none' when u = '00000000-0000-0000-0000-000000000000' then 'anon' else 'authenticated' end, true);
  perform set_config('request.jwt.claims', case when u is null or u = '00000000-0000-0000-0000-000000000000' then '' else json_build_object('sub', u)::text end, true); end $f$;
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
-- SQL para enviar una cotización. Con la propuesta cotizacion_completa, antes elige el IVA y confirma lo que no incluye.
create function pg_temp.enviar(q uuid) returns text language plpgsql as $f$
begin
  if to_regprocedure('public.save_quote_terms(uuid, text, text[])') is null then return format('select public.send_quote(%L)', q); end if;
  return format('select public.save_quote_terms(%L, ''mas_iva'', ''{}''); select public.send_quote(%L, public.quote_missing(%L))', q, q, q);
end $f$;
