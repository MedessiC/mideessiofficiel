-- Migration : Tracking analytique First-Party MIDEESSI (sans PII)
-- MIDEESSI TECH S.A.R.L. — Conformité APDP Bénin (Loi n° 2017-20) & RGPD.
-- Stocke uniquement des événements anonymes liés à un session_id de session navigateur
-- (aucune adresse IP, aucun email, aucun numéro de téléphone, aucun cookie tiers).

create table if not exists public.site_analytics_events (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  event_type text not null
    check (event_type in (
      'page_view',
      'scroll_depth',
      'whatsapp_click',
      'cta_click',
      'acces_mode_select',
      'acces_lead'
    )),
  path text not null,
  page_title text,
  referrer_host text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device_type text not null default 'mobile'
    check (device_type in ('mobile', 'tablet', 'desktop')),
  scroll_pct integer
    check (scroll_pct is null or (scroll_pct >= 0 and scroll_pct <= 100)),
  label text,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_analytics_events_created_at
  on public.site_analytics_events (created_at desc);

create index if not exists idx_site_analytics_events_type_created
  on public.site_analytics_events (event_type, created_at desc);

create index if not exists idx_site_analytics_events_path_created
  on public.site_analytics_events (path, created_at desc);

create index if not exists idx_site_analytics_events_session_created
  on public.site_analytics_events (session_id, created_at desc);

-- Sécurité : RLS activée sans aucune policy publique directe.
-- Seule l'Edge Function `site-analytics` (service_role + vérification Admin JWT pour lecture) lit/écrit.
alter table public.site_analytics_events enable row level security;
