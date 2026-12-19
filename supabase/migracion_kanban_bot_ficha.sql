-- Ficha del Kanban creada desde un pedido del bot de WhatsApp ("Aprobar a Kanban"), 2026-12-18.
-- 1) kanban_contacto: celular y dirección de entrega del cliente. Los ve y edita SOLO el administrador (la restricción está
--    en la base de datos, no solo en la pantalla). Cualquier usuario puede CREAR la fila al aprobar el pedido (así quien aprueba
--    puede dejar la dirección que le dio el cliente), pero solo el administrador puede leerla, cambiarla o borrarla.
-- 2) kanban_bot_fotos: por cada rompecabezas de la ficha, el nombre de archivo para el montaje del plotter y las rutas de la foto
--    original y de la vista previa (en el bucket bot-rompecabezas-media). No hay datos personales ni precios.
-- Correr UNA vez en el SQL Editor de Supabase.

create table if not exists public.kanban_contacto (
  ficha_id uuid primary key references public.kanban_fichas(id) on delete cascade,
  celular text,
  direccion text,
  updated_at timestamptz not null default now()
);
alter table public.kanban_contacto enable row level security;
drop policy if exists "kc_crear" on public.kanban_contacto;
drop policy if exists "kc_admin_leer" on public.kanban_contacto;
drop policy if exists "kc_admin_editar" on public.kanban_contacto;
drop policy if exists "kc_admin_borrar" on public.kanban_contacto;
create policy "kc_crear" on public.kanban_contacto for insert to authenticated with check (true);
create policy "kc_admin_leer" on public.kanban_contacto for select to authenticated
  using (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol = 'administrador'));
create policy "kc_admin_editar" on public.kanban_contacto for update to authenticated
  using (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol = 'administrador'))
  with check (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol = 'administrador'));
create policy "kc_admin_borrar" on public.kanban_contacto for delete to authenticated
  using (exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol = 'administrador'));
grant select, insert, update, delete on public.kanban_contacto to authenticated;

create table if not exists public.kanban_bot_fotos (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references public.kanban_fichas(id) on delete cascade,
  orden integer not null default 0,
  nombre text,            -- nombre de archivo para el montaje, ej. Laura-Gomez_300f_50x33cm_2026-12-18
  ruta_original text,     -- foto original del cliente (bucket bot-rompecabezas-media)
  ruta_preview text,      -- vista previa que aprobó el cliente
  fichas integer,
  medida text,
  created_at timestamptz not null default now()
);
create index if not exists kanban_bot_fotos_ficha_idx on public.kanban_bot_fotos (ficha_id);
alter table public.kanban_bot_fotos enable row level security;
drop policy if exists "autenticados_todo_kanban_bot_fotos" on public.kanban_bot_fotos;
create policy "autenticados_todo_kanban_bot_fotos" on public.kanban_bot_fotos for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
grant select, insert, update, delete on public.kanban_bot_fotos to authenticated;
