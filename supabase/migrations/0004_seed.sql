-- NXT — Données de démonstration (dev/staging uniquement).
-- Ne pas exécuter sur un environnement de production déjà peuplé.

insert into settings (key, value) values
  ('store', jsonb_build_object(
    'name', 'NXT',
    'tagline', 'More than clothes.',
    'support_email', 'support@nxt.example',
    'default_currency', 'EUR',
    'free_shipping_threshold_cents', 7000,
    'standard_shipping_cents', 490,
    'express_shipping_cents', 990,
    'social', jsonb_build_object('instagram', 'https://instagram.com/nxt', 'tiktok', 'https://tiktok.com/@nxt')
  ))
on conflict (key) do nothing;

-- ---------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------

insert into categories (name, slug, kind, position) values
  ('Clothing', 'clothing', 'clothing', 0),
  ('Nutrition', 'nutrition', 'nutrition', 1)
on conflict (slug) do nothing;

do $$
declare
  v_clothing_id uuid;
  v_nutrition_id uuid;
begin
  select id into v_clothing_id from categories where slug = 'clothing';
  select id into v_nutrition_id from categories where slug = 'nutrition';

  insert into categories (parent_id, name, slug, kind, position) values
    (v_clothing_id, 'T-Shirts', 't-shirts', 'clothing', 0),
    (v_clothing_id, 'Oversized', 'oversized', 'clothing', 1),
    (v_clothing_id, 'Activewear', 'activewear', 'clothing', 2),
    (v_clothing_id, 'Seamless', 'seamless', 'clothing', 3),
    (v_clothing_id, 'Bottoms', 'bottoms', 'clothing', 4),
    (v_nutrition_id, 'Protein', 'protein', 'nutrition', 0),
    (v_nutrition_id, 'Creatine', 'creatine', 'nutrition', 1),
    (v_nutrition_id, 'Pre-Workout', 'pre-workout', 'nutrition', 2),
    (v_nutrition_id, 'Vitamins', 'vitamins', 'nutrition', 3),
    (v_nutrition_id, 'Supplements', 'supplements', 'nutrition', 4)
  on conflict (slug) do nothing;
end $$;

-- ---------------------------------------------------------------------
-- Collections
-- ---------------------------------------------------------------------

insert into collections (name, slug, description, position) values
  ('Archive 001', 'archive-001', 'Le premier drop NXT.', 0),
  ('Training', 'training', 'Conçu pour la performance.', 1),
  ('New Drop', 'new-drop', 'Les dernières nouveautés.', 2),
  ('Performance', 'performance', 'Nutrition et activewear pour progresser.', 3),
  ('Best Sellers', 'best-sellers', 'Les indispensables NXT.', 4)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------
-- Demo product: NXT Oversized Tee (Clothing) — size x color variants
-- ---------------------------------------------------------------------

do $$
declare
  v_category_id uuid;
  v_product_id uuid;
  v_opt_size uuid;
  v_opt_color uuid;
  v_size_s uuid; v_size_m uuid; v_size_l uuid; v_size_xl uuid;
  v_color_black uuid; v_color_white uuid;
  v_variant_id uuid;
  v_collection_id uuid;
