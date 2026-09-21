-- NXT — Schéma initial (Phase 1-2)
-- Convention: tous les montants sont en centimes (integer) pour éviter les erreurs d'arrondi flottant.

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- =========================================================================
-- ENUMS
-- =========================================================================

create type admin_role as enum ('owner', 'admin', 'manager', 'support', 'editor');
create type product_status as enum ('draft', 'active', 'archived');
create type category_kind as enum ('clothing', 'nutrition', 'other');
create type cart_status as enum ('active', 'merged', 'converted', 'abandoned');
create type order_status as enum ('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded', 'partially_refunded');
create type payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'partially_refunded');
create type fulfillment_status as enum ('unfulfilled', 'partial', 'fulfilled');
create type discount_type as enum ('percentage', 'fixed', 'free_shipping');
create type discount_target as enum ('all', 'products', 'collections');
create type preorder_status as enum ('scheduled', 'active', 'goal_reached', 'production', 'fulfilled', 'cancelled');
create type return_status as enum ('requested', 'approved', 'rejected', 'received', 'refunded');
create type inventory_reason as enum ('initial', 'order', 'restock', 'adjustment', 'return', 'release');
create type seo_entity_type as enum ('product', 'category', 'collection', 'page');
create type address_type as enum ('shipping', 'billing');

-- =========================================================================
-- HELPERS
-- =========================================================================

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =========================================================================
-- ADMIN / RBAC
-- =========================================================================

create table admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  role admin_role not null default 'editor',
  full_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_admin_users_updated_at before update on admin_users
  for each row execute function set_updated_at();

-- =========================================================================
-- CUSTOMERS
-- =========================================================================

