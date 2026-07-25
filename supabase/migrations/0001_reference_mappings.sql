create table if not exists reference_mappings (
  id uuid primary key default gen_random_uuid(),
  internal_reference text not null,
  supplier_name text not null,
  supplier_reference text not null,
  product_name text,
  created_at timestamptz not null default now(),
  unique (supplier_name, supplier_reference)
);

-- v1 has no accounts/auth (single-store, client-side app) — RLS is enabled
-- but left open to the anon key. Revisit if multi-tenant access is ever needed.
alter table reference_mappings enable row level security;

create policy "anon can read reference_mappings"
  on reference_mappings for select
  to anon
  using (true);

create policy "anon can insert reference_mappings"
  on reference_mappings for insert
  to anon
  with check (true);

create policy "anon can update reference_mappings"
  on reference_mappings for update
  to anon
  using (true);
