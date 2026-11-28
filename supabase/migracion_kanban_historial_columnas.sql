-- Conde 2026-11-28: el Kanban anota sola la fecha de cada cambio de columna (para el indicador "¿Entregamos a tiempo?").
-- Correr UNA sola vez en el SQL Editor de Supabase. No borra ni cambia datos existentes.
alter table public.kanban_fichas add column if not exists historial_columnas jsonb default '[]'::jsonb;