create table customers (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  first_name text,
  last_name text,
  phone text,
  accepts_marketing boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_customers_updated_at before update on customers
  for each row execute function set_updated_at();

create table addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete cascade,
  type address_type not null default 'shipping',
  full_name text not null,
  company text,
  line1 text not null,
  line2 text,
  city text not null,
  postal_code text not null,
  country_code text not null default 'FR',
  phone text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_addresses_customer on addresses(customer_id);

-- =========================================================================
-- CATALOG: categories, collections
-- =========================================================================

create table categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  kind category_kind not null default 'other',
  description text,
  image_url text,
  position integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_categories_updated_at before update on categories
  for each row execute function set_updated_at();
create index idx_categories_slug on categories using btree (slug);
create index idx_categories_parent on categories(parent_id);

create table collections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_visible boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_collections_updated_at before update on collections
  for each row execute function set_updated_at();
create index idx_collections_slug on collections(slug);

-- =========================================================================
-- PRODUCTS
-- =========================================================================

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  status product_status not null default 'draft',
  kind category_kind not null default 'other',
  category_id uuid references categories(id) on delete set null,
  brand text not null default 'NXT',
  is_featured boolean not null default false,
  requires_shipping boolean not null default true,
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create trigger trg_products_updated_at before update on products
  for each row execute function set_updated_at();

create or replace function products_search_vector_update()
returns trigger language plpgsql as $$
begin
  new.search_vector :=
    setweight(to_tsvector('french', coalesce(new.name, '')), 'A') ||
    setweight(to_tsvector('french', coalesce(new.description, '')), 'B');
  return new;
end;
$$;
create trigger trg_products_search_vector before insert or update of name, description
  on products for each row execute function products_search_vector_update();

create index idx_products_slug on products(slug);
create index idx_products_status on products(status);
create index idx_products_category on products(category_id);
create index idx_products_search on products using gin(search_vector);
create index idx_products_name_trgm on products using gin (name gin_trgm_ops);

create table collection_products (
  collection_id uuid not null references collections(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  position integer not null default 0,
  primary key (collection_id, product_id)
);
create index idx_collection_products_product on collection_products(product_id);

-- Options (e.g. "Taille", "Couleur", "Goût", "Format") — scoped per product
create table product_options (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  name text not null,
  position integer not null default 0
);
create index idx_product_options_product on product_options(product_id);

create table product_option_values (
  id uuid primary key default gen_random_uuid(),
  option_id uuid not null references product_options(id) on delete cascade,
  value text not null,
  position integer not null default 0
);
create index idx_option_values_option on product_option_values(option_id);

-- Variants: the sellable unit. price/stock live here, never on the product itself.
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text not null unique,
  barcode text,
  title text, -- generated display title e.g. "M / Noir"
  price_cents integer not null check (price_cents >= 0),
  compare_at_price_cents integer check (compare_at_price_cents is null or compare_at_price_cents >= price_cents),
  currency text not null default 'EUR',
  weight_grams integer,
  available_stock integer not null default 0 check (available_stock >= 0),
  reserved_stock integer not null default 0 check (reserved_stock >= 0),
  incoming_stock integer not null default 0,
  allow_preorder boolean not null default false,
  is_active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_variants_updated_at before update on product_variants
  for each row execute function set_updated_at();
create index idx_variants_product on product_variants(product_id);
create index idx_variants_sku on product_variants(sku);

create table product_variant_options (
  variant_id uuid not null references product_variants(id) on delete cascade,
  option_value_id uuid not null references product_option_values(id) on delete cascade,
  primary key (variant_id, option_value_id)
);

create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete cascade,
  url text not null,
  alt text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index idx_product_images_product on product_images(product_id);
create index idx_product_images_variant on product_images(variant_id);

-- Related products (cross-sell / upsell)
create type product_relation_kind as enum ('cross_sell', 'upsell', 'related');
create table product_relations (
  product_id uuid not null references products(id) on delete cascade,
  related_product_id uuid not null references products(id) on delete cascade,
  kind product_relation_kind not null default 'related',
  position integer not null default 0,
  primary key (product_id, related_product_id, kind),
  check (product_id <> related_product_id)
);

-- =========================================================================
-- INVENTORY MOVEMENTS (audit trail)
-- =========================================================================

create table inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references product_variants(id) on delete cascade,
  delta integer not null,
  reason inventory_reason not null,
  reference_type text,
  reference_id uuid,
  resulting_available integer not null,
  note text,
  created_by uuid references admin_users(id),
  created_at timestamptz not null default now()
);
create index idx_inventory_movements_variant on inventory_movements(variant_id, created_at desc);

-- =========================================================================
-- PREORDERS
-- =========================================================================

create table preorders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete cascade,
  name text not null,
  goal_units integer not null check (goal_units > 0),
  max_units integer,
  reserved_units integer not null default 0,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  status preorder_status not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_preorders_updated_at before update on preorders
  for each row execute function set_updated_at();
create index idx_preorders_product on preorders(product_id);

-- =========================================================================
-- CART
-- =========================================================================

create table carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete set null,
  session_token text unique,
  currency text not null default 'EUR',
  status cart_status not null default 'active',
  discount_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_carts_updated_at before update on carts
  for each row execute function set_updated_at();
create index idx_carts_customer on carts(customer_id);
create index idx_carts_session_token on carts(session_token);

create table cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id) on delete cascade,
  variant_id uuid not null references product_variants(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  price_at_add_cents integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);
create trigger trg_cart_items_updated_at before update on cart_items
  for each row execute function set_updated_at();
create index idx_cart_items_cart on cart_items(cart_id);

-- =========================================================================
-- DISCOUNTS
-- =========================================================================

create table discounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type discount_type not null,
  percentage numeric(5,2),
  amount_cents integer,
  min_subtotal_cents integer not null default 0,
  applies_to discount_target not null default 'all',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  usage_limit integer,
  usage_limit_per_customer integer,
  times_used integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_discounts_updated_at before update on discounts
  for each row execute function set_updated_at();
create index idx_discounts_code on discounts(lower(code));

