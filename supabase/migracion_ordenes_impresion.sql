-- Órdenes de impresión por parte (OP Carátula, OP Taco, OP Insertos…) -- Conde 2026-12-12.
-- Se crean solas cuando una ficha del Kanban llega a "En Producción". Una fila por ficha; cada parte va dentro de "partes"
-- (datos editables, imagen de esa parte del montaje y el plano de corte del papel). Las editan producción y administrador.
-- Las imágenes viven en el bucket 'tactical-fotos', carpeta ordenes_impresion/. El Hub borra solas las de más de 120 días.

create table if not exists public.ordenes_impresion (
  id uuid primary key default gen_random_uuid(),
  ficha_id text not null unique,
  ot text,
  cliente text,
  partes jsonb not null default '[]'::jsonb,
  estado text not null default 'pendiente',      -- pendiente (botón rojo «Revisar OP») | revisada | en_revision (la ficha volvió a Diseño)
  revisada_por text,
  revisada_at timestamptz,
  creado_por text,
  editado_por text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ordenes_impresion_ot_idx on public.ordenes_impresion (ot);

alter table public.ordenes_impresion enable row level security;
drop policy if exists "autenticados_todo_ordenes_impresion" on public.ordenes_impresion;
create policy "autenticados_todo_ordenes_impresion" on public.ordenes_impresion for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- RLS solo no alcanza: toda tabla nueva necesita su GRANT explícito a "authenticated"
grant select, insert, update, delete on public.ordenes_impresion to authenticated;

-- Montajes y Sherpas guarda además una imagen pequeña de cada parte del montaje (de ahí sale la imagen de cada OP).
alter table public.montajes_cuaderno add column if not exists partes jsonb;
