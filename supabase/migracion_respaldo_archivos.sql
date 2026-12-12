-- Respaldo de ARCHIVOS (fotos del Kanban, cotizaciones, B2C, logos, imágenes de las OP, fotos del bot) en Google Drive.
-- Conde 2026-12-12. La función send-backup (modo "archivos") usa esta lista para que el programa de Drive copie
-- solo los archivos nuevos o cambiados. Se excluyen los montajes (montajes/...): son temporales (3 meses) y pesados.
-- Solo devuelve nombres, tamaños y fechas (no el contenido). La ejecuta la función de respaldo (service_role).

create or replace function public.tactical_archivos_respaldo()
returns table (bucket text, ruta text, bytes bigint, actualizado timestamptz)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select o.bucket_id::text, o.name::text, coalesce((o.metadata->>'size')::bigint, 0), coalesce(o.updated_at, o.created_at)
  from storage.objects o
  where o.name not like 'montajes/%'
    and o.name not like '%.emptyFolderPlaceholder'
  order by o.bucket_id, o.name;
$$;

revoke all on function public.tactical_archivos_respaldo() from public, anon, authenticated;
grant execute on function public.tactical_archivos_respaldo() to service_role;

-- Verificar: debe listar los archivos (sin montajes)
-- select bucket, count(*), round(sum(bytes)/1048576.0, 1) as mb from public.tactical_archivos_respaldo() group by 1;
