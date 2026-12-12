-- NXT — Cartes cadeaux de fidélité : une récompense par palier et par client,
-- générée une seule fois à l'atteinte du palier (cf. src/modules/loyalty).
-- L'unicité (client, palier) rend l'attribution sûre à rejouer.

create table loyalty_rewards (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  tier_id text not null,
  discount_id uuid references discounts(id) on delete set null,
  amount_cents integer not null,
  created_at timestamptz not null default now(),
  unique (customer_id, tier_id)
);

alter table loyalty_rewards enable row level security;
create policy "customers read own rewards" on loyalty_rewards
  for select to authenticated
  using (customer_id = auth.uid());
