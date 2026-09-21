-- NXT — Bucket de stockage pour les médias produits.
-- Lecture publique (images catalogue), écriture réservée au service_role (admin).

insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing;

create policy "public read product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'products');
