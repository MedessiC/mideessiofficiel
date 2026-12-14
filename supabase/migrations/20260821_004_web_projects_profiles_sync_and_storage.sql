-- ============================================================================
-- MIDEESSI — Migration 004
-- Connexion complète : web_projects, synchronisation profiles <-> users/admins,
-- RLS devis/projets & Storage buckets (pdfs, user-library)
-- ============================================================================

-- ── 1. Colonnes complémentaires sur public.profiles ──────────────────────────
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS website TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS social_links JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_library_public BOOLEAN NOT NULL DEFAULT TRUE;

-- Autoriser la suppression de son propre profil en fallback si nécessaire
DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own"
  ON public.profiles FOR DELETE
  TO authenticated
  USING (id = auth.uid());

-- ── 2. Unifier public.is_admin() (profiles.role + legacy admins) ──────────────
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = TRUE
      AND is_banned = FALSE
  )
  OR EXISTS (
    SELECT 1 FROM public.admins
    WHERE id = auth.uid()
  );
$$;

-- ── 3. Synchronisation automatique public.profiles -> public.users & admins ─
CREATE OR REPLACE FUNCTION public.sync_profile_to_users_and_admins()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _email TEXT;
  _username TEXT;
  _display_name TEXT;
BEGIN
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  _email := COALESCE(NULLIF(TRIM(NEW.email), ''), NEW.id::text || '@mideessi.local');
  _username := COALESCE(NULLIF(TRIM(NEW.username), ''), 'user_' || right(replace(NEW.id::text, '-', ''), 8));
  _display_name := COALESCE(NULLIF(TRIM(NEW.full_name), ''), _username);

  -- Assure l'unicité du username dans public.users en cas de collision
  IF EXISTS (SELECT 1 FROM public.users u WHERE u.username = _username AND u.id <> NEW.id) THEN
    _username := left(_username, 25) || '_' || right(replace(NEW.id::text, '-', ''), 4);
  END IF;

  -- Assure l'unicité de l'email dans public.users en cas de collision legacy
  IF EXISTS (SELECT 1 FROM public.users u WHERE u.email = _email AND u.id <> NEW.id) THEN
    _email := NEW.id::text || '+' || _email;
  END IF;

  INSERT INTO public.users (id, email, username, avatar_url, bio, is_library_public, created_at, updated_at)
  VALUES (
    NEW.id,
    _email,
    _username,
    NEW.avatar_url,
    NEW.bio,
    COALESCE(NEW.is_library_public, TRUE),
    COALESCE(NEW.created_at, NOW()),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    username = EXCLUDED.username,
    avatar_url = EXCLUDED.avatar_url,
    bio = COALESCE(EXCLUDED.bio, public.users.bio),
    is_library_public = EXCLUDED.is_library_public,
    updated_at = NOW();

  -- Synchronise public.admins avec profiles.role
  IF NEW.role = 'admin' AND COALESCE(NEW.is_active, TRUE) = TRUE AND COALESCE(NEW.is_banned, FALSE) = FALSE THEN
    INSERT INTO public.admins (id, email, name)
    VALUES (NEW.id, _email, _display_name)
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      name = EXCLUDED.name;
  ELSE
    DELETE FROM public.admins WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_profile_to_users_and_admins ON public.profiles;
CREATE TRIGGER trg_sync_profile_to_users_and_admins
  AFTER INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_to_users_and_admins();

-- Fonction RPC ensure_user_profile compatible profiles + users
CREATE OR REPLACE FUNCTION public.ensure_user_profile(
  p_user_id UUID,
  p_email TEXT,
  p_username TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _email TEXT;
  _username TEXT;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  _email := COALESCE(NULLIF(TRIM(p_email), ''), p_user_id::text || '@mideessi.local');
  _username := COALESCE(NULLIF(TRIM(p_username), ''), 'user_' || right(replace(p_user_id::text, '-', ''), 8));

  INSERT INTO public.profiles (id, email, username, full_name, role)
  VALUES (p_user_id, _email, _username, _username, 'membre')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.users (id, email, username)
  VALUES (p_user_id, _email, _username)
  ON CONFLICT (id) DO NOTHING;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_user_profile(UUID, TEXT, TEXT) TO authenticated;

-- ── 4. Mise à jour vue book_leaderboard (profiles + users) ───────────────────
CREATE OR REPLACE VIEW public.book_leaderboard AS
SELECT
  q.book_id,
  a.user_id,
  COALESCE(p.username, u.username, 'Lecteur') AS username,
  COALESCE(p.avatar_url, u.avatar_url) AS avatar_url,
  SUM(a.score) AS total_score,
  SUM(a.total_questions) AS total_questions
FROM public.user_quiz_attempts a
JOIN public.book_quizzes q ON q.id = a.quiz_id
LEFT JOIN public.profiles p ON p.id = a.user_id
LEFT JOIN public.users u ON u.id = a.user_id
GROUP BY q.book_id, a.user_id, COALESCE(p.username, u.username, 'Lecteur'), COALESCE(p.avatar_url, u.avatar_url);

GRANT SELECT ON public.book_leaderboard TO anon, authenticated;

-- ── 5. Table web_projects (Offre ACCÈS / CommanderPage / ProjectContext) ─────
CREATE TABLE IF NOT EXISTS public.web_projects (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  client_id TEXT,
  client_name TEXT NOT NULL DEFAULT '',
  client_email TEXT NOT NULL DEFAULT '',
  client_phone TEXT NOT NULL DEFAULT '',
  offer_slug TEXT NOT NULL DEFAULT 'vitrine',
  offer_name TEXT NOT NULL DEFAULT 'Site Vitrine',
  fulfillment_mode TEXT NOT NULL DEFAULT 'distance',
  meeting_date TEXT,
  meeting_time TEXT,
  activity TEXT NOT NULL DEFAULT 'Autre',
  goal TEXT NOT NULL DEFAULT 'Présenter mon activité',
  brief_description TEXT NOT NULL DEFAULT '',
  selected_features TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  price_total NUMERIC NOT NULL DEFAULT 0,
  payment_type TEXT NOT NULL DEFAULT 'full',
  payment_schedule JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'projet_recu',
  estimated_days TEXT NOT NULL DEFAULT '3-5 jours',
  contents_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  preview_url TEXT,
  final_url TEXT,
  revisions JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_revisions INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_web_projects_user_id ON public.web_projects(user_id);
CREATE INDEX IF NOT EXISTS idx_web_projects_client_id ON public.web_projects(client_id);
CREATE INDEX IF NOT EXISTS idx_web_projects_status ON public.web_projects(status);
CREATE INDEX IF NOT EXISTS idx_web_projects_created_at ON public.web_projects(created_at DESC);

DROP TRIGGER IF EXISTS trg_web_projects_updated_at ON public.web_projects;
CREATE TRIGGER trg_web_projects_updated_at
  BEFORE UPDATE ON public.web_projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.web_projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "web_projects_select_all" ON public.web_projects;
CREATE POLICY "web_projects_select_all"
  ON public.web_projects FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "web_projects_insert_public" ON public.web_projects;
CREATE POLICY "web_projects_insert_public"
  ON public.web_projects FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "web_projects_update_public" ON public.web_projects;
CREATE POLICY "web_projects_update_public"
  ON public.web_projects FOR UPDATE
  TO anon, authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "web_projects_admin_delete" ON public.web_projects;
CREATE POLICY "web_projects_admin_delete"
  ON public.web_projects FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ── 6. RLS complet sur quote_requests ────────────────────────────────────────
ALTER TABLE public.quote_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "quote_requests_insert_public" ON public.quote_requests;
CREATE POLICY "quote_requests_insert_public"
  ON public.quote_requests FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "quote_requests_select_all" ON public.quote_requests;
CREATE POLICY "quote_requests_select_all"
  ON public.quote_requests FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "quote_requests_admin_update" ON public.quote_requests;
CREATE POLICY "quote_requests_admin_update"
  ON public.quote_requests FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "quote_requests_admin_delete" ON public.quote_requests;
CREATE POLICY "quote_requests_admin_delete"
  ON public.quote_requests FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ── 7. Storage Buckets & Politiques (pdfs & user-library) ────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('pdfs', 'pdfs', TRUE, 52428800),
  ('user-library', 'user-library', FALSE, 52428800)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read pdfs bucket" ON storage.objects;
CREATE POLICY "Public read pdfs bucket"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'pdfs');

DROP POLICY IF EXISTS "Anyone can upload quote attachments to pdfs" ON storage.objects;
CREATE POLICY "Anyone can upload quote attachments to pdfs"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'pdfs'
    AND (name LIKE 'quote-requests/%' OR public.is_admin() OR auth.role() = 'authenticated')
  );

DROP POLICY IF EXISTS "Admins manage pdfs bucket" ON storage.objects;
CREATE POLICY "Admins manage pdfs bucket"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'pdfs' AND public.is_admin())
  WITH CHECK (bucket_id = 'pdfs' AND public.is_admin());

