-- Migration: Automatisation officielle des commentaires Facebook (Page + Pubs)
-- MIDEESSI TECH S.A.R.L. — Déduplication stricte, contrôle Admin ON/OFF et filtre anti-gaffe.

create table if not exists public.facebook_bot_settings (
  id text primary key default 'default',
  enabled boolean not null default true,
  public_reply_enabled boolean not null default true,
  private_reply_enabled boolean not null default true,
  page_id text not null default '760653047112760',
  page_name text not null default 'Mideessi',
  custom_instructions text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.facebook_bot_settings (id, enabled, public_reply_enabled, private_reply_enabled, page_id, page_name)
values ('default', true, true, true, '760653047112760', 'Mideessi')
on conflict (id) do nothing;

create table if not exists public.facebook_comment_replies (
  comment_id text primary key,
  post_id text,
  parent_id text,
  author_id text,
  author_name text,
  comment_text text not null,
  post_caption text,
  classification text not null default 'ignored'
    check (classification in ('prospect', 'question', 'praise', 'negative', 'spam', 'self', 'ignored')),
  status text not null default 'ignored'
    check (status in ('replied', 'needs_review', 'ignored', 'error', 'manual_replied')),
  reason text,
  public_reply_text text,
  public_reply_id text,
  private_reply_text text,
  private_reply_sent boolean not null default false,
  error_message text,
  raw_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fb_comment_replies_status_created
  on public.facebook_comment_replies (status, created_at desc);

create index if not exists idx_fb_comment_replies_post
  on public.facebook_comment_replies (post_id, created_at desc);

-- Sécurité : RLS activée sans accès public direct.
-- Seule l'Edge Function (service_role + vérification Admin JWT ou signature HMAC Meta) lit/écrit.
alter table public.facebook_bot_settings enable row level security;
alter table public.facebook_comment_replies enable row level security;
