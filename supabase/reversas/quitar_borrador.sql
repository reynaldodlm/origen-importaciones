-- Reversa de supabase/propuestas/20261229_quitar_borrador.sql
-- Los borradores ya quitados se quedan como «cancelada»; esto solo quita la función.
drop function if exists public.discard_draft(uuid);
