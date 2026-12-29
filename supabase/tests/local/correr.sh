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
# Proveedores, cotización y pago (ya en migraciones) sobre la base de hoy, sin las propuestas.
base2="origen_pruebas_base_$$"
createdb "$base2"
trap 'dropdb "$base"; dropdb "$base2"' EXIT
for f in supabase/tests/local/00_base_supabase.sql supabase/migrations/*.sql supabase/seed/demo_usuarios.sql \
         supabase/seed/demo_solicitudes.sql; do
  psql -d "$base2" -v ON_ERROR_STOP=1 -q -f "$f"; done
echo "== despues sobre la base de hoy"; (cd supabase/tests/local && psql -d "$base2" -v ON_ERROR_STOP=1 -q -f despues_base.sql)
for f in supabase/propuestas/*.sql; do correr -f "$f"; done
echo "== Con las propuestas"; permisos
for p in propuesta cotizar despues; do echo "== $p"; correr -f "supabase/tests/local/$p.sql"; done
