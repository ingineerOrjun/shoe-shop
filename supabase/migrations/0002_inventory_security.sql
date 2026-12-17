-- Stock per colour and size, safe ordering, duplicate protection, rate limits, login attempt tracking.
-- Run once in Supabase SQL Editor AFTER 0001_init.sql. Safe to run again.

-- ---------- stock ----------
create table if not exists product_stock (
  product_id text not null references products(id) on delete cascade,
  colour     text not null,
  size       integer not null check (size between 15 and 50),
  quantity   integer not null default 0 check (quantity >= 0 and quantity <= 100000),
  primary key (product_id, colour, size)
);
alter table product_stock enable row level security;

-- Every existing colour x size starts at 0 pairs; the owner enters real counts in /admin
insert into product_stock (product_id, colour, size, quantity)
  select c.product_id, c.name, s.size, 0
  from product_colours c join product_sizes s on s.product_id = c.product_id
on conflict do nothing;

-- ---------- orders: duplicates and rate limits ----------
alter table orders add column if not exists idempotency_key uuid;
alter table orders add column if not exists client_hash text;
create unique index if not exists orders_idempotency_idx on orders (idempotency_key) where idempotency_key is not null;
create index if not exists orders_client_idx on orders (client_hash, created_at desc);
create index if not exists orders_phone_idx  on orders (phone, created_at desc);
create index if not exists orders_status_idx on orders (status, created_at desc);

-- ---------- owner sign-in attempts (shared by every server instance) ----------
create table if not exists login_attempts (
  id          bigint generated always as identity primary key,
  client_hash text not null,
  created_at  timestamptz not null default now()
);
create index if not exists login_attempts_idx on login_attempts (client_hash, created_at desc);
alter table login_attempts enable row level security;