begin
  select id into v_category_id from categories where slug = 'oversized';

  insert into products (name, slug, description, status, kind, category_id, is_featured, published_at)
  values (
    'NXT Oversized Tee',
    'nxt-oversized-tee',
    'Le t-shirt oversized signature NXT. Coupe ample, coton épais 240gsm, col renforcé. Pensé pour la salle comme pour la rue.',
    'active', 'clothing', v_category_id, true, now()
  )
  returning id into v_product_id;

  insert into product_options (product_id, name, position) values (v_product_id, 'Taille', 0) returning id into v_opt_size;
  insert into product_options (product_id, name, position) values (v_product_id, 'Couleur', 1) returning id into v_opt_color;

  insert into product_option_values (option_id, value, position) values (v_opt_size, 'S', 0) returning id into v_size_s;
  insert into product_option_values (option_id, value, position) values (v_opt_size, 'M', 1) returning id into v_size_m;
  insert into product_option_values (option_id, value, position) values (v_opt_size, 'L', 2) returning id into v_size_l;
  insert into product_option_values (option_id, value, position) values (v_opt_size, 'XL', 3) returning id into v_size_xl;

  insert into product_option_values (option_id, value, position) values (v_opt_color, 'Noir', 0) returning id into v_color_black;
  insert into product_option_values (option_id, value, position) values (v_opt_color, 'Blanc', 1) returning id into v_color_white;

  -- Black variants
  insert into product_variants (product_id, sku, title, price_cents, compare_at_price_cents, available_stock, position)
  values (v_product_id, 'NXT-OTEE-S-BLK', 'S / Noir', 4900, 5900, 25, 0) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_size_s), (v_variant_id, v_color_black);

  insert into product_variants (product_id, sku, title, price_cents, compare_at_price_cents, available_stock, position)
  values (v_product_id, 'NXT-OTEE-M-BLK', 'M / Noir', 4900, 5900, 40, 1) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_size_m), (v_variant_id, v_color_black);

  insert into product_variants (product_id, sku, title, price_cents, compare_at_price_cents, available_stock, position)
  values (v_product_id, 'NXT-OTEE-L-BLK', 'L / Noir', 4900, 5900, 35, 2) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_size_l), (v_variant_id, v_color_black);

  insert into product_variants (product_id, sku, title, price_cents, compare_at_price_cents, available_stock, position)
  values (v_product_id, 'NXT-OTEE-XL-BLK', 'XL / Noir', 4900, 5900, 15, 3) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_size_xl), (v_variant_id, v_color_black);

  -- White variants
  insert into product_variants (product_id, sku, title, price_cents, available_stock, position)
  values (v_product_id, 'NXT-OTEE-S-WHT', 'S / Blanc', 4900, 20, 4) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_size_s), (v_variant_id, v_color_white);

  insert into product_variants (product_id, sku, title, price_cents, available_stock, position)
  values (v_product_id, 'NXT-OTEE-M-WHT', 'M / Blanc', 4900, 30, 5) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_size_m), (v_variant_id, v_color_white);

  insert into product_variants (product_id, sku, title, price_cents, available_stock, position)
  values (v_product_id, 'NXT-OTEE-L-WHT', 'L / Blanc', 4900, 0, 6) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_size_l), (v_variant_id, v_color_white);

  insert into product_images (product_id, url, alt, position) values
    (v_product_id, 'https://picsum.photos/seed/nxt-otee-black-1/1200/1500', 'NXT Oversized Tee noir, vue de face', 0),
    (v_product_id, 'https://picsum.photos/seed/nxt-otee-black-2/1200/1500', 'NXT Oversized Tee noir, vue de dos', 1),
    (v_product_id, 'https://picsum.photos/seed/nxt-otee-white-1/1200/1500', 'NXT Oversized Tee blanc, vue de face', 2);

  select id into v_collection_id from collections where slug = 'archive-001';
  insert into collection_products (collection_id, product_id, position) values (v_collection_id, v_product_id, 0);
  select id into v_collection_id from collections where slug = 'best-sellers';
  insert into collection_products (collection_id, product_id, position) values (v_collection_id, v_product_id, 0);

  insert into seo_meta (entity_type, entity_id, title, description)
  values ('product', v_product_id, 'NXT Oversized Tee — Coupe ample premium | NXT',
          'Le t-shirt oversized signature NXT en coton épais 240gsm. Disponible en noir et blanc, du S au XL.');
end $$;

-- ---------------------------------------------------------------------
-- Demo product: NXT Whey (Nutrition) — flavor x weight variants
-- ---------------------------------------------------------------------

do $$
declare
  v_category_id uuid;
  v_product_id uuid;
  v_opt_flavor uuid;
  v_opt_weight uuid;
  v_flavor_choc uuid; v_flavor_vanilla uuid; v_flavor_straw uuid;
  v_weight_1kg uuid; v_weight_2kg uuid;
  v_variant_id uuid;
  v_collection_id uuid;
