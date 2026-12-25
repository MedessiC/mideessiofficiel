-- Migration: Dossiers contractuels MIDEESSI ACCÈS + Bucket KYC privé conforme APDP (Loi n° 2017-20)
-- Stocke les acceptations horodatées (empreinte SHA-256, IP, signature), les dossiers clients
-- et isole strictement les copies de pièces d'identité dans un bucket Supabase Storage PRIVÉ.

create table if not exists public.acces_dossiers (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  pack_slug text not null check (pack_slug in ('vitrine', 'portfolio', 'e-commerce', 'application-web')),
  pack_name text not null,
  payment_mode text not null check (payment_mode in ('installment', 'cash')),
  total_price integer not null check (total_price > 0),
  upfront_amount integer not null check (upfront_amount > 0),
  monthly_amount integer not null default 0 check (monthly_amount >= 0),
  installments_count integer not null default 3 check (installments_count >= 1),
  estimated_days text not null,

  full_name text not null,
  company_name text,
  whatsapp_phone text not null,
  email text not null,
  city_neighborhood text,
  desired_domain text,
  project_brief text not null,

  id_doc_type text check (id_doc_type in ('CIP', 'CNI', 'Passeport')),
  id_doc_number text,
  id_doc_front_path text,
  id_doc_back_path text,
  id_doc_deferred boolean not null default false,

  contract_version text not null,
  contract_hash_sha256 text not null,
  contract_accepted_at timestamptz not null default now(),
  contract_accepted_ip text,
  contract_user_agent text,
  accepted_terms_ownership boolean not null default false,
  accepted_apdp boolean not null default false,
  signature_typed_name text not null,
  signature_data_url text,

  status text not null default 'soumis_attente_paiement'
    check (status in (
      'attente_piece',
      'soumis_attente_paiement',
      'premier_versement_recu',
      'en_production',
      'apercu_envoye',
      'en_ligne',
      'solde_complet',
      'suspendu',
      'annule'
    )),
  paid_installments integer not null default 0 check (paid_installments >= 0),
  admin_notes text,
  kyc_purge_due_at timestamptz,
  kyc_purged_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_acces_dossiers_user_created
  on public.acces_dossiers (user_id, created_at desc);

create index if not exists idx_acces_dossiers_status_created
  on public.acces_dossiers (status, created_at desc);

alter table public.acces_dossiers enable row level security;

drop policy if exists "acces_dossiers_owner_select" on public.acces_dossiers;
create policy "acces_dossiers_owner_select"
  on public.acces_dossiers
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "acces_dossiers_admin_select" on public.acces_dossiers;
create policy "acces_dossiers_admin_select"
  on public.acces_dossiers
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
        and p.is_active = true
        and coalesce(p.is_banned, false) = false
    )
  );

-- Bucket Storage PRIVÉ dédié aux pièces d'identité filigranées (aucun accès public)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'acces-kyc-documents',
  'acces-kyc-documents',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

drop policy if exists "acces_kyc_owner_insert" on storage.objects;
create policy "acces_kyc_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'acces-kyc-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "acces_kyc_owner_select" on storage.objects;
create policy "acces_kyc_owner_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'acces-kyc-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "acces_kyc_owner_delete" on storage.objects;
create policy "acces_kyc_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'acces-kyc-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "acces_kyc_admin_manage" on storage.objects;
create policy "acces_kyc_admin_manage"
  on storage.objects
  for all
  to authenticated
  using (
    bucket_id = 'acces-kyc-documents'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
        and p.is_active = true
        and coalesce(p.is_banned, false) = false
    )
  )
  with check (
    bucket_id = 'acces-kyc-documents'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
        and p.is_active = true
        and coalesce(p.is_banned, false) = false
    )
  );
