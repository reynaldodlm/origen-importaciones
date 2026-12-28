\pset format unaligned
\pset fieldsep ' | '
select case when ok then 'bien' else 'FALLA' end as r, prueba, detalle from t order by n;
select count(*) filter (where ok) || ' de ' || count(*) || ' pruebas bien' from t;
do $$ begin if exists (select 1 from t where not ok) then raise exception 'Hay pruebas que fallan.'; end if; end $$;
rollback;
