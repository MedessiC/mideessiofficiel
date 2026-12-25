-- Migration: Audit des accès KYC APDP + Purge automatique des pièces échues (MIDEESSI ACCÈS)
-- Conformité Livre V, Loi n° 2017-20 portant Code du Numérique en République du Bénin (APDP Bénin)
--
-- 1. Durcissement bucket Storage `acces-kyc-documents` : images JPG/PNG/WebP uniquement (100 % filigranées)
-- 2. Table d'audit immuable `public.acces_kyc_access_logs` (RLS activée, lecture admin uniquement)
-- 3. Fonctions SQL cron-ready pour planifier, lister et marquer/purger les pièces dont `kyc_purge_due_at <= now()`

-- 1. Bloquer les PDF non filigranés directement au niveau du bucket Storage privé
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'],
    public = false,
    file_size_limit = 5242880
where id = 'acces-kyc-documents';

-- 2. Table d'audit des consultations admin (admin_sign_kyc) et purges APDP
create table if not exists public.acces_kyc_access_logs (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references public.acces_dossiers(id) on delete cascade,
  dossier_reference text not null,
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null default 'admin_sign_kyc'
    check (action in ('admin_sign_kyc', 'admin_purge_kyc', 'cron_auto_purge_kyc')),
  signed_sides text[] not null default '{}'::text[],
  expires_in_seconds integer,
  actor_ip text,
  actor_user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint acces_kyc_access_logs_actor_check
    check (action = 'cron_auto_purge_kyc' or admin_user_id is not null)
);

create index if not exists idx_acces_kyc_access_logs_dossier
  on public.acces_kyc_access_logs (dossier_id, created_at desc);

create index if not exists idx_acces_kyc_access_logs_admin
  on public.acces_kyc_access_logs (admin_user_id, created_at desc);

create index if not exists idx_acces_kyc_access_logs_created
  on public.acces_kyc_access_logs (created_at desc);

-- Index partiel pour l'exécution quotidienne rapide de la purge APDP
create index if not exists idx_acces_dossiers_kyc_purge_due
  on public.acces_dossiers (kyc_purge_due_at)
  where kyc_purged_at is null
    and (id_doc_front_path is not null or id_doc_back_path is not null);

-- RLS stricte : lecture réservée aux admins actifs ; écriture réservée au service_role (Edge Function / SQL cron)
alter table public.acces_kyc_access_logs enable row level security;

drop policy if exists "acces_kyc_audit_admin_select" on public.acces_kyc_access_logs;
create policy "acces_kyc_audit_admin_select"
  on public.acces_kyc_access_logs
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

-- 3. Fonctions SQL cron-ready pour la purge APDP (<= 6 mois post-solde & 30 jours si dossier abandonné/annulé)

-- 3a. Planifie la purge immédiate des dossiers annulés ou sans 1er versement depuis plus de 30 jours
create or replace function public.schedule_abandoned_acces_kyc_purges()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_scheduled integer := 0;
begin
  update public.acces_dossiers
  set kyc_purge_due_at = now(),
      updated_at = now()
  where kyc_purged_at is null
    and kyc_purge_due_at is null
    and (id_doc_front_path is not null or id_doc_back_path is not null)
    and paid_installments = 0
    and (
      status = 'annule'
      or (
        status in ('attente_piece', 'soumis_attente_paiement')
        and created_at <= now() - interval '30 days'
      )
    );

  get diagnostics v_scheduled = row_count;
  return v_scheduled;
end;
$$;

