-- REELO JUTA GHAR schema. Run once in Supabase: Dashboard > SQL Editor > paste > Run.
-- All tables have row level security on and no public policies: only the website's server
-- (with the service role key) can read or write. The browser never talks to the database directly.

create table if not exists products (
  id           text primary key check (id ~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$'),
  name         text not null check (char_length(name) between 2 and 80),
  style        text not null,
  art_type     text not null,                        -- drawn shoe shown when there is no photo
  price        integer not null check (price > 0),   -- regular price, NPR
  sale_price   integer check (sale_price > 0 and sale_price < price),
  genders      text[] not null default '{}',
  uses         text[] not null default '{}',
  description  text not null default '',
  available    boolean not null default true,
  is_new       boolean not null default false,
  is_sample    boolean not null default false,       -- demonstration data from the seed script
  position     integer not null default 1000,        -- featured order, lowest first
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists product_colours (
  product_id text not null references products(id) on delete cascade,
  name       text not null,
  position   integer not null default 0,
  primary key (product_id, name)
);

create table if not exists product_sizes (
  product_id text not null references products(id) on delete cascade,
  size       integer not null check (size between 15 and 50),
  primary key (product_id, size)
);

create table if not exists photos (
  slot       text primary key,       -- hero, cat-men, p-<product id>, p-<product id>-2 (pair), -3 (detail), -4 (sole)
  url        text not null,          -- large image
  thumb      text not null,          -- small image for cards
  path       text not null,          -- storage path of the large image
  thumb_path text not null,
  updated_at timestamptz not null default now()
);

create table if not exists orders (
  id             uuid primary key default gen_random_uuid(),
  number         bigint generated always as identity unique,
  created_at     timestamptz not null default now(),
  customer_name  text not null,
  phone          text not null check (phone ~ '^9[0-9]{9}$'),
  fulfilment     text not null check (fulfilment in ('pickup', 'delivery')),
  address        text not null default '',
  payment_method text not null default 'cash',
  status         text not null default 'new' check (status in ('new', 'confirmed', 'ready', 'delivered', 'cancelled')),
  total          integer not null check (total >= 0)
);

create table if not exists order_items (
  id           bigint generated always as identity primary key,
  order_id     uuid not null references orders(id) on delete cascade,
  product_id   text,                 -- kept as text so old orders survive a product being deleted
  product_name text not null,
  colour       text not null,
  size         integer not null,
  quantity     integer not null check (quantity between 1 and 9),
  unit_price   integer not null check (unit_price >= 0)
);

create index if not exists orders_created_idx on orders (created_at desc);
create index if not exists order_items_order_idx on order_items (order_id);

alter table products        enable row level security;
alter table product_colours enable row level security;
alter table product_sizes   enable row level security;
alter table photos          enable row level security;
alter table orders          enable row level security;
alter table order_items     enable row level security;

-- Saves a product with its colours and sizes in one transaction
create or replace function save_product(p jsonb) returns void
language plpgsql security invoker set search_path = public as $$
begin
  insert into products (id, name, style, art_type, price, sale_price, genders, uses, description, available, is_new, is_sample, position, created_at)
  values (
    p->>'id', p->>'name', p->>'style', p->>'type', (p->>'price')::int, nullif(p->>'salePrice', '')::int,
    array(select jsonb_array_elements_text(p->'genders')), array(select jsonb_array_elements_text(p->'uses')),
    coalesce(p->>'description', ''), (p->>'available')::boolean, (p->>'isNew')::boolean, coalesce((p->>'isSample')::boolean, false),
    (p->>'position')::int, coalesce((p->>'createdAt')::timestamptz, now())
  )
  on conflict (id) do update set
    name = excluded.name, style = excluded.style, art_type = excluded.art_type, price = excluded.price,
    sale_price = excluded.sale_price, genders = excluded.genders, uses = excluded.uses,
    description = excluded.description, available = excluded.available, is_new = excluded.is_new,
    position = excluded.position, updated_at = now();

  delete from product_colours where product_id = p->>'id';
  insert into product_colours (product_id, name, position)
    select p->>'id', c.value, c.ordinality - 1 from jsonb_array_elements_text(p->'colours') with ordinality as c(value, ordinality);

  delete from product_sizes where product_id = p->>'id';
  insert into product_sizes (product_id, size)
    select p->>'id', s::int from jsonb_array_elements_text(p->'sizes') as s;
end $$;

-- Creates an order and its items in one transaction. Prices are worked out by the server before this is called.
create or replace function create_order(o jsonb) returns orders
language plpgsql security invoker set search_path = public as $$
declare
  saved orders;
begin
  insert into orders (customer_name, phone, fulfilment, address, payment_method, total)
  values (o->>'customerName', o->>'phone', o->>'fulfilment', coalesce(o->>'address', ''), o->>'paymentMethod', (o->>'total')::int)
  returning * into saved;

  insert into order_items (order_id, product_id, product_name, colour, size, quantity, unit_price)
    select saved.id, i->>'productId', i->>'productName', i->>'colour', (i->>'size')::int, (i->>'quantity')::int, (i->>'unitPrice')::int
    from jsonb_array_elements(o->'items') as i;

  return saved;
end $$;

revoke all on function save_product(jsonb) from public, anon, authenticated;
revoke all on function create_order(jsonb) from public, anon, authenticated;

-- Public bucket for product and site photos (read by anyone, written only by the server)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
