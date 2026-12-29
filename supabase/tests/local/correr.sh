#!/usr/bin/env bash
# Corre migraciones, datos demo y pruebas en un PostgreSQL LOCAL y desechable.
# No usa ninguna base real: se niega si PGHOST no es este equipo.
#   PGHOST=/ruta/al/socket PGPORT=5432 PGUSER=postgres supabase/tests/local/correr.sh
set -euo pipefail
cd "$(dirname "$0")/../../.."
case "${PGHOST:-}" in
  /*|localhost|127.0.0.1) ;;
  *) echo "Define PGHOST con un PostgreSQL local." >&2; exit 1 ;;
esac
base="origen_pruebas_$$"
createdb "$base"
trap 'dropdb "$base"' EXIT
correr() { psql -d "$base" -v ON_ERROR_STOP=1 -q "$@"; }
permisos() {
  local salida
  salida=$(correr -A -t -f supabase/tests/permisos.sql)
  echo "$salida" | awk -F'|' '$2 != "t" { print "FALLA | " $0; mal = 1 } END { print NR " pruebas de permisos"; exit mal }'
}
for f in supabase/tests/local/00_base_supabase.sql supabase/migrations/*.sql \
         supabase/seed/demo_usuarios.sql supabase/seed/demo_solicitudes.sql; do correr -f "$f"; done
echo "== Esquema actual"; permisos
salida=$(psql -d "$base" -q -f supabase/tests/visibilidad.sql 2>&1 || true)
echo "$salida" | grep -o "RESULTADOS.*"
[[ "$salida" == *"TODO BIEN"* ]]
# Proveedores, cotización y pago sobre la base de antes de avance-abre-pago, sin las propuestas.
base2="origen_pruebas_base_$$"
createdb "$base2"
trap 'dropdb "$base"; dropdb "$base2"' EXIT
# despues_base.sql prueba pagos sin la regla de avance-abre-pago; esa regla la prueba avance_pago.sql más abajo.
for f in supabase/tests/local/00_base_supabase.sql $(ls supabase/migrations/*.sql | grep -v avance_abre_pago) supabase/seed/demo_usuarios.sql \
         supabase/seed/demo_solicitudes.sql; do
  psql -d "$base2" -v ON_ERROR_STOP=1 -q -f "$f"; done
echo "== despues sobre la base de hoy"; (cd supabase/tests/local && psql -d "$base2" -v ON_ERROR_STOP=1 -q -f despues_base.sql)
# El candado de la demo (proteger_reales) cambia a propósito lo que pueden las cuentas demo: va al final.
for f in $(ls supabase/propuestas/*.sql | grep -v proteger_reales); do correr -f "$f"; done
echo "== Con las propuestas"; permisos
for p in propuesta cotizar despues operacion_real cotizacion_completa; do echo "== $p"; correr -f "supabase/tests/local/$p.sql"; done
correr -f supabase/propuestas/20261229_proteger_reales.sql
echo "== Con todas las propuestas, candado incluido"; permisos
for p in propuesta cotizar operacion_real proteger_reales cotizacion_completa; do echo "== $p"; correr -f "supabase/tests/local/$p.sql"; done
# El avance abre el siguiente pago (propuesta sola sobre la base de hoy), y su reversa deja todo como estaba.
base3="origen_pruebas_avance_$$"
createdb "$base3"
trap 'dropdb "$base"; dropdb "$base2"; dropdb "$base3"' EXIT
for f in supabase/tests/local/00_base_supabase.sql $(ls supabase/migrations/*.sql | grep -v avance_abre_pago) supabase/seed/demo_usuarios.sql \
         supabase/seed/demo_solicitudes.sql; do psql -d "$base3" -v ON_ERROR_STOP=1 -q -f "$f"; done
huella() { psql -d "$base3" -At -c "select md5(string_agg(x, '|' order by x)) from (
  select p.oid::regprocedure::text || md5(p.prosrc) || coalesce(array_to_string(p.proacl, ','), '') as x
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
  union all select table_name || '.' || column_name || data_type from information_schema.columns where table_schema = 'public'
  union all select conname || pg_get_constraintdef(oid) from pg_constraint where connamespace = 'public'::regnamespace) h"; }
antes=$(huella)
psql -d "$base3" -v ON_ERROR_STOP=1 -q -f supabase/migrations/20261229050710_avance_abre_pago.sql
echo "== avance_pago sobre la base de hoy"; (cd supabase/tests/local && psql -d "$base3" -v ON_ERROR_STOP=1 -q -f avance_pago.sql)
psql -d "$base3" -v ON_ERROR_STOP=1 -q -f supabase/reversas/avance_abre_pago.sql
[[ "$(huella)" == "$antes" ]] && echo "== reversa: base igual que antes" || { echo "FALLA | la reversa no deja la base igual"; exit 1; }
echo "== despues sobre la base de hoy, tras la reversa"; (cd supabase/tests/local && psql -d "$base3" -v ON_ERROR_STOP=1 -q -f despues_base.sql)
# Operación real y candado de la demo (propuestas): sobre la base de hoy, y sus reversas dejan todo como estaba.
base4="origen_pruebas_operacion_$$"
createdb "$base4"
trap 'dropdb "$base"; dropdb "$base2"; dropdb "$base3"; dropdb "$base4"' EXIT
for f in supabase/tests/local/00_base_supabase.sql supabase/migrations/*.sql supabase/seed/demo_usuarios.sql supabase/seed/demo_solicitudes.sql; do
  psql -d "$base4" -v ON_ERROR_STOP=1 -q -f "$f"; done
huella4() { psql -d "$base4" -At -c "select md5(string_agg(x, '|' order by x)) from (
  select p.oid::regprocedure::text || md5(p.prosrc) || coalesce(array_to_string(p.proacl, ','), '') || p.prosecdef::text || p.provolatile::text as x
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
  union all select table_name || '.' || column_name || data_type from information_schema.columns where table_schema = 'public'
  union all select conname || pg_get_constraintdef(oid) from pg_constraint where connamespace = 'public'::regnamespace
  union all select tablename || policyname || cmd || roles::text || coalesce(qual, '') || coalesce(with_check, '') from pg_policies where schemaname in ('public', 'storage')
  union all select tgname || tgrelid::regclass::text from pg_trigger where not tgisinternal) h"; }
antes=$(huella4)
psql -d "$base4" -v ON_ERROR_STOP=1 -q -f supabase/propuestas/20261229_operacion_real.sql
echo "== operacion_real sobre la base de hoy"; (cd supabase/tests/local && psql -d "$base4" -v ON_ERROR_STOP=1 -q -f operacion_real.sql | tail -2 | head -1)
con_operacion=$(huella4)
psql -d "$base4" -v ON_ERROR_STOP=1 -q -f supabase/propuestas/20261229_proteger_reales.sql
echo "== proteger_reales"; (cd supabase/tests/local && psql -d "$base4" -v ON_ERROR_STOP=1 -q -f proteger_reales.sql | tail -2 | head -1)
echo "== operacion_real con el candado puesto"; (cd supabase/tests/local && psql -d "$base4" -v ON_ERROR_STOP=1 -q -f operacion_real.sql | tail -2 | head -1)
psql -d "$base4" -v ON_ERROR_STOP=1 -q -f supabase/reversas/proteger_reales.sql
[[ "$(huella4)" == "$con_operacion" ]] && echo "== reversa del candado: base igual que antes" || { echo "FALLA | la reversa del candado no deja la base igual"; exit 1; }
psql -d "$base4" -v ON_ERROR_STOP=1 -q -f supabase/reversas/operacion_real.sql
[[ "$(huella4)" == "$antes" ]] && echo "== reversa de operacion_real: base igual que antes" || { echo "FALLA | la reversa de operacion_real no deja la base igual"; exit 1; }
echo "== avance_pago sobre la base de hoy, tras las reversas"; (cd supabase/tests/local && psql -d "$base4" -v ON_ERROR_STOP=1 -q -f avance_pago.sql | tail -2 | head -1)
# Cotización completa (propuesta sola sobre la base de hoy): sus pruebas, las de antes, y su reversa deja todo como estaba.
antes=$(huella4)
psql -d "$base4" -v ON_ERROR_STOP=1 -q -f supabase/propuestas/20261229_cotizacion_completa.sql
echo "== cotizacion_completa sobre la base de hoy"; (cd supabase/tests/local && psql -d "$base4" -v ON_ERROR_STOP=1 -q -f cotizacion_completa.sql | tail -2 | head -1)
echo "== avance_pago con cotizacion_completa"; (cd supabase/tests/local && psql -d "$base4" -v ON_ERROR_STOP=1 -q -f avance_pago.sql | tail -2 | head -1)
psql -d "$base4" -v ON_ERROR_STOP=1 -q -f supabase/reversas/cotizacion_completa.sql
[[ "$(huella4)" == "$antes" ]] && echo "== reversa de cotizacion_completa: base igual que antes" || { echo "FALLA | la reversa de cotizacion_completa no deja la base igual"; exit 1; }
# Quitar borrador (propuesta sola sobre la base de hoy): sus pruebas, y su reversa deja todo como estaba.
antes=$(huella4)
psql -d "$base4" -v ON_ERROR_STOP=1 -q -f supabase/propuestas/20261229_quitar_borrador.sql
echo "== quitar_borrador sobre la base de hoy"; (cd supabase/tests/local && psql -d "$base4" -v ON_ERROR_STOP=1 -q -f quitar_borrador.sql | tail -2 | head -1)
psql -d "$base4" -v ON_ERROR_STOP=1 -q -f supabase/reversas/quitar_borrador.sql
[[ "$(huella4)" == "$antes" ]] && echo "== reversa de quitar_borrador: base igual que antes" || { echo "FALLA | la reversa de quitar_borrador no deja la base igual"; exit 1; }
