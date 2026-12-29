-- REVERSA de supabase/propuestas/20261229_operacion_real.sql. Solo si se decide quitarla después de aplicarla.
-- Borra las tablas nuevas CON sus datos (fábricas, especialistas, costos, compras, pagos a fábrica, calidad, envío, almacén y
-- lo que sigue) y sus funciones. Lo que ya existía antes queda como estaba: la propuesta no cambió nada existente.
-- La bitácora (audit_log y request_events) conserva lo que se anotó mientras estuvo puesta.
begin;
drop table if exists public.next_steps, public.warehouse_entries, public.shipments, public.inspections, public.supplier_payments,
  public.purchase_orders, public.operation_costs, public.operation_terms, public.specialists, public.suppliers cascade;
drop function if exists
  public.ops_board(), public.op_detail(uuid), public.team_board(), public.ops_log(int),
  public.save_supplier(uuid, text, text, text, text, text, text, boolean),
  public.save_specialist(uuid, text, text, text, text, text, boolean),
  public.set_next_step(uuid, text, public.staff_role, date, uuid), public.done_next_step(uuid), public.set_profit_mode(uuid, text),
  public.add_cost(uuid, text, numeric, text, numeric, text, boolean), public.void_cost(uuid, text),
  public.save_purchase_order(uuid, uuid, numeric, text, numeric, date, date, text), public.set_purchase_status(uuid, text, date),
  public.add_supplier_payment(uuid, text, numeric, text, numeric, date, boolean), public.mark_supplier_paid(uuid, date, text),
  public.void_supplier_payment(uuid, text), public.schedule_inspection(uuid, date, uuid), public.close_inspection(uuid, text, date, text),
  public.save_shipment(uuid, text, text, text, text, date, date, date, uuid, uuid, text, date),
  public.save_warehouse(uuid, text, date, int, text, date, date, text),
  public._require_operation(uuid, public.staff_role[], boolean), public.staff_money_on(uuid), public.staff_on_operation(uuid),
  public._demo_ok(uuid), public._caller_demo(), public._fx(text, numeric), public._money(numeric), public._text(text, text, int, int);
commit;
