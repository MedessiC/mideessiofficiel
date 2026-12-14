## Appliquer les migrations Supabase / Postgres (Projet `beaqfyatkondgbmwnvvx`)

Toutes les migrations sont regroupées dans `supabase/migrations/` dans l'ordre exact d'exécution :

1. `supabase/migrations/20260817_001_auth_and_roles.sql` — Rôles (`app_role`), `profiles`, `handle_new_user()`, `is_admin()`, `get_my_role()`
2. `supabase/migrations/20260820_002_formations_publication.sql` — Catalogue `formations` et politiques RLS
3. `supabase/migrations/20260821_003_complete_platform_schema.sql` — Schéma complet plateforme (blog, SEO, livres, quiz, classements, ateliers, clients, factures, livrables, devis, objectifs, KPIs, popups, codes promo, hero slides, recrutement, `sequences` / `next_client_id`)
4. `supabase/migrations/20260821_004_web_projects_profiles_sync_and_storage.sql` — Table `web_projects`, synchronisation `profiles <-> users/admins`, parité colonnes, RLS `quote_requests` et buckets Storage (`pdfs`, `user-library`)

### Option 1 : Via Supabase CLI

```bash
supabase link --project-ref beaqfyatkondgbmwnvvx
supabase db push
```

### Option 2 : Via SQL Editor (tout-en-un)

Copiez-collez le fichier complet [SUPABASE_COMPLETE_MIGRATION.sql](SUPABASE_COMPLETE_MIGRATION.sql) dans le **SQL Editor** Supabase et cliquez sur **Run**.

### Variables d'environnement requises

- Frontend Vite (`.env` local & Netlify) :
  - `VITE_SUPABASE_URL=https://beaqfyatkondgbmwnvvx.supabase.co`
  - `VITE_SUPABASE_ANON_KEY=<anon-key>`
- Serveur Node (`server.js` / Render) :
  - `SUPABASE_URL=https://beaqfyatkondgbmwnvvx.supabase.co`
  - `SUPABASE_ANON_KEY=<anon-key>`
  - `SUPABASE_SERVICE_ROLE_KEY=<service-role-key>`