-- ---------- save_product: also keeps one stock row per colour x size ----------
create or replace function save_product(p jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare pid text := p->>'id';
begin
  insert into products (id, name, style, art_type, price, sale_price, genders, uses, description, available, is_new, is_sample, position, created_at)
  values (
    pid, p->>'name', p->>'style', p->>'type', (p->>'price')::int, nullif(p->>'salePrice', '')::int,
    array(select jsonb_array_elements_text(p->'genders')), array(select jsonb_array_elements_text(p->'uses')),
    coalesce(p->>'description', ''), (p->>'available')::boolean, (p->>'isNew')::boolean, coalesce((p->>'isSample')::boolean, false),
    (p->>'position')::int, coalesce((p->>'createdAt')::timestamptz, now())
  )
  on conflict (id) do update set
    name = excluded.name, style = excluded.style, art_type = excluded.art_type, price = excluded.price,
    sale_price = excluded.sale_price, genders = excluded.genders, uses = excluded.uses,
    description = excluded.description, available = excluded.available, is_new = excluded.is_new,
    position = excluded.position, updated_at = now();

  delete from product_colours where product_id = pid;
  insert into product_colours (product_id, name, position)
    select pid, c.value, c.ordinality - 1 from jsonb_array_elements_text(p->'colours') with ordinality as c(value, ordinality);

  delete from product_sizes where product_id = pid;
  insert into product_sizes (product_id, size)
    select pid, s::int from jsonb_array_elements_text(p->'sizes') as s;

  -- Stock rows follow the listed colours and sizes. Existing counts are kept.
  delete from product_stock st where st.product_id = pid
    and (st.colour not in (select name from product_colours where product_id = pid)
      or st.size not in (select size from product_sizes where product_id = pid));
  insert into product_stock (product_id, colour, size, quantity)
    select pid, c.name, s.size, 0 from product_colours c join product_sizes s on s.product_id = c.product_id
    where c.product_id = pid
  on conflict do nothing;
end $$;

-- ---------- set_stock: owner edits, refused if an order changed the count meanwhile ----------
-- changes: [{"colour":"Ember","size":40,"quantity":5,"expected":3}]  ("expected" optional)
create or replace function set_stock(pid text, changes jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare
  c jsonb;
  cur integer;
begin
  for c in select value from jsonb_array_elements(changes) order by value->>'colour', (value->>'size')::int loop
    select quantity into cur from product_stock
      where product_id = pid and colour = c->>'colour' and size = (c->>'size')::int for update;
    if not found then
      raise exception 'unknown_variant:%|%', c->>'colour', c->>'size';
    end if;
    if c ? 'expected' and cur <> (c->>'expected')::int then
      raise exception 'stock_changed:%|%', c->>'colour', c->>'size';
    end if;
    update product_stock set quantity = (c->>'quantity')::int
      where product_id = pid and colour = c->>'colour' and size = (c->>'size')::int;
  end loop;
end $$;

-- ---------- create_order: one transaction for limits, duplicates, stock and the order ----------
drop function if exists create_order(jsonb);
create or replace function create_order(o jsonb, max_per_client integer, max_per_phone integer) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  saved orders;
  i jsonb;
  key uuid := nullif(o->>'idempotencyKey', '')::uuid;
begin
  -- Same checkout sent twice: return the first order
  if key is not null then
    perform pg_advisory_xact_lock(hashtextextended('order:' || key::text, 0));
    select * into saved from orders where idempotency_key = key;
    if found then
      return jsonb_build_object('id', saved.id, 'duplicate', true);
    end if;
  end if;

  -- Limits per connection and per phone in the last hour (locks make parallel requests count correctly)
  perform pg_advisory_xact_lock(hashtextextended('client:' || coalesce(o->>'clientHash', ''), 0));
  perform pg_advisory_xact_lock(hashtextextended('phone:' || (o->>'phone'), 0));
  if (select count(*) from orders where client_hash = o->>'clientHash' and created_at > now() - interval '1 hour') >= max_per_client
     or (select count(*) from orders where phone = o->>'phone' and status <> 'cancelled' and created_at > now() - interval '1 hour') >= max_per_phone then
    raise exception 'rate_limited';
  end if;

  -- Take the pairs from stock, in a fixed order so parallel orders cannot deadlock
  for i in select value from jsonb_array_elements(o->'items') order by value->>'productId', value->>'colour', (value->>'size')::int loop
    update product_stock set quantity = quantity - (i->>'quantity')::int
      where product_id = i->>'productId' and colour = i->>'colour' and size = (i->>'size')::int
        and quantity >= (i->>'quantity')::int;
    if not found then
      raise exception 'out_of_stock:%|%|%', i->>'productId', i->>'colour', i->>'size';
    end if;
  end loop;

  insert into orders (customer_name, phone, fulfilment, address, payment_method, total, idempotency_key, client_hash)
  values (o->>'customerName', o->>'phone', o->>'fulfilment', coalesce(o->>'address', ''), o->>'paymentMethod', (o->>'total')::int, key, o->>'clientHash')
  returning * into saved;

  insert into order_items (order_id, product_id, product_name, colour, size, quantity, unit_price)
    select saved.id, x->>'productId', x->>'productName', x->>'colour', (x->>'size')::int, (x->>'quantity')::int, (x->>'unitPrice')::int
    from jsonb_array_elements(o->'items') as x;

  return jsonb_build_object('id', saved.id, 'duplicate', false);
end $$;

-- ---------- set_order_status: cancelled is final, and cancelling returns the pairs exactly once ----------
create or replace function set_order_status(oid uuid, new_status text) returns void
language plpgsql security invoker set search_path = public as $$
declare cur text;
begin
  select status into cur from orders where id = oid for update;
  if not found then
    raise exception 'order_not_found';
  end if;
  if cur = new_status then
    return;
  end if;
  if cur = 'cancelled' then
    raise exception 'bad_transition:%>%', cur, new_status;
  end if;
  if new_status = 'cancelled' then
    -- Pairs go back to stock; variants deleted since the order are skipped
    update product_stock st set quantity = st.quantity + i.quantity
      from order_items i
      where i.order_id = oid and st.product_id = i.product_id and st.colour = i.colour and st.size = i.size;
  end if;
  update orders set status = new_status where id = oid;
end $$;

revoke all on function save_product(jsonb) from public, anon, authenticated;
revoke all on function set_stock(text, jsonb) from public, anon, authenticated;
revoke all on function create_order(jsonb, integer, integer) from public, anon, authenticated;
revoke all on function set_order_status(uuid, text) from public, anon, authenticated;

-- ---------- defence in depth: the site's server uses only the service role ----------
-- Row level security already hides every row from the public API roles; also take away their table rights,
-- for these tables and for any created later in this schema.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
