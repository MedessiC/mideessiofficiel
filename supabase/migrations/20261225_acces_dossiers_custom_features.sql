-- Extension MIDEESSI ACCÈS : prise en compte des types de sites spécifiques
-- et des fonctionnalités additionnelles pouvant faire varier le tarif final.

alter table public.acces_dossiers
  drop constraint if exists acces_dossiers_pack_slug_check;

alter table public.acces_dossiers
  add constraint acces_dossiers_pack_slug_check
  check (pack_slug in ('vitrine', 'portfolio', 'e-commerce', 'application-web', 'sur-mesure'));

alter table public.acces_dossiers
  add column if not exists custom_site_type text,
  add column if not exists selected_features jsonb not null default '[]'::jsonb,
  add column if not exists is_custom_quote boolean not null default false,
  add column if not exists pricing_note text;
