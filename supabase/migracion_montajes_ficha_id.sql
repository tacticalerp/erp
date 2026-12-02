-- Montaje de Cuaderno <-> ficha del Kanban (Conde 2026-12-02).
-- La ficha del Kanban muestra el montaje guardado con su misma OT. Cuando una OT tiene VARIOS productos (una ficha por producto),
-- el montaje guarda además a qué ficha pertenece (ficha_id), para que cada producto vea el suyo. Si ficha_id queda vacío, el
-- montaje es "de toda la OT" y se ve en todas las fichas de esa OT. Con un solo producto no hace falta.
-- Sin correr este SQL todo sigue funcionando por OT; solo falla guardar un montaje "para un producto concreto".
alter table public.montajes_cuaderno add column if not exists ficha_id text;
create index if not exists montajes_cuaderno_ot_idx on public.montajes_cuaderno (ot);
