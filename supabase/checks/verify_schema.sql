-- Read-only check of a REELO database after running 0001_init.sql and 0002_inventory_security.sql.
-- Paste into Supabase SQL Editor and Run. Every row should say ok = true. Changes nothing.
with
tables(name) as (values ('products'),('product_colours'),('product_sizes'),('product_stock'),('photos'),('orders'),('order_items'),('login_attempts')),
fns(sig) as (values ('save_product(jsonb)'),('set_stock(text,jsonb)'),('create_order(jsonb,integer,integer)'),('set_order_status(uuid,text)')),
idx(name) as (values ('orders_created_idx'),('order_items_order_idx'),('orders_idempotency_idx'),('orders_client_idx'),('orders_phone_idx'),('orders_status_idx'),('login_attempts_idx')),
checks(item, ok, detail) as (
  select 'table ' || t.name, to_regclass('public.' || t.name) is not null, '' from tables t
  union all
  select 'row level security on ' || t.name, coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.' || t.name)), false), '' from tables t
  union all
  select 'no public policies on ' || t.name, not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.name), '' from tables t
  union all
  select 'public roles have no rights on ' || t.name,
    to_regclass('public.' || t.name) is not null
    and not has_table_privilege('anon', 'public.' || t.name, 'select,insert,update,delete')
    and not has_table_privilege('authenticated', 'public.' || t.name, 'select,insert,update,delete'), '' from tables t
  union all
  select 'function ' || f.sig, to_regprocedure('public.' || f.sig) is not null, '' from fns f
  union all
  select 'public roles cannot call ' || f.sig,
    to_regprocedure('public.' || f.sig) is not null
    and not has_function_privilege('anon', to_regprocedure('public.' || f.sig), 'execute')
    and not has_function_privilege('authenticated', to_regprocedure('public.' || f.sig), 'execute'), '' from fns f
  union all
  select 'old create_order(jsonb) removed', to_regprocedure('public.create_order(jsonb)') is null, ''
  union all
  select 'index ' || i.name, to_regclass('public.' || i.name) is not null, '' from idx i
  union all
  select 'stock can never go below 0',
    exists (select 1 from pg_constraint where conrelid = to_regclass('public.product_stock') and contype = 'c' and pg_get_constraintdef(oid) like '%quantity >= 0%'), ''
  union all
  select 'duplicate checkout key is unique',
    exists (select 1 from pg_indexes where indexname = 'orders_idempotency_idx' and indexdef like 'CREATE UNIQUE%'), ''
  union all
  select 'every listed colour x size has a stock row',
    not exists (select 1 from product_colours c join product_sizes s on s.product_id = c.product_id
                left join product_stock st on st.product_id = c.product_id and st.colour = c.name and st.size = s.size
                where st.product_id is null), ''
  union all
  select 'photos bucket is public, 5 MB, images only',
    exists (select 1 from storage.buckets where id = 'photos' and public and file_size_limit = 5242880
            and allowed_mime_types @> array['image/webp','image/jpeg','image/png'] and cardinality(allowed_mime_types) = 3),
    coalesce((select 'public=' || public || ' limit=' || file_size_limit || ' types=' || array_to_string(allowed_mime_types, ',') from storage.buckets where id = 'photos'), 'bucket missing')
)
select item, ok, detail from checks order by ok, item;