-- 3b. Liste les dossiers échus à purger (utilisé par l'endpoint cron_purge_due_kyc de acces-dossier)
create or replace function public.get_due_acces_kyc_purges(p_limit integer default 100)
returns table (
  id uuid,
  reference text,
  id_doc_front_path text,
  id_doc_back_path text,
  kyc_purge_due_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    d.id,
    d.reference,
    d.id_doc_front_path,
    d.id_doc_back_path,
    d.kyc_purge_due_at
  from public.acces_dossiers d
  where d.kyc_purge_due_at is not null
    and d.kyc_purge_due_at <= now()
    and d.kyc_purged_at is null
    and (d.id_doc_front_path is not null or d.id_doc_back_path is not null)
  order by d.kyc_purge_due_at asc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
$$;

-- 3c. Marque un dossier comme purgé et écrit la preuve d'audit APDP
create or replace function public.mark_acces_kyc_purged(
  p_dossier_id uuid,
  p_action text default 'cron_auto_purge_kyc',
  p_admin_user_id uuid default null,
  p_actor_ip text default null,
  p_actor_user_agent text default null,
  p_removed_paths text[] default '{}'::text[]
)
returns public.acces_dossiers
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_row public.acces_dossiers;
begin
  if p_action not in ('admin_purge_kyc', 'cron_auto_purge_kyc') then
    raise exception 'Action de purge non autorisée: %', p_action;
  end if;

  update public.acces_dossiers
  set id_doc_front_path = null,
      id_doc_back_path = null,
      kyc_purged_at = v_now,
      updated_at = v_now
  where id = p_dossier_id
  returning * into v_row;

  if not found then
    raise exception 'Dossier ACCÈS introuvable: %', p_dossier_id;
  end if;

  insert into public.acces_kyc_access_logs (
    dossier_id,
    dossier_reference,
    admin_user_id,
    action,
    signed_sides,
    actor_ip,
    actor_user_agent,
    metadata
  )
  values (
    v_row.id,
    v_row.reference,
    p_admin_user_id,
    p_action,
    '{}'::text[],
    p_actor_ip,
    p_actor_user_agent,
    jsonb_build_object(
      'removed_paths_count', coalesce(array_length(p_removed_paths, 1), 0),
      'kyc_purge_due_at', v_row.kyc_purge_due_at
    )
  );

  return v_row;
end;
$$;

-- 3d. Fonction SQL autonome de filet de sécurité (marque les dossiers dont kyc_purge_due_at < now())
-- À combiner avec l'appel quotidien de l'Edge Function `acces-dossier` (action: `cron_purge_due_kyc`)
-- qui supprime au préalable les fichiers binaires dans Storage `acces-kyc-documents`.
create or replace function public.flag_expired_acces_kyc_for_purge()
returns table (
  due_count integer,
  newly_scheduled_abandoned integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_abandoned integer := 0;
  v_due integer := 0;
begin
  v_abandoned := public.schedule_abandoned_acces_kyc_purges();

  select count(*)::integer into v_due
  from public.acces_dossiers d
  where d.kyc_purge_due_at is not null
    and d.kyc_purge_due_at < now()
    and d.kyc_purged_at is null
    and (d.id_doc_front_path is not null or d.id_doc_back_path is not null);

  return query select v_due, v_abandoned;
end;
$$;

-- Restriction stricte des privilèges d'exécution au seul `service_role`
revoke all on function public.schedule_abandoned_acces_kyc_purges() from public, anon, authenticated;
grant execute on function public.schedule_abandoned_acces_kyc_purges() to service_role;

revoke all on function public.get_due_acces_kyc_purges(integer) from public, anon, authenticated;
grant execute on function public.get_due_acces_kyc_purges(integer) to service_role;

revoke all on function public.mark_acces_kyc_purged(uuid, text, uuid, text, text, text[]) from public, anon, authenticated;
grant execute on function public.mark_acces_kyc_purged(uuid, text, uuid, text, text, text[]) to service_role;

revoke all on function public.flag_expired_acces_kyc_for_purge() from public, anon, authenticated;
grant execute on function public.flag_expired_acces_kyc_for_purge() to service_role;

-- NOTE OPÉRATIONNELLE (Planification quotidienne pg_cron + pg_net recommandée) :
-- Après déploiement de l'Edge Function `acces-dossier` et configuration du secret `ACCES_KYC_CRON_SECRET`,
-- planifier chaque nuit à 02h00 UTC un POST vers :
--   https://<PROJECT_REF>.supabase.co/functions/v1/acces-dossier
--   Header : x-cron-secret: <ACCES_KYC_CRON_SECRET>
--   Body   : {"action":"cron_purge_due_kyc"}
