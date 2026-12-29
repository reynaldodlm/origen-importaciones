-- REVERSA de supabase/migrations/20261229011853_proveedores_cotizacion_pago.sql (aplicada en la base real el 29 dic 2026). Solo si se decide quitarla.
-- Borra las tablas nuevas CON sus datos (proveedores, cotizaciones, pagos, cuentas, avances y avisos) y la columna de etapa.
-- Lo que ya existía antes queda como estaba: esta migración no cambió funciones ni reglas existentes.
begin;
drop policy if exists expedientes_comprobante_insert on storage.objects;
drop policy if exists expedientes_comprobante_read on storage.objects;
drop trigger if exists requests_stage on public.requests;
drop trigger if exists audit_request_stage on public.requests;
drop table if exists public.notices, public.tracking_events, public.payments, public.bank_accounts,
  public.installments, public.quote_items, public.quotes, public.supplier_options cascade;
drop function if exists
  public._stage_n(text), public.tg_request_stage(), public._set_stage(uuid, text, text),
  public.tg_quote_frozen(), public.tg_quote_parts_frozen(), public.tg_append_only(), public.tg_payment_closed(),
  public.can_see_quote(uuid), public._notify(uuid, text, text, boolean), public.take_notices(int), public.close_notice(bigint, text),
  public.add_supplier_option(uuid, text, numeric, text, text, int, text), public.update_supplier_option(uuid, text, boolean),
  public.save_quote_draft(uuid, jsonb, jsonb, numeric, text, date, date, text), public.quote_total(uuid), public._today_mx(),
  public.send_quote(uuid), public.decide_quote(uuid, boolean, numeric, text), public.add_bank_account(text, text, text),
  public.approve_bank_account(uuid), public.payment_instructions(uuid), public.installment_paid(uuid),
  public.report_payment(uuid, numeric, uuid), public.review_payment(uuid, boolean, numeric, text, text),
  public.add_tracking(uuid, text, date, text, text, uuid, bigint), public.is_receipt_path(text), public.payments_to_review();
drop index if exists public.requests_stage_idx;
alter table public.requests drop column if exists stage;
commit;