create table discount_products (
  discount_id uuid not null references discounts(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  primary key (discount_id, product_id)
);

create table discount_collections (
  discount_id uuid not null references discounts(id) on delete cascade,
  collection_id uuid not null references collections(id) on delete cascade,
  primary key (discount_id, collection_id)
);

create table discount_redemptions (
  id uuid primary key default gen_random_uuid(),
  discount_id uuid not null references discounts(id) on delete cascade,
  order_id uuid,
  customer_id uuid references customers(id) on delete set null,
  amount_cents integer not null,
  created_at timestamptz not null default now()
);
create index idx_discount_redemptions_discount on discount_redemptions(discount_id);

-- =========================================================================
-- ORDERS
-- =========================================================================

create sequence order_number_seq start 1001;

create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references customers(id) on delete set null,
  email text not null,
  status order_status not null default 'pending',
  payment_status payment_status not null default 'pending',
  fulfillment_status fulfillment_status not null default 'unfulfilled',
  currency text not null default 'EUR',
  subtotal_cents integer not null default 0,
  discount_cents integer not null default 0,
  shipping_cents integer not null default 0,
  tax_cents integer not null default 0,
  total_cents integer not null default 0,
  discount_id uuid references discounts(id) on delete set null,
  discount_code text,
  shipping_address jsonb,
  billing_address jsonb,
  shipping_method text,
  carrier text,
  tracking_number text,
  tracking_url text,
  customer_note text,
  internal_note text,
  stripe_customer_id text,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  cart_id uuid references carts(id) on delete set null,
  shipped_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_orders_updated_at before update on orders
  for each row execute function set_updated_at();
create index idx_orders_customer on orders(customer_id);
create index idx_orders_status on orders(status);
create index idx_orders_email on orders(email);
create index idx_orders_created_at on orders(created_at desc);

create or replace function set_order_number()
returns trigger language plpgsql as $$
begin
  if new.order_number is null then
    new.order_number := 'NXT-' || nextval('order_number_seq')::text;
  end if;
  return new;
end;
$$;
create trigger trg_orders_set_number before insert on orders
  for each row execute function set_order_number();

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null,
  variant_title text,
  sku text,
  image_url text,
  unit_price_cents integer not null,
  quantity integer not null check (quantity > 0),
  total_cents integer not null,
  is_preorder boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_order_items_order on order_items(order_id);

create table order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status text not null,
  note text,
  created_by uuid references admin_users(id),
  created_at timestamptz not null default now()
);
create index idx_order_status_history_order on order_status_history(order_id);

-- =========================================================================
-- REFUNDS / RETURNS
-- =========================================================================

create table refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  stripe_refund_id text unique,
  amount_cents integer not null,
  reason text,
  status text not null default 'pending',
  created_by uuid references admin_users(id),
  created_at timestamptz not null default now()
);
create index idx_refunds_order on refunds(order_id);

create table returns (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status return_status not null default 'requested',
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_returns_updated_at before update on returns
  for each row execute function set_updated_at();

create table return_items (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references returns(id) on delete cascade,
  order_item_id uuid not null references order_items(id) on delete cascade,
  quantity integer not null check (quantity > 0)
);

-- =========================================================================
-- SEO + REDIRECTS
-- =========================================================================

create table seo_meta (
  id uuid primary key default gen_random_uuid(),
  entity_type seo_entity_type not null,
  entity_id uuid,
  path text,
  title text,
  description text,
  og_image_url text,
  canonical_path text,
  no_index boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (entity_type, entity_id)
);
create trigger trg_seo_meta_updated_at before update on seo_meta
  for each row execute function set_updated_at();
create unique index idx_seo_meta_path on seo_meta(path) where path is not null;

create table redirects (
  id uuid primary key default gen_random_uuid(),
  from_path text not null unique,
  to_path text not null,
  status_code integer not null default 301,
  created_at timestamptz not null default now()
);

-- =========================================================================
-- STRIPE EVENTS (webhook idempotency)
-- =========================================================================

create table stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz not null default now()
);

-- =========================================================================
-- SETTINGS (key/value, flexible without schema churn)
-- =========================================================================

create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create trigger trg_settings_updated_at before update on settings
  for each row execute function set_updated_at();
