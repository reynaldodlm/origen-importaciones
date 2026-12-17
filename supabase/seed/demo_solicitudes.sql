-- Solicitudes DEMO para la vista previa. Se crean con las mismas funciones que usa la app,
-- suplantando a los usuarios demo (no se escribe directo en las tablas).
-- Idempotente: no hace nada si la organización demo ya tiene solicitudes.
do $$
declare
  lucia uuid := 'd0000000-0000-4000-8000-000000000001';
  marina uuid := 'd0000000-0000-4000-8000-000000000003';
  daniel uuid := 'd0000000-0000-4000-8000-000000000004';
  orgA uuid; orgB uuid; r1 uuid; r2 uuid; r3 uuid; r4 uuid;
begin
  select org_id into orgA from public.memberships where user_id = lucia;
  select org_id into orgB from public.memberships where user_id = marina;
  if exists (select 1 from public.requests where org_id in (orgA, orgB)) then return; end if;

  -- Lucía (Textiles del Norte)
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', lucia, 'role', 'authenticated')::text, true);
  r1 := public.create_request(orgA, 'se_que_quiero', 'Sudaderas de algodón 400 g');
  perform public.save_request_draft(r1, 'Sudaderas de algodón 400 g',
    '{"producto":"Sudaderas con capucha, algodón perchado 400 g, corte oversize","uso":"marca_propia","cantidad":"Unas 1,200 piezas por pedido","especificaciones":"Tallas S a XL, 4 colores lisos, bordado al pecho","destino":"Monterrey"}'::jsonb,
    array['normas','fecha_deseada'], 'CN', false);
  perform public.submit_request(r1, '[{"field":"normas","question":"Revisar qué normas o etiquetado aplican en México."},{"field":"fecha_deseada","question":"Acordar fecha objetivo de llegada."}]'::jsonb);

  r2 := public.create_request(orgA, 'se_que_quiero', 'Ropa mixta por kilo');
  perform public.save_request_draft(r2, 'Ropa mixta por kilo',
    '{"producto":"Lote de ropa por kilogramo para tiendas de segunda","uso":"reventa","textil_tipo":"mixta","textil_kg":"500","textil_calidad":"Primera y segunda, mezcla de tallas adulto","destino":"Saltillo"}'::jsonb,
    '{}', 'sin_definir', true);
  perform public.submit_request(r2, '[]'::jsonb);

  r3 := public.create_request(orgA, 'marca_propia', 'Termos de acero con logo');
  perform public.save_request_draft(r3, 'Termos de acero con logo',
    '{"producto":"Termos de acero inoxidable de 750 ml con logo grabado"}'::jsonb, array['cantidad'], 'sin_definir', false);

  -- Marina (Casa Aurora)
  perform set_config('request.jwt.claims', json_build_object('sub', marina, 'role', 'authenticated')::text, true);
  r4 := public.create_request(orgB, 'foto_o_enlace', 'Lámparas de cerámica');
  perform public.save_request_draft(r4, 'Lámparas de cerámica',
    '{"producto":"Lámparas de mesa con base de cerámica esmaltada","uso":"reventa","cantidad":"200 piezas"}'::jsonb,
    '{}', 'sin_definir', false);
  perform public.submit_request(r4, '[]'::jsonb);

  -- Daniel (asesor) trabaja las de Lucía
  perform set_config('request.jwt.claims', json_build_object('sub', daniel, 'role', 'authenticated')::text, true);
  perform public.take_request(r1);
  perform public.request_info(r1, array['¿Las tallas van en la misma proporción o hay más de M y L?']);
  perform public.take_request(r2);
  perform public.add_internal_note(r2, 'Pedir al proveedor fotos de pacas abiertas antes de cotizar.');
  perform public.define_scope(r2, 'TR', 'Lote mixto por kilo, 500 kg por envío, primera y segunda. Buscar en Turquía; la cotización se arma por kilo neto recibido.');

  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
end $$;
