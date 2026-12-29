-- PROPUESTA (no aplicada a la base real). Reversa: supabase/reversas/quitar_borrador.sql
-- El cliente puede quitar un borrador que no mandó (por ejemplo, uno repetido).
-- No se borra nada: queda como «cancelada», con su registro en el historial, y deja de verse en sus listas.
create or replace function public.discard_draft(_req uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests;
begin
  select * into r from public.requests where id = _req for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  perform public._require_writer(r.org_id);
  if r.status <> 'borrador' then
    raise exception 'Solo se puede quitar una solicitud que todavía no mandas.' using errcode = 'P0001';
  end if;
  update public.requests set status = 'cancelada' where id = _req;
  perform public._log(_req, 'cancelada', 'El cliente quitó este borrador');
end $$;

revoke all on function public.discard_draft(uuid) from public, anon;
grant execute on function public.discard_draft(uuid) to authenticated;