DROP POLICY IF EXISTS "Users manage own user-library folder" ON storage.objects;
CREATE POLICY "Users manage own user-library folder"
  ON storage.objects FOR ALL
  TO authenticated
  USING (
    bucket_id = 'user-library'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  )
  WITH CHECK (
    bucket_id = 'user-library'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );


-- ── 8. Correctifs de parité colonnes Frontend <-> PostgreSQL ──────────────────
-- 8a. contract_url sur clients & client_infos (ClientDashboardHome)
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS contract_url TEXT;
ALTER TABLE public.client_infos ADD COLUMN IF NOT EXISTS contract_url TEXT;

-- 8b. updated_at sur book_progress (ProfileOverview & bibliothèques)
ALTER TABLE public.book_progress ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
DROP TRIGGER IF EXISTS trg_book_progress_updated_at ON public.book_progress;
CREATE TRIGGER trg_book_progress_updated_at
  BEFORE UPDATE ON public.book_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8c. Parité atelier_registrations pour AtelierDetail (user_id + status 'confirmed')
ALTER TABLE public.atelier_registrations ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.atelier_registrations ADD COLUMN IF NOT EXISTS user_name TEXT;
ALTER TABLE public.atelier_registrations ALTER COLUMN first_name SET DEFAULT '';
ALTER TABLE public.atelier_registrations ALTER COLUMN last_name SET DEFAULT '';
ALTER TABLE public.atelier_registrations ALTER COLUMN phone SET DEFAULT '';
ALTER TABLE public.atelier_registrations ALTER COLUMN first_name DROP NOT NULL;
ALTER TABLE public.atelier_registrations ALTER COLUMN last_name DROP NOT NULL;
ALTER TABLE public.atelier_registrations ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE public.atelier_registrations DROP CONSTRAINT IF EXISTS atelier_registrations_status_check;
ALTER TABLE public.atelier_registrations
  ADD CONSTRAINT atelier_registrations_status_check
  CHECK (status IN ('registered', 'confirmed', 'attended', 'cancelled'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_atelier_registrations_atelier_user
  ON public.atelier_registrations (atelier_id, user_id)
  WHERE user_id IS NOT NULL;

DROP POLICY IF EXISTS "Users can manage own atelier registrations" ON public.atelier_registrations;
CREATE POLICY "Users can manage own atelier registrations"
  ON public.atelier_registrations FOR ALL
  TO authenticated
  USING (user_id = auth.uid() OR user_email = auth.jwt()->>'email' OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR user_email = auth.jwt()->>'email' OR public.is_admin());

-- 8d. Parité calendrier_editorial (AdminEditorialCalendar <-> ClientEditorialCalendar)
ALTER TABLE public.calendrier_editorial ADD COLUMN IF NOT EXISTS date DATE;
ALTER TABLE public.calendrier_editorial ADD COLUMN IF NOT EXISTS titre TEXT DEFAULT '';
ALTER TABLE public.calendrier_editorial ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
ALTER TABLE public.calendrier_editorial ADD COLUMN IF NOT EXISTS categorie TEXT DEFAULT 'publication';
ALTER TABLE public.calendrier_editorial ALTER COLUMN date_publication DROP NOT NULL;
ALTER TABLE public.calendrier_editorial ALTER COLUMN plateforme SET DEFAULT 'facebook';
ALTER TABLE public.calendrier_editorial ALTER COLUMN theme SET DEFAULT '';
ALTER TABLE public.calendrier_editorial DROP CONSTRAINT IF EXISTS calendrier_editorial_statut_check;
ALTER TABLE public.calendrier_editorial
  ADD CONSTRAINT calendrier_editorial_statut_check
  CHECK (statut IN ('planifie', 'publie', 'en_attente_validation', 'en_cours', 'termine', 'annule'));
ALTER TABLE public.calendrier_editorial DROP CONSTRAINT IF EXISTS calendrier_editorial_plateforme_check;
ALTER TABLE public.calendrier_editorial
  ADD CONSTRAINT calendrier_editorial_plateforme_check
  CHECK (plateforme IN ('facebook', 'tiktok', 'instagram', 'linkedin', 'autre'));

CREATE OR REPLACE FUNCTION public.sync_calendrier_editorial_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.date IS NULL AND NEW.date_publication IS NOT NULL THEN
    NEW.date := NEW.date_publication;
  ELSIF NEW.date_publication IS NULL AND NEW.date IS NOT NULL THEN
    NEW.date_publication := NEW.date;
  END IF;

  IF COALESCE(NULLIF(TRIM(NEW.titre), ''), '') = '' AND COALESCE(NULLIF(TRIM(NEW.theme), ''), '') <> '' THEN
    NEW.titre := NEW.theme;
  ELSIF COALESCE(NULLIF(TRIM(NEW.theme), ''), '') = '' AND COALESCE(NULLIF(TRIM(NEW.titre), ''), '') <> '' THEN
    NEW.theme := NEW.titre;
  END IF;

  IF NEW.plateforme IS NULL THEN
    NEW.plateforme := 'facebook';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_calendrier_editorial_fields ON public.calendrier_editorial;
CREATE TRIGGER trg_sync_calendrier_editorial_fields
  BEFORE INSERT OR UPDATE ON public.calendrier_editorial
  FOR EACH ROW EXECUTE FUNCTION public.sync_calendrier_editorial_fields();