begin
  select id into v_category_id from categories where slug = 'protein';

  insert into products (name, slug, description, status, kind, category_id, is_featured, published_at)
  values (
    'NXT Whey',
    'nxt-whey',
    'Whey protein isolate 24g de protéines par dose, faible en sucre. Formulée pour la récupération et la prise de muscle sec.',
    'active', 'nutrition', v_category_id, true, now()
  )
  returning id into v_product_id;

  insert into product_options (product_id, name, position) values (v_product_id, 'Goût', 0) returning id into v_opt_flavor;
  insert into product_options (product_id, name, position) values (v_product_id, 'Poids', 1) returning id into v_opt_weight;

  insert into product_option_values (option_id, value, position) values (v_opt_flavor, 'Chocolate', 0) returning id into v_flavor_choc;
  insert into product_option_values (option_id, value, position) values (v_opt_flavor, 'Vanilla', 1) returning id into v_flavor_vanilla;
  insert into product_option_values (option_id, value, position) values (v_opt_flavor, 'Strawberry', 2) returning id into v_flavor_straw;

  insert into product_option_values (option_id, value, position) values (v_opt_weight, '1kg', 0) returning id into v_weight_1kg;
  insert into product_option_values (option_id, value, position) values (v_opt_weight, '2kg', 1) returning id into v_weight_2kg;

  insert into product_variants (product_id, sku, title, price_cents, weight_grams, available_stock, position)
  values (v_product_id, 'NXT-WHEY-CHOC-1KG', 'Chocolate / 1kg', 3900, 1000, 60, 0) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_flavor_choc), (v_variant_id, v_weight_1kg);

  insert into product_variants (product_id, sku, title, price_cents, weight_grams, available_stock, position)
  values (v_product_id, 'NXT-WHEY-VAN-1KG', 'Vanilla / 1kg', 3900, 1000, 45, 1) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_flavor_vanilla), (v_variant_id, v_weight_1kg);

  insert into product_variants (product_id, sku, title, price_cents, weight_grams, available_stock, position)
  values (v_product_id, 'NXT-WHEY-STRAW-1KG', 'Strawberry / 1kg', 3900, 1000, 10, 2) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_flavor_straw), (v_variant_id, v_weight_1kg);

  insert into product_variants (product_id, sku, title, price_cents, compare_at_price_cents, weight_grams, available_stock, position)
  values (v_product_id, 'NXT-WHEY-CHOC-2KG', 'Chocolate / 2kg', 6900, 7900, 2000, 30, 3) returning id into v_variant_id;
  insert into product_variant_options (variant_id, option_value_id) values (v_variant_id, v_flavor_choc), (v_variant_id, v_weight_2kg);

  insert into product_images (product_id, url, alt, position) values
    (v_product_id, 'https://picsum.photos/seed/nxt-whey-choc-1/1200/1500', 'NXT Whey Chocolate', 0),
    (v_product_id, 'https://picsum.photos/seed/nxt-whey-van-1/1200/1500', 'NXT Whey Vanilla', 1);

  select id into v_collection_id from collections where slug = 'performance';
  insert into collection_products (collection_id, product_id, position) values (v_collection_id, v_product_id, 0);

  insert into seo_meta (entity_type, entity_id, title, description)
  values ('product', v_product_id, 'NXT Whey — Whey Isolate 24g de protéines | NXT',
          'La whey isolate NXT : 24g de protéines par dose, faible en sucre. Chocolate, Vanilla, Strawberry.');
end $$;

-- ---------------------------------------------------------------------
-- Demo preorder: Archive 001 relaunch
-- ---------------------------------------------------------------------

do $$
declare
  v_product_id uuid;
begin
  select id into v_product_id from products where slug = 'nxt-oversized-tee';
  insert into preorders (product_id, name, goal_units, max_units, reserved_units, status, starts_at, ends_at)
  values (v_product_id, 'Archive 001 — Restock', 20, 40, 12, 'active', now() - interval '3 days', now() + interval '11 days');
end $$;

-- ---------------------------------------------------------------------
-- Demo discount code
-- ---------------------------------------------------------------------

insert into discounts (code, type, percentage, min_subtotal_cents, applies_to, usage_limit, is_active)
values ('NXT10', 'percentage', 10.00, 5000, 'all', 100, true)
on conflict (code) do nothing;
