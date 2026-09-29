-- NXT — Le stock ne baisse plus à la création de la commande (statut "pending"),
-- seulement une fois le paiement confirmé. Avant ce changement,
-- `reserve_variant_stock` décrémentait `available_stock` dès le checkout pour
-- empêcher la survente pendant que le client payait ; le magasin préfère
-- désormais un stock affiché toujours exact (jamais réduit par une commande
-- non payée), au prix d'un risque de survente si deux clients paient au même
-- instant pour la dernière unité — acceptable vu le volume de la boutique.
--
-- `reserve_variant_stock` / `release_variant_stock` ne sont plus appelées par
-- l'application (cf. src/modules/checkout/actions.ts) ; on les laisse en
-- place, inertes, plutôt que de les supprimer, au cas où une commande encore
-- "pending" créée avant ce déploiement aurait déjà réservé du stock à
-- libérer manuellement (voir commentaire de release_variant_stock ci-dessous).

-- Renvoie `false` quand le stock était déjà insuffisant au moment du paiement
-- (survente) : le stock est tout de même décrémenté (plancher à zéro, jamais
-- négatif), l'appelant se contente de signaler la commande pour vérification
-- manuelle plutôt que de refuser un paiement déjà encaissé.
create or replace function commit_variant_stock(p_variant_id uuid, p_qty integer, p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_before integer;
  v_resulting integer;
begin
  select available_stock into v_before from product_variants where id = p_variant_id for update;

  if not found then
    return false;
  end if;

  update product_variants
  set available_stock = greatest(available_stock - p_qty, 0),
      reserved_stock = greatest(reserved_stock - p_qty, 0)
  where id = p_variant_id
  returning available_stock into v_resulting;

  insert into inventory_movements (variant_id, delta, reason, reference_type, reference_id, resulting_available, note)
  values (p_variant_id, -p_qty, 'order', 'order', p_order_id, v_resulting, 'Commande confirmée (paiement reçu)');

  return v_before >= p_qty;
end;
$$;
