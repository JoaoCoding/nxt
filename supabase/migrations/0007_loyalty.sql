-- NXT — Programme de fidélité à paliers : de l'XP gagnée à chaque achat payé,
-- cumulée à vie ; les avantages dépendent du palier atteint (cf. src/modules/loyalty).
--
-- L'XP n'est jamais stockée : c'est la somme du journal `loyalty_transactions`
-- (points signés). Toutes les écritures passent par les fonctions ci-dessous,
-- appelées côté serveur avec la clé service_role uniquement.

create type loyalty_transaction_type as enum ('earn', 'reverse', 'adjust');

create table loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  order_id uuid references orders(id) on delete set null,
  type loyalty_transaction_type not null,
  points integer not null check (points <> 0),
  note text,
  created_at timestamptz not null default now()
);
create index idx_loyalty_customer on loyalty_transactions(customer_id, created_at desc);
-- Une commande ne rapporte des points qu'une seule fois (le webhook Stripe peut rejouer).
create unique index uq_loyalty_earn_per_order on loyalty_transactions(order_id) where type = 'earn';

alter table loyalty_transactions enable row level security;
create policy "customers read own loyalty" on loyalty_transactions
  for select to authenticated
  using (customer_id = auth.uid());

-- Crédite les points d'une commande payée. Idempotent. Renvoie les points crédités (0 si déjà fait).
create or replace function award_loyalty_points(p_order_id uuid, p_customer_id uuid, p_points integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inserted integer;
begin
  if p_points <= 0 then
    return 0;
  end if;
  insert into loyalty_transactions (customer_id, order_id, type, points, note)
  values (p_customer_id, p_order_id, 'earn', p_points, 'Achat')
  on conflict (order_id) where type = 'earn' do nothing;
  get diagnostics v_inserted = row_count;
  return case when v_inserted > 0 then p_points else 0 end;
end;
$$;

-- Retire les points d'une commande remboursée, au prorata du remboursement
-- cumulé (appelée à chaque `charge.refunded`, donc sûre à rejouer).
create or replace function reverse_loyalty_points(p_order_id uuid, p_refunded_cents integer, p_charge_cents integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer uuid;
  v_earned integer;
  v_reversed integer;
  v_target integer;
  v_delta integer;
begin
  select customer_id, points into v_customer, v_earned
  from loyalty_transactions where order_id = p_order_id and type = 'earn';
  if not found or p_charge_cents <= 0 then
    return 0;
  end if;

  select coalesce(-sum(points), 0) into v_reversed
  from loyalty_transactions where order_id = p_order_id and type = 'reverse';

  v_target := floor(v_earned::numeric * least(p_refunded_cents, p_charge_cents) / p_charge_cents);
  v_delta := v_target - v_reversed;
  if v_delta <= 0 then
    return 0;
  end if;

  insert into loyalty_transactions (customer_id, order_id, type, points, note)
  values (v_customer, p_order_id, 'reverse', -v_delta, 'Commande remboursée');
  return v_delta;
end;
$$;

revoke execute on function award_loyalty_points(uuid, uuid, integer) from public, anon, authenticated;
revoke execute on function reverse_loyalty_points(uuid, integer, integer) from public, anon, authenticated;
