-- Respaldo automático de TODAS las tablas (Conde 2026-12-12: "que no se pierda información").
-- La función send-backup le pregunta a la base qué tablas existen y las respalda todas, así una tabla
-- nueva nunca queda por fuera del respaldo semanal aunque nadie la agregue a la lista fija.
-- Solo devuelve NOMBRES de tablas (no datos). La ejecuta la función de respaldo (service_role).

create or replace function public.tactical_tablas_respaldo()
returns setof text
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select c.relname::text
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')      -- tablas normales y particionadas (no vistas)
    and not c.relispartition
  order by c.relname;
$$;

revoke all on function public.tactical_tablas_respaldo() from public, anon, authenticated;
grant execute on function public.tactical_tablas_respaldo() to service_role;

-- Verificar: debe listar todas las tablas del ERP
-- select * from public.tactical_tablas_respaldo();
