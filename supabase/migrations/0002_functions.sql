-- NXT — Fonctions métier critiques (concurrence stock, RBAC)
-- Toutes les fonctions d'écriture sensibles sont SECURITY DEFINER et réservées au service_role.

-- ---------------------------------------------------------------------
-- Stock: réservation atomique (panier -> checkout). Empêche la survente.
-- Une seule instruction UPDATE ... WHERE available_stock >= qty est atomique
-- sous Postgres (verrou de ligne pendant l'UPDATE) : deux requêtes concurrentes
-- ne peuvent pas décrémenter en dessous de zéro.
-- ---------------------------------------------------------------------

create or replace function reserve_variant_stock(p_variant_id uuid, p_qty integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resulting integer;
begin
  update product_variants
  set available_stock = available_stock - p_qty,
      reserved_stock = reserved_stock + p_qty
  where id = p_variant_id
    and available_stock >= p_qty
  returning available_stock into v_resulting;

  if not found then
    return false;
  end if;

  insert into inventory_movements (variant_id, delta, reason, reference_type, resulting_available, note)
  values (p_variant_id, -p_qty, 'order', 'checkout_reservation', v_resulting, 'Réservation panier/checkout');

  return true;
end;
$$;

-- Libère une réservation (checkout annulé / expiré / échec paiement)
create or replace function release_variant_stock(p_variant_id uuid, p_qty integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resulting integer;
begin
  update product_variants
  set available_stock = available_stock + p_qty,
      reserved_stock = greatest(reserved_stock - p_qty, 0)
  where id = p_variant_id
  returning available_stock into v_resulting;

  insert into inventory_movements (variant_id, delta, reason, reference_type, resulting_available, note)
  values (p_variant_id, p_qty, 'release', 'checkout_release', v_resulting, 'Libération réservation (annulation/expiration)');
end;
$$;

-- Confirme une réservation en vente définitive (paiement confirmé) :
-- available_stock a déjà été décrémenté à la réservation, on ne touche que reserved_stock.
create or replace function commit_variant_stock(p_variant_id uuid, p_qty integer, p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resulting integer;
begin
  update product_variants
  set reserved_stock = greatest(reserved_stock - p_qty, 0)
  where id = p_variant_id
  returning available_stock into v_resulting;

  insert into inventory_movements (variant_id, delta, reason, reference_type, reference_id, resulting_available, note)
  values (p_variant_id, 0, 'order', 'order', p_order_id, v_resulting, 'Commande confirmée (paiement reçu)');
end;
$$;

-- Ajustement manuel (admin) : restock, correction d'inventaire, etc.
-- p_delta peut être positif (réappro) ou négatif (casse, perte).
create or replace function adjust_variant_stock(
  p_variant_id uuid,
  p_delta integer,
  p_reason inventory_reason,
  p_note text,
  p_created_by uuid
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resulting integer;
begin
  update product_variants
  set available_stock = greatest(available_stock + p_delta, 0)
  where id = p_variant_id
  returning available_stock into v_resulting;

  if not found then
    raise exception 'Variant % not found', p_variant_id;
  end if;

  insert into inventory_movements (variant_id, delta, reason, reference_type, resulting_available, note, created_by)
  values (p_variant_id, p_delta, p_reason, 'manual', v_resulting, p_note, p_created_by);

  return v_resulting;
end;
$$;

-- Restreindre l'exécution : seul service_role peut appeler ces fonctions
-- (elles ne doivent jamais être invocables directement par un client anon/authenticated).
revoke execute on function reserve_variant_stock(uuid, integer) from public, anon, authenticated;
revoke execute on function release_variant_stock(uuid, integer) from public, anon, authenticated;
revoke execute on function commit_variant_stock(uuid, integer, uuid) from public, anon, authenticated;
revoke execute on function adjust_variant_stock(uuid, integer, inventory_reason, text, uuid) from public, anon, authenticated;

-- Incrémente le compteur d'utilisation d'un code promo (appelé au paiement confirmé).
create or replace function increment_discount_usage(p_discount_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update discounts set times_used = times_used + 1 where id = p_discount_id;
$$;

revoke execute on function increment_discount_usage(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- RBAC helper : est-ce que l'utilisateur courant est un admin actif,
-- et avec quel rôle ? Utilisé dans les policies RLS ci-dessous.
-- ---------------------------------------------------------------------

create or replace function current_admin_role()
returns admin_role
language sql
security definer
stable
set search_path = public
as $$
  select role from admin_users where id = auth.uid() and is_active = true limit 1;
$$;

create or replace function is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from admin_users where id = auth.uid() and is_active = true);
$$;
