-- NXT — Row Level Security
--
-- Principe : la quasi-totalité des accès aux données passe par le serveur Next.js
-- (Server Components / Server Actions) qui utilise soit la clé anon (lecture publique
-- du catalogue) soit la clé service_role (tout le reste : panier, commandes, admin).
-- La clé service_role contourne RLS par nature (rôle Postgres bypassrls) : ces policies
-- ne couvrent donc que ce qui est légitimement lisible avec la clé anon/authenticated,
-- et bloquent tout le reste par défaut (RLS activé + aucune policy = deny all).

-- ---------------------------------------------------------------------
-- CATALOGUE PUBLIC — lecture seule pour anon/authenticated
-- ---------------------------------------------------------------------

alter table products enable row level security;
create policy "public read active products" on products
  for select to anon, authenticated
  using (status = 'active');

alter table product_variants enable row level security;
create policy "public read active variants" on product_variants
  for select to anon, authenticated
  using (
    is_active = true
    and exists (select 1 from products p where p.id = product_variants.product_id and p.status = 'active')
  );

alter table product_options enable row level security;
create policy "public read options" on product_options
  for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_options.product_id and p.status = 'active'));

alter table product_option_values enable row level security;
create policy "public read option values" on product_option_values
  for select to anon, authenticated
  using (
    exists (
      select 1 from product_options po
      join products p on p.id = po.product_id
      where po.id = product_option_values.option_id and p.status = 'active'
    )
  );

alter table product_variant_options enable row level security;
create policy "public read variant options" on product_variant_options
  for select to anon, authenticated
  using (
    exists (
      select 1 from product_variants v
      join products p on p.id = v.product_id
      where v.id = product_variant_options.variant_id and p.status = 'active'
    )
  );

alter table product_images enable row level security;
create policy "public read images" on product_images
  for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_images.product_id and p.status = 'active'));

alter table product_relations enable row level security;
create policy "public read relations" on product_relations
  for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_relations.product_id and p.status = 'active'));

alter table categories enable row level security;
create policy "public read visible categories" on categories
  for select to anon, authenticated
  using (is_visible = true);

alter table collections enable row level security;
create policy "public read visible collections" on collections
  for select to anon, authenticated
  using (is_visible = true);

alter table collection_products enable row level security;
create policy "public read collection products" on collection_products
  for select to anon, authenticated
  using (
    exists (select 1 from collections c where c.id = collection_products.collection_id and c.is_visible = true)
    and exists (select 1 from products p where p.id = collection_products.product_id and p.status = 'active')
  );

alter table preorders enable row level security;
create policy "public read active preorders" on preorders
  for select to anon, authenticated
  using (status in ('scheduled', 'active', 'goal_reached', 'production'));

alter table seo_meta enable row level security;
create policy "public read seo meta" on seo_meta
  for select to anon, authenticated
  using (true);

alter table redirects enable row level security;
create policy "public read redirects" on redirects
  for select to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------
-- TOUT LE RESTE — deny all pour anon/authenticated, service_role uniquement.
-- (RLS activé, aucune policy = aucun accès via anon/authenticated key)
-- ---------------------------------------------------------------------

alter table admin_users enable row level security;
alter table customers enable row level security;
alter table addresses enable row level security;
alter table carts enable row level security;
alter table cart_items enable row level security;
alter table discounts enable row level security;
alter table discount_products enable row level security;
alter table discount_collections enable row level security;
alter table discount_redemptions enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_status_history enable row level security;
alter table refunds enable row level security;
alter table returns enable row level security;
alter table return_items enable row level security;
alter table inventory_movements enable row level security;
alter table stripe_events enable row level security;
alter table settings enable row level security;
