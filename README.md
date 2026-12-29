# ORIGEN (nombre provisional)

Plataforma de importaciones China y Turquía → México.

- `/app`: app del cliente (pedir, seguir y aprobar importaciones).
- `/admin`: sistema del administrador (equipo interno).

> ORIGEN es un nombre de trabajo, no una marca aprobada.

## Estado

| Recorrido | Qué cubre | Estado |
| --- | --- | --- |
| R0 | Bases: sesión, organizaciones, roles internos separados, permisos por fila, archivos privados, bitácora | Hecho |
| R1 | Solicitud guiada con "no lo sé" → pendientes → asesor toma, pide datos y define el alcance (versión inmutable) | Hecho |
| R2 a R6 | Búsqueda de proveedor, cotización, pago, operación, entrega | Siguientes |

## Arquitectura

- Next.js 16 (App Router, `src/proxy.ts` protege `/app` y `/admin`).
- Supabase: Postgres con RLS de solo lectura; **toda escritura pasa por funciones `SECURITY DEFINER`** que validan organización, rol y estado. Los roles internos viven en `staff_roles`, separados de las membresías de cliente; registrarse nunca da un rol interno.
- Archivos en el bucket privado `expedientes`, ruta `{org}/{solicitud}/{archivo}`, descarga con URL firmada de 2 minutos.
- Dinero: decimal en texto con moneda obligatoria (MXN o USD), nunca flotantes.

Migraciones en `supabase/migrations`. Datos demo en `supabase/seed` (la contraseña nunca está en el repositorio).

## Variables de entorno

| Variable | Dónde | Nota |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | todas | URL del proyecto |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | todas | llave pública (no privilegiada) |
| `DEMO_MODE` | solo vista previa | `1` muestra el panel de acceso demo |
| `DEMO_PASSWORD` | solo vista previa | contraseña de los usuarios demo; marcada como sensible |

La app no usa la llave `service_role` en ningún lado.

## Pruebas

```bash
npm test                 # reglas del brief, colas de Mando, destino al entrar, mensajes y números (vitest)
npm run build            # compila y revisa tipos
```

`supabase/tests/permisos.sql` corre 31 pruebas de permisos suplantando usuarios demo
(cliente A contra cliente B, lector, asesor, dirección, visitante sin sesión, archivos privados)
y deshace todo al final. Cada rechazo debe fallar por su propio motivo, no por cualquier error.
Se regenera con `python3 supabase/tests/generar_permisos.py supabase/tests/permisos.sql`.

Para correrlas sin tocar la base real, con un PostgreSQL local y desechable:

```bash
PGHOST=/ruta/al/socket PGUSER=postgres supabase/tests/local/correr.sh
```

`supabase/tests/visibilidad.sql` prueba quién ve cada solicitud y que avance cuando el cliente contesta.
Sirve en local y en la base real: termina siempre con un error a propósito ("RESULTADOS …"), así no guarda nada.

`supabase/reversas/` deshace una migración ya aplicada. Se corre a mano y solo si hace falta.

## Propuestas sin aplicar

`supabase/propuestas/` guarda cambios de base escritos y probados en local que **no están aplicados**.
Están fuera de `supabase/migrations` a propósito. Al aprobarse, se mueven ahí con su fecha.

Van en orden de nombre, y cada una supone la anterior:

1. `20261228_auditoria.sql`: cancelar y reabrir, respuestas a "no lo sé", reasignar y validar archivos. Lo de quién ve cada solicitud y la solicitud atorada ya se aplicó aparte, en `20261228223418_solicitud_y_visibilidad.sql`.
2. `20261229_cotizar_sin_cuenta.sql`: cotizar sin cuenta, en una tabla aparte.

Proveedores, cotización, pago, avance y avisos ya se aplicaron el 29 dic 2026 en
`20261229011853_proveedores_cotizacion_pago.sql` (reversa en `supabase/reversas/`).

Al aplicarlas se mueven a `supabase/migrations/`.
