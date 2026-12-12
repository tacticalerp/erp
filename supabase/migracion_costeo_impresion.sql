-- Costeo de Impresión (Ricoh Pro C5100S vs offset) -- Conde 2026-11-30.
-- Los parámetros (precios de tóner, desgaste, tarifas offset) y el historial de cotizaciones viven aquí.
-- Son costos internos: solo ven y escriben los roles administrador y producción; solo el administrador
-- cambia los parámetros. (El servicio de nube valida el mismo rol con Supabase en cada llamada.)

create table if not exists public.costeo_impresion_parametros (
  id smallint primary key default 1 check (id = 1),
  config jsonb not null,
  actualizado_en timestamptz not null default now(),
  actualizado_por text
);

create table if not exists public.costeo_impresion_historial (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  creado_por text,
  archivo text not null,
  formato text not null,
  cantidad integer not null,
  piezas integer,
  digital_total numeric(14,2),
  digital_unitario numeric(14,2),
  offset_total numeric(14,2),
  conviene text,
  resultado jsonb not null
);
create index if not exists costeo_impresion_historial_creado_idx on public.costeo_impresion_historial (creado_en desc);

alter table public.costeo_impresion_parametros enable row level security;
alter table public.costeo_impresion_historial enable row level security;

drop policy if exists costeo_param_leer on public.costeo_impresion_parametros;
drop policy if exists costeo_param_admin_insert on public.costeo_impresion_parametros;
drop policy if exists costeo_param_admin_update on public.costeo_impresion_parametros;
create policy costeo_param_leer on public.costeo_impresion_parametros for select to authenticated
  using (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol in ('administrador','produccion')));
create policy costeo_param_admin_insert on public.costeo_impresion_parametros for insert to authenticated
  with check (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol = 'administrador'));
create policy costeo_param_admin_update on public.costeo_impresion_parametros for update to authenticated
  using (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol = 'administrador'))
  with check (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol = 'administrador'));

drop policy if exists costeo_hist_leer on public.costeo_impresion_historial;
drop policy if exists costeo_hist_insertar on public.costeo_impresion_historial;
drop policy if exists costeo_hist_borrar on public.costeo_impresion_historial;
create policy costeo_hist_leer on public.costeo_impresion_historial for select to authenticated
  using (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol in ('administrador','produccion')));
create policy costeo_hist_insertar on public.costeo_impresion_historial for insert to authenticated
  with check (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol in ('administrador','produccion')));
create policy costeo_hist_borrar on public.costeo_impresion_historial for delete to authenticated
  using (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol = 'administrador'));

-- RLS solo no alcanza: GRANT explícito a "authenticated"
grant select, insert, update on public.costeo_impresion_parametros to authenticated;
grant select, insert, delete on public.costeo_impresion_historial to authenticated;
