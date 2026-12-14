-- ============================================================================
-- MIDEESSI — Complete Consolidated Database Setup (001 + 002 + 003 + 004)
-- Project: beaqfyatkondgbmwnvvx (https://beaqfyatkondgbmwnvvx.supabase.co)
-- ============================================================================

-- >>> supabase/migrations/20260817_001_auth_and_roles.sql <<<
-- ============================================================
-- MIDEESSI — Migration fondatrice
-- Auth, profils et système de rôles
-- ============================================================

-- ── 1. Types personnalisés ───────────────────────────────────
-- Rôle applicatif de chaque utilisateur
CREATE TYPE public.app_role AS ENUM (
  'admin',
  'cofondateur',
  'membre'
);

-- ── 2. Table profiles ────────────────────────────────────────
-- Miroir public de auth.users, enrichi des données métier.
-- Créé automatiquement à l'inscription via trigger.
CREATE TABLE public.profiles (
  -- Clé primaire = id de l'utilisateur Supabase Auth
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Infos de base
  username        TEXT UNIQUE,
  full_name       TEXT,
  avatar_url      TEXT,

  -- Coordonnées
  email           TEXT,
  phone           TEXT,

  -- Localisation & identité
  nationality     TEXT,
  location        TEXT,

  -- Rôle applicatif (admin, cofondateur, membre)
  role            public.app_role NOT NULL DEFAULT 'membre',

  -- Statut du compte
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  is_banned       BOOLEAN NOT NULL DEFAULT FALSE,
  ban_reason      TEXT,

  -- Horodatages
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index utiles
CREATE INDEX idx_profiles_role     ON public.profiles(role);
CREATE INDEX idx_profiles_username ON public.profiles(username);
CREATE INDEX idx_profiles_email    ON public.profiles(email);

-- ── 3. Trigger de mise à jour automatique de updated_at ──────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── 4. Trigger d'auto-création du profil à l'inscription ─────
-- Se déclenche dès qu'un utilisateur est créé dans auth.users
-- (inscription classique ET OAuth Google).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _username  TEXT;
  _full_name TEXT;
BEGIN
  -- Récupère les métadonnées fournies lors de l'inscription
  _full_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',  -- Google OAuth fournit "name"
    split_part(NEW.email, '@', 1)
  );

  -- Génère un username propre depuis le full_name ou l'email
  _username := lower(
    regexp_replace(
      unaccent(COALESCE(
        NEW.raw_user_meta_data->>'username',
        _full_name,
        split_part(NEW.email, '@', 1)
      )),
      '[^a-z0-9]', '_', 'g'
    )
  );
  -- Tronque à 30 caractères max
  _username := left(_username, 30);
  -- Évite les doublons en suffixant avec les 4 derniers chiffres de l'UUID
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = _username) THEN
    _username := _username || '_' || right(replace(NEW.id::TEXT, '-', ''), 4);
  END IF;

  INSERT INTO public.profiles (
    id,
    username,
    full_name,
    email,
    phone,
    nationality,
    avatar_url,
    role
  ) VALUES (
    NEW.id,
    _username,
    _full_name,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', NULL),
    COALESCE(NEW.raw_user_meta_data->>'nationality', NULL),
    -- Google OAuth fournit "avatar_url" ou "picture"
    COALESCE(
      NEW.raw_user_meta_data->>'avatar_url',
      NEW.raw_user_meta_data->>'picture',
      NULL
    ),
    'membre'  -- Tous les nouveaux inscrits sont "membre" par défaut
  )
  ON CONFLICT (id) DO NOTHING;  -- Sécurité : ne plante pas si déjà créé

  RETURN NEW;
END;
$$;

-- Attache le trigger sur auth.users
CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 5. Fonction utilitaire : vérifier le rôle de l'appelant ─
-- Utilisée dans les politiques RLS de toutes les tables.
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- Fonction booléenne raccourcie pour "est admin ?"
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
  );
$$;

-- ── 6. Activer Row Level Security ────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ── 7. Politiques RLS sur profiles ───────────────────────────

-- Lecture : tout utilisateur connecté peut lire tous les profils
-- (nécessaire pour afficher les noms, avatars, etc.)
CREATE POLICY "profiles_select_authenticated"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (TRUE);

-- Lecture publique des profils actifs (pour les visiteurs non connectés)
CREATE POLICY "profiles_select_public"
  ON public.profiles
  FOR SELECT
  TO anon
  USING (is_active = TRUE AND is_banned = FALSE);

-- Modification : chaque utilisateur ne peut modifier que son propre profil
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    -- Un utilisateur ne peut PAS se changer son propre rôle
    AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
  );

-- Admin : peut tout faire sur tous les profils (READ, UPDATE, DELETE)
CREATE POLICY "profiles_admin_all"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- INSERT : géré exclusivement par le trigger (SECURITY DEFINER)
-- On interdit l'insert direct depuis le client
CREATE POLICY "profiles_insert_trigger_only"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (FALSE);  -- Bloqué côté client, autorisé côté trigger (SECURITY DEFINER bypass RLS)

-- ── 8. Promotion des admins fondateurs ───────────────────────
-- Remplace les emails ci-dessous par les vrais comptes admin.
-- À exécuter UNE SEULE FOIS après la première connexion des fondateurs.
-- 
-- UPDATE public.profiles
--   SET role = 'admin'
--   WHERE email IN (
--     'admin@mideessi.com',
--     'fondateur@mideessi.com'
--   );
--
-- Ou pour promouvoir un cofondateur :
-- UPDATE public.profiles
--   SET role = 'cofondateur'
--   WHERE email = 'richy@mideessi.com';

-- ── 9. Extensions requises ────────────────────────────────────
-- unaccent : pour normaliser les noms avec accents en username
CREATE EXTENSION IF NOT EXISTS unaccent SCHEMA public;


-- >>> supabase/migrations/20260820_002_formations_publication.sql <<<
-- Catalogue MIDEESSI Learn : formations publiées et brouillons.
-- Les livres sont déjà gérés par la table `books` et l'éditeur /admin/pdfs.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.formations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT,
  level TEXT,
  duration TEXT,
  price NUMERIC NOT NULL DEFAULT 0 CHECK (price >= 0),
  cover TEXT,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Rend la migration compatible avec une éventuelle table déjà créée manuellement.
ALTER TABLE public.formations ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.formations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
UPDATE public.formations SET is_published = TRUE WHERE is_published IS NULL;

CREATE INDEX IF NOT EXISTS idx_formations_public_catalog
  ON public.formations (created_at DESC)
  WHERE is_published = TRUE;

ALTER TABLE public.formations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "formations_public_read_published" ON public.formations;
CREATE POLICY "formations_public_read_published"
  ON public.formations FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "formations_admin_manage" ON public.formations;
CREATE POLICY "formations_admin_manage"
  ON public.formations FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS trg_formations_updated_at ON public.formations;
CREATE TRIGGER trg_formations_updated_at
  BEFORE UPDATE ON public.formations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- >>> supabase/migrations/20260821_003_complete_platform_schema.sql <<<
-- --- 00_header ---
-- ============================================================================
-- MIDEESSI — Complete Platform Schema (Unified & Idempotent Migration 003)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.admins (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT 'Admin MIDEESSI',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  is_library_public BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT,
  category TEXT DEFAULT 'general',
  description TEXT DEFAULT '',
  price NUMERIC DEFAULT 0,
  author TEXT DEFAULT 'MIDEESSI Team',
  cover_color TEXT DEFAULT 'from-blue-500 to-blue-700',
  cover_image TEXT DEFAULT '',
  back_cover_image TEXT DEFAULT '',
  chapters JSONB DEFAULT '[]'::jsonb,
  article_url TEXT DEFAULT '',
  buy_url TEXT DEFAULT '',
  pdf_url TEXT DEFAULT '',
  week_added TEXT DEFAULT '',
  is_new BOOLEAN DEFAULT true,
  is_bestseller BOOLEAN DEFAULT false,
  rating NUMERIC DEFAULT 4.5,
  students INTEGER DEFAULT 0,
  pages INTEGER DEFAULT 50,
  level TEXT DEFAULT 'Débutant',
  views INTEGER DEFAULT 0,
  downloads INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;


-- --- 20251004203802_create_blog_system.sql ---
/*
  # Blog System Schema

  1. New Tables
    - `blog_posts`
      - `id` (uuid, primary key)
      - `title` (text, required)
      - `slug` (text, unique, for URLs)
      - `excerpt` (text, short description)
      - `content` (text, full article content)
      - `image_url` (text, featured image)
      - `author` (text, author name)
      - `category` (text, article category)
      - `tags` (text array, for filtering)
      - `is_featured` (boolean, for featured articles)
      - `is_published` (boolean, publication status)
      - `views` (integer, view counter)
      - `published_at` (timestamptz, publication date)
      - `created_at` (timestamptz, creation date)
      - `updated_at` (timestamptz, last update)
    
    - `blog_categories`
      - `id` (uuid, primary key)
      - `name` (text, unique)
      - `slug` (text, unique)
      - `description` (text)
      - `created_at` (timestamptz)
    
    - `site_analytics`
      - `id` (uuid, primary key)
      - `page_url` (text)
      - `visitor_id` (text)
      - `visited_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Public can read published posts
    - Authenticated users can manage posts
    - Track analytics anonymously

  3. Indexes
    - Fast lookup by slug
    - Featured posts ordering
    - Category filtering
*/

-- Blog posts table
CREATE TABLE IF NOT EXISTS blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  excerpt text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  image_url text DEFAULT '',
  author text NOT NULL DEFAULT 'MIDEESSI Team',
  category text DEFAULT 'Général',
  tags text[] DEFAULT '{}',
  is_featured boolean DEFAULT false,
  is_published boolean DEFAULT false,
  views integer DEFAULT 0,
  published_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Blog categories table
CREATE TABLE IF NOT EXISTS blog_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Site analytics table
CREATE TABLE IF NOT EXISTS site_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_url text NOT NULL,
  visitor_id text NOT NULL,
  visited_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for blog_posts
DROP POLICY IF EXISTS "Anyone can view published posts" ON blog_posts;
CREATE POLICY "Anyone can view published posts"
  ON blog_posts FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated users can create posts" ON blog_posts;
CREATE POLICY "Authenticated users can create posts"
  ON blog_posts FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can update posts" ON blog_posts;
CREATE POLICY "Authenticated users can update posts"
  ON blog_posts FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can delete posts" ON blog_posts;
CREATE POLICY "Authenticated users can delete posts"
  ON blog_posts FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for blog_categories
DROP POLICY IF EXISTS "Anyone can view categories" ON blog_categories;
CREATE POLICY "Anyone can view categories"
  ON blog_categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage categories" ON blog_categories;
CREATE POLICY "Authenticated users can manage categories"
  ON blog_categories FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for site_analytics
DROP POLICY IF EXISTS "Anyone can insert analytics" ON site_analytics;
CREATE POLICY "Anyone can insert analytics"
  ON site_analytics FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view analytics" ON site_analytics;
CREATE POLICY "Authenticated users can view analytics"
  ON site_analytics FOR SELECT
  TO authenticated
  USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published ON blog_posts(is_published, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_featured ON blog_posts(is_featured, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON blog_posts(category);
CREATE INDEX IF NOT EXISTS idx_blog_categories_slug ON blog_categories(slug);
CREATE INDEX IF NOT EXISTS idx_analytics_page ON site_analytics(page_url, visited_at DESC);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS update_blog_posts_updated_at ON blog_posts;
CREATE TRIGGER update_blog_posts_updated_at
  BEFORE UPDATE ON blog_posts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default categories
INSERT INTO blog_categories (name, slug, description) VALUES
  ('Intelligence Artificielle', 'ia', 'Articles sur l''IA et le machine learning'),
  ('Automatisation', 'automatisation', 'Solutions d''automatisation et productivité'),
  ('Technologie', 'technologie', 'Actualités et tendances technologiques'),
  ('Innovation', 'innovation', 'Innovation et transformation digitale'),
  ('Tutoriels', 'tutoriels', 'Guides et tutoriels techniques')
ON CONFLICT (slug) DO NOTHING;

-- Insert sample blog posts
INSERT INTO blog_posts (title, slug, excerpt, content, image_url, author, category, tags, is_featured, is_published, published_at) VALUES
  (
    'L''avenir de l''Intelligence Artificielle en Afrique',
    'avenir-ia-afrique',
    'Découvrez comment l''IA transforme le continent africain et crée de nouvelles opportunités pour les startups technologiques.',
    'L''Intelligence Artificielle révolutionne le paysage technologique africain. De la santé à l''agriculture, en passant par la finance, l''IA ouvre des possibilités infinies pour résoudre les défis locaux avec des solutions innovantes. Les startups africaines sont à l''avant-garde de cette transformation, développant des solutions adaptées aux réalités du continent. MIDEESSI fait partie de cette nouvelle génération d''entrepreneurs qui croient au potentiel de l''IA pour transformer nos communautés. Dans cet article, nous explorons les tendances, les défis et les opportunités qui façonnent l''avenir de l''IA en Afrique.',
    'https://images.pexels.com/photos/8386440/pexels-photo-8386440.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'Medessi Coovi',
    'Intelligence Artificielle',
    ARRAY['IA', 'Afrique', 'Innovation', 'Technologie'],
    true,
    true,
    now()
  ),
  (
    'Automatisation des processus : Guide complet pour les PME',
    'automatisation-processus-pme',
    'Un guide pratique pour les PME qui souhaitent automatiser leurs processus et améliorer leur productivité.',
    'L''automatisation n''est plus réservée aux grandes entreprises. Aujourd''hui, les PME peuvent tirer parti d''outils d''automatisation accessibles pour optimiser leurs opérations. Ce guide complet vous montre comment identifier les processus à automatiser, choisir les bons outils et mettre en œuvre des solutions d''automatisation efficaces. Nous partageons notre expérience avec TITO, notre outil d''organisation automatique de fichiers, et comment ce type de solution peut transformer votre quotidien professionnel.',
    'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'MIDEESSI Team',
    'Automatisation',
    ARRAY['Automatisation', 'PME', 'Productivité', 'Outils'],
    true,
    true,
    now() - interval '2 days'
  ),
  (
    'Les technologies émergentes qui façonnent 2025',
    'technologies-emergentes-2025',
    'Un aperçu des technologies qui domineront le paysage technologique en 2025 et comment vous pouvez vous y préparer.',
    'L''année 2025 s''annonce riche en innovations technologiques. De l''IA générative au edge computing, en passant par le web3 et les technologies quantiques, nous assistons à une convergence de technologies qui vont redéfinir la manière dont nous travaillons et vivons. Dans cet article, nous analysons les tendances majeures et leurs implications pour les entreprises et les développeurs.',
    'https://images.pexels.com/photos/2599244/pexels-photo-2599244.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'MIDEESSI Team',
    'Technologie',
    ARRAY['Tendances', '2025', 'Innovation', 'Futur'],
    false,
    true,
    now() - interval '5 days'
  ),
  (
    'Comment nous avons construit TITO : Notre parcours',
    'construction-tito-parcours',
    'L''histoire de la création de TITO, notre outil d''organisation automatique de fichiers, et les leçons apprises.',
    'TITO est né d''un besoin simple : organiser automatiquement des milliers de fichiers dispersés. Dans cet article, nous partageons notre parcours de développement, les défis techniques rencontrés, et comment nous avons créé une solution qui aide maintenant des centaines d''utilisateurs à gagner du temps chaque jour.',
    'https://images.pexels.com/photos/1181244/pexels-photo-1181244.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'Medessi Coovi',
    'Innovation',
    ARRAY['TITO', 'Startup', 'Développement', 'Histoire'],
    true,
    true,
    now() - interval '7 days'
  )
ON CONFLICT (slug) DO NOTHING;



-- 1. AJOUTER DES COLONNES SEO À LA TABLE blog_posts

ALTER TABLE blog_posts 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS meta_title VARCHAR(60),  -- Titre SEO optimisé (60 car max)
ADD COLUMN IF NOT EXISTS meta_description VARCHAR(160),  -- Meta description (160 max)
ADD COLUMN IF NOT EXISTS focus_keyword VARCHAR(100),  -- Mot-clé principal
ADD COLUMN IF NOT EXISTS reading_time INTEGER,  -- Temps de lecture en minutes
ADD COLUMN IF NOT EXISTS word_count INTEGER;  -- Nombre de mots

-- 2. CRÉER UN TRIGGER POUR METTRE À JOUR updated_at AUTOMATIQUEMENT

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_blog_posts_updated_at ON blog_posts;
CREATE TRIGGER update_blog_posts_updated_at 
BEFORE UPDATE ON blog_posts 
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();

-- 3. CRÉER UN TRIGGER POUR CALCULER AUTOMATIQUEMENT word_count ET reading_time

CREATE OR REPLACE FUNCTION calculate_reading_stats()
RETURNS TRIGGER AS $$
DECLARE
    word_count_val INTEGER;
BEGIN
    -- Compter les mots (approximatif)
    word_count_val := array_length(regexp_split_to_array(trim(NEW.content), '\s+'), 1);
    
    -- Mettre à jour les stats
    NEW.word_count := word_count_val;
    NEW.reading_time := CEIL(word_count_val / 200.0);  -- 200 mots par minute
    
    -- Générer meta_title si vide (limité à 60 caractères)
    IF NEW.meta_title IS NULL OR NEW.meta_title = '' THEN
        NEW.meta_title := SUBSTRING(NEW.title FROM 1 FOR 57) || 
            CASE WHEN LENGTH(NEW.title) > 57 THEN '...' ELSE '' END;
    END IF;
    
    -- Générer meta_description si vide (limité à 160 caractères)
    IF NEW.meta_description IS NULL OR NEW.meta_description = '' THEN
        NEW.meta_description := SUBSTRING(NEW.excerpt FROM 1 FOR 157) || 
            CASE WHEN LENGTH(NEW.excerpt) > 157 THEN '...' ELSE '' END;
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS calculate_blog_posts_reading_stats ON blog_posts;
CREATE TRIGGER calculate_blog_posts_reading_stats
BEFORE INSERT OR UPDATE ON blog_posts
FOR EACH ROW
EXECUTE FUNCTION calculate_reading_stats();

-- 4. CRÉER UNE TABLE POUR TRACKER LES PERFORMANCES SEO

CREATE TABLE IF NOT EXISTS blog_seo_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID REFERENCES blog_posts(id) ON DELETE CASCADE,
    date DATE DEFAULT CURRENT_DATE,
    impressions INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0,
    ctr DECIMAL(5,2) DEFAULT 0,  -- Click-through rate
    avg_position DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(post_id, date)
);

-- Index pour performances
CREATE INDEX IF NOT EXISTS idx_blog_seo_metrics_post_date ON blog_seo_metrics(post_id, date DESC);

-- 5. VUE POUR LES ARTICLES OPTIMISÉS SEO (facilite les requêtes)

CREATE OR REPLACE VIEW blog_posts_seo AS
SELECT 
    bp.*,
    COALESCE(bp.meta_title, SUBSTRING(bp.title FROM 1 FOR 60)) as seo_title,
    COALESCE(bp.meta_description, SUBSTRING(bp.excerpt FROM 1 FOR 160)) as seo_description,
    COALESCE(bp.reading_time, CEIL(bp.word_count / 200.0)) as calculated_reading_time,
    -- Score SEO basique (0-100)
    (
        CASE WHEN bp.meta_title IS NOT NULL AND LENGTH(bp.meta_title) BETWEEN 50 AND 60 THEN 20 ELSE 0 END +
        CASE WHEN bp.meta_description IS NOT NULL AND LENGTH(bp.meta_description) BETWEEN 150 AND 160 THEN 20 ELSE 0 END +
        CASE WHEN bp.word_count >= 300 THEN 20 ELSE (bp.word_count / 300.0 * 20) END +
        CASE WHEN array_length(bp.tags, 1) >= 3 THEN 20 ELSE (COALESCE(array_length(bp.tags, 1), 0) / 3.0 * 20) END +
        CASE WHEN bp.image_url IS NOT NULL THEN 20 ELSE 0 END
    )::INTEGER as seo_score
FROM blog_posts bp;

-- 6. FONCTION POUR GÉNÉRER UN SITEMAP XML

CREATE OR REPLACE FUNCTION generate_sitemap_xml()
RETURNS TABLE(sitemap_entry TEXT) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        '<url>' ||
        '<loc>https://mideessi.com/blog/' || slug || '</loc>' ||
        '<lastmod>' || TO_CHAR(COALESCE(updated_at, published_at), 'YYYY-MM-DD') || '</lastmod>' ||
        '<changefreq>weekly</changefreq>' ||
        '<priority>0.8</priority>' ||
        '</url>' as sitemap_entry
    FROM blog_posts
    WHERE is_published = true
    ORDER BY published_at DESC;
END;
$$ LANGUAGE plpgsql;

-- 7. TABLE POUR LES REDIRECTIONS 301 (important pour SEO)

CREATE TABLE IF NOT EXISTS seo_redirects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    old_url VARCHAR(500) NOT NULL UNIQUE,
    new_url VARCHAR(500) NOT NULL,
    redirect_type INTEGER DEFAULT 301,  -- 301 permanent, 302 temporaire
    is_active BOOLEAN DEFAULT true,
    hit_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seo_redirects_old_url ON seo_redirects(old_url) WHERE is_active = true;

-- 8. FONCTION POUR ANALYSER LE CONTENU SEO

CREATE OR REPLACE FUNCTION analyze_post_seo(post_id_param UUID)
RETURNS JSON AS $$
DECLARE
    post_record blog_posts%ROWTYPE;
    seo_analysis JSON;
    issues TEXT[] := ARRAY[]::TEXT[];
    warnings TEXT[] := ARRAY[]::TEXT[];
    success TEXT[] := ARRAY[]::TEXT[];
BEGIN
    SELECT * INTO post_record FROM blog_posts WHERE id = post_id_param;
    
    IF NOT FOUND THEN
        RETURN json_build_object('error', 'Article non trouvé');
    END IF;
    
    -- Analyser le titre
    IF LENGTH(post_record.title) < 30 THEN
        issues := array_append(issues, 'Titre trop court (< 30 caractères)');
    ELSIF LENGTH(post_record.title) > 60 THEN
        warnings := array_append(warnings, 'Titre long (> 60 caractères) - sera tronqué dans Google');
    ELSE
        success := array_append(success, 'Titre optimisé (' || LENGTH(post_record.title) || ' caractères)');
    END IF;
    
    -- Analyser la description
    IF LENGTH(post_record.excerpt) < 120 THEN
        issues := array_append(issues, 'Description trop courte (< 120 caractères)');
    ELSIF LENGTH(post_record.excerpt) > 160 THEN
        warnings := array_append(warnings, 'Description longue (> 160 caractères) - sera tronquée');
    ELSE
        success := array_append(success, 'Description optimisée (' || LENGTH(post_record.excerpt) || ' caractères)');
    END IF;
    
    -- Analyser le contenu
    IF post_record.word_count < 300 THEN
        issues := array_append(issues, 'Contenu trop court (< 300 mots) - minimum recommandé');
    ELSIF post_record.word_count < 500 THEN
        warnings := array_append(warnings, 'Contenu court (' || post_record.word_count || ' mots) - 500+ recommandé');
    ELSE
        success := array_append(success, 'Contenu substantiel (' || post_record.word_count || ' mots)');
    END IF;
    
    -- Analyser les tags
    IF array_length(post_record.tags, 1) IS NULL OR array_length(post_record.tags, 1) = 0 THEN
        issues := array_append(issues, 'Aucun tag - ajoutez au moins 3 tags');
    ELSIF array_length(post_record.tags, 1) < 3 THEN
        warnings := array_append(warnings, 'Peu de tags (' || array_length(post_record.tags, 1) || ') - 3-5 recommandés');
    ELSE
        success := array_append(success, 'Tags appropriés (' || array_length(post_record.tags, 1) || ' tags)');
    END IF;
    
    -- Analyser l'image
    IF post_record.image_url IS NULL OR post_record.image_url = '' THEN
        issues := array_append(issues, 'Image manquante - essentielle pour SEO et partages sociaux');
    ELSE
        success := array_append(success, 'Image mise en avant présente');
    END IF;
    
    -- Analyser le slug
    IF LENGTH(post_record.slug) > 50 THEN
        warnings := array_append(warnings, 'Slug long (> 50 caractères) - privilégiez les slugs courts');
    END IF;
    
    -- Construire le JSON de réponse
    seo_analysis := json_build_object(
        'post_id', post_record.id,
        'title', post_record.title,
        'seo_score', (
            SELECT seo_score FROM blog_posts_seo WHERE id = post_id_param
        ),
        'stats', json_build_object(
            'title_length', LENGTH(post_record.title),
            'description_length', LENGTH(post_record.excerpt),
            'word_count', post_record.word_count,
            'reading_time', post_record.reading_time,
            'tags_count', COALESCE(array_length(post_record.tags, 1), 0),
            'has_image', post_record.image_url IS NOT NULL
        ),
        'analysis', json_build_object(
            'issues', issues,
            'warnings', warnings,
            'success', success
        ),
        'recommendations', ARRAY[
            'Utilisez le mot-clé principal dans les 100 premiers mots',
            'Ajoutez des sous-titres (H2, H3) pour structurer',
            'Incluez des liens internes vers d''autres articles',
            'Optimisez les images (alt text, compression)',
            'Ajoutez un appel à l''action en fin d''article'
        ]
    );
    
    RETURN seo_analysis;
END;
$$ LANGUAGE plpgsql;

-- 9. POLITIQUE RLS (Row Level Security) pour seo_metrics

ALTER TABLE blog_seo_metrics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lecture publique des métriques" ON blog_seo_metrics;
CREATE POLICY "Lecture publique des métriques" ON blog_seo_metrics
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin peut tout modifier" ON blog_seo_metrics;
CREATE POLICY "Admin peut tout modifier" ON blog_seo_metrics
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM admins WHERE admins.id = auth.uid()
        )
    );

-- 10. FONCTION POUR OBTENIR LES SUGGESTIONS DE MOTS-CLÉS

CREATE OR REPLACE FUNCTION suggest_keywords(post_content TEXT, limit_count INTEGER DEFAULT 10)
RETURNS TABLE(keyword TEXT, frequency INTEGER) AS $$
BEGIN
    RETURN QUERY
    WITH words AS (
        SELECT 
            lower(unnest(regexp_split_to_array(post_content, '\s+'))) as word
    ),
    filtered_words AS (
        SELECT word FROM words
        WHERE 
            LENGTH(word) > 4  -- Mots de plus de 4 lettres
            AND word !~ '[0-9]'  -- Pas de nombres
            AND word NOT IN ('avoir', 'être', 'faire', 'dans', 'pour', 'avec', 'cette', 'sont', 'plus', 'peut', 'comme', 'aussi', 'tout', 'mais', 'leur', 'leurs', 'nous', 'vous', 'elle', 'elles', 'cette', 'celui')  -- Mots courants
    )
    SELECT 
        word as keyword,
        COUNT(*)::INTEGER as frequency
    FROM filtered_words
    GROUP BY word
    ORDER BY frequency DESC, word
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- --- 20251005004913_add_admin_system.sql ---
/*
  # Admin System for Blog Management

  1. New Tables
    - `admins`
      - `id` (uuid, primary key)
      - `email` (text, unique)
      - `name` (text)
      - `created_at` (timestamptz)
  
  2. Security
    - Enable RLS on admins table
    - Only authenticated admins can manage content
    - Link admins to auth.users table
  
  3. Functions
    - Helper function to check if user is admin
*/

-- Admins table
CREATE TABLE IF NOT EXISTS admins (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

-- RLS Policies for admins
DROP POLICY IF EXISTS "Admins can view their own data" ON admins;
CREATE POLICY "Admins can view their own data"
  ON admins FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can update their own data" ON admins;
CREATE POLICY "Admins can update their own data"
  ON admins FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Function to check if current user is admin
-- (Preserved canonical public.is_admin() from 20260817_001_auth_and_roles.sql)

-- Update blog_posts policies to use is_admin
DROP POLICY IF EXISTS "Authenticated users can create posts" ON blog_posts;
DROP POLICY IF EXISTS "Authenticated users can update posts" ON blog_posts;
DROP POLICY IF EXISTS "Authenticated users can delete posts" ON blog_posts;

DROP POLICY IF EXISTS "Admins can create posts" ON blog_posts;
CREATE POLICY "Admins can create posts"
  ON blog_posts FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can update posts" ON blog_posts;
CREATE POLICY "Admins can update posts"
  ON blog_posts FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can delete posts" ON blog_posts;
CREATE POLICY "Admins can delete posts"
  ON blog_posts FOR DELETE
  TO authenticated
  USING (is_admin());

-- Update blog_categories policies
DROP POLICY IF EXISTS "Authenticated users can manage categories" ON blog_categories;

DROP POLICY IF EXISTS "Admins can manage categories" ON blog_categories;
CREATE POLICY "Admins can manage categories"
  ON blog_categories FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Update analytics policies
DROP POLICY IF EXISTS "Authenticated users can view analytics" ON site_analytics;

DROP POLICY IF EXISTS "Admins can view analytics" ON site_analytics;
CREATE POLICY "Admins can view analytics"
  ON site_analytics FOR SELECT
  TO authenticated
  USING (is_admin());

-- --- 20260228_create_user_system.sql ---
-- Create users table to store user profiles
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create a trigger function to automatically create a user record on signup
-- (Preserved canonical public.handle_new_user() from 20260817_001_auth_and_roles.sql)

-- Create the trigger
-- (Preserved trg_on_auth_user_created from 20260817_001_auth_and_roles.sql)

-- Create ebooks table
CREATE TABLE IF NOT EXISTS ebooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  description TEXT,
  cover_url TEXT,
  pdf_url TEXT NOT NULL,
  category TEXT,
  price DECIMAL(10, 2) DEFAULT 0,
  likes_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create ebook_likes table
CREATE TABLE IF NOT EXISTS ebook_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ebook_id UUID NOT NULL REFERENCES ebooks(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, ebook_id)
);

-- Create reading_stats table
CREATE TABLE IF NOT EXISTS reading_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  total_pages_read INTEGER DEFAULT 0,
  books_completed INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  last_read_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create leaderboard_monthly table
CREATE TABLE IF NOT EXISTS leaderboard_monthly (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month TEXT NOT NULL, -- Format: YYYY-MM
  books_read INTEGER DEFAULT 0,
  pages_read INTEGER DEFAULT 0,
  badges TEXT[], -- Array of badge names
  rank INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, month)
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE ebooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE ebook_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE reading_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard_monthly ENABLE ROW LEVEL SECURITY;

-- Create policies for users table
DROP POLICY IF EXISTS "Users can read their own data" ON users;
CREATE POLICY "Users can read their own data" ON users FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can create their own profile" ON users;
CREATE POLICY "Users can create their own profile" ON users FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users can update their own data" ON users;
CREATE POLICY "Users can update their own data" ON users FOR UPDATE USING (auth.uid() = id);
DROP POLICY IF EXISTS "Anyone can view profiles" ON users;
CREATE POLICY "Anyone can view profiles" ON users FOR SELECT USING (true);

-- Create policies for ebooks table
DROP POLICY IF EXISTS "Anyone can read ebooks" ON ebooks;
CREATE POLICY "Anyone can read ebooks" ON ebooks FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can create ebooks" ON ebooks;
CREATE POLICY "Users can create ebooks" ON ebooks FOR INSERT WITH CHECK (auth.uid() = author_id);
DROP POLICY IF EXISTS "Authors can update their ebooks" ON ebooks;
CREATE POLICY "Authors can update their ebooks" ON ebooks FOR UPDATE USING (auth.uid() = author_id);

-- Create policies for ebook_likes table
DROP POLICY IF EXISTS "Users can read likes" ON ebook_likes;
CREATE POLICY "Users can read likes" ON ebook_likes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can create likes for themselves" ON ebook_likes;
CREATE POLICY "Users can create likes for themselves" ON ebook_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own likes" ON ebook_likes;
CREATE POLICY "Users can delete their own likes" ON ebook_likes FOR DELETE USING (auth.uid() = user_id);

-- Create policies for reading_stats table
DROP POLICY IF EXISTS "Users can read their own stats" ON reading_stats;
CREATE POLICY "Users can read their own stats" ON reading_stats FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own stats" ON reading_stats;
CREATE POLICY "Users can update their own stats" ON reading_stats FOR UPDATE USING (auth.uid() = user_id);

-- Create policies for leaderboard_monthly table
DROP POLICY IF EXISTS "Anyone can read leaderboard" ON leaderboard_monthly;
CREATE POLICY "Anyone can read leaderboard" ON leaderboard_monthly FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can update their own leaderboard" ON leaderboard_monthly;
CREATE POLICY "Users can update their own leaderboard" ON leaderboard_monthly FOR UPDATE USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ebooks_author_id ON ebooks(author_id);
CREATE INDEX IF NOT EXISTS idx_ebook_likes_user_id ON ebook_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_ebook_likes_ebook_id ON ebook_likes(ebook_id);
CREATE INDEX IF NOT EXISTS idx_reading_stats_user_id ON reading_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_user_id ON leaderboard_monthly(user_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_month ON leaderboard_monthly(month);

-- --- 20260410_create_hero_sections.sql ---
/*
  # Hero Sections Management

  1. New Tables
    - `hero_sections`
      - `id` (uuid, primary key)
      - `page` (text, page name: home, offres, etc.)
      - `title` (text, main title)
      - `subtitle` (text, sub title)
      - `cta_text` (text, button text)
      - `cta_link` (text, button link)
      - `image_url` (text, background image)
      - `is_active` (boolean)
      - `updated_at` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS: Public can read
    - Only admins can update
*/

-- Hero sections table
CREATE TABLE IF NOT EXISTS hero_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page text NOT NULL UNIQUE,
  title text NOT NULL DEFAULT '',
  subtitle text NOT NULL DEFAULT '',
  cta_text text NOT NULL DEFAULT '',
  cta_link text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  is_active boolean DEFAULT true,
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE hero_sections ENABLE ROW LEVEL SECURITY;

-- Public can read hero sections
DROP POLICY IF EXISTS "Public can read hero sections" ON hero_sections;
CREATE POLICY "Public can read hero sections"
  ON hero_sections FOR SELECT
  TO public
  USING (true);

-- Only admins can update
DROP POLICY IF EXISTS "Admins can update hero sections" ON hero_sections;
CREATE POLICY "Admins can update hero sections"
  ON hero_sections FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_hero_sections_page ON hero_sections(page);

-- Seed default hero sections
INSERT INTO hero_sections (page, title, subtitle, cta_text, cta_link)
VALUES 
  ('home', 'MIDEESSI', 'Solutions technologiques pour le Bénin', 'Découvrir', '/offres'),
  ('offres', 'Nos Offres', 'Deux approches pour transformer votre business', 'Voir', '/offres')
ON CONFLICT (page) DO NOTHING;

-- --- 20260410_create_popups.sql ---
/*
  # Pop-ups Management System

  1. New Tables
    - `popups`
      - `id` (uuid, primary key)
      - `title` (text, popup title)
      - `description` (text, popup content)
      - `type` (text: modal, slide-in, banner)
      - `trigger` (text: page_load, exit_intent, scroll, time_delay)
      - `promo_code` (text, code affiché)
      - `discount_percent` (integer, %)
      - `start_date` (date, quand afficher)
      - `end_date` (date, quand arrêter - compte à rebours automatique)
      - `is_active` (boolean)
      - `created_at`, `updated_at` (timestamps)

  2. Security
    - Enable RLS: Public can read active popups
    - Only admins can CRUD

  3. Indexes
    - Fast lookup by is_active
    - Date range queries
*/

-- Popups table
CREATE TABLE IF NOT EXISTS popups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  type text NOT NULL CHECK (type IN ('modal', 'slide-in', 'banner')) DEFAULT 'modal',
  trigger text NOT NULL CHECK (trigger IN ('page_load', 'exit_intent', 'scroll', 'time_delay')) DEFAULT 'page_load',
  pages text[] DEFAULT '{home,offres,learn}',
  image_url text DEFAULT '',
  promo_code text DEFAULT '',
  discount_percent integer DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  cta_link text DEFAULT '',
  cta_text text DEFAULT 'Je profite de cette offre',
  start_date date DEFAULT CURRENT_DATE,
  end_date date,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE popups ENABLE ROW LEVEL SECURITY;

-- Public can read active popups (within date range)
DROP POLICY IF EXISTS "Public can read active popups" ON popups;
CREATE POLICY "Public can read active popups"
  ON popups FOR SELECT
  TO public
  USING (
    is_active = true 
    AND start_date <= CURRENT_DATE 
    AND (end_date IS NULL OR end_date >= CURRENT_DATE)
  );

-- Admins can CRUD all popups
DROP POLICY IF EXISTS "Admins can read all popups" ON popups;
CREATE POLICY "Admins can read all popups"
  ON popups FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Admins can create popups" ON popups;
CREATE POLICY "Admins can create popups"
  ON popups FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Admins can update popups" ON popups;
CREATE POLICY "Admins can update popups"
  ON popups FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Admins can delete popups" ON popups;
CREATE POLICY "Admins can delete popups"
  ON popups FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_popups_active ON popups(is_active);
CREATE INDEX IF NOT EXISTS idx_popups_dates ON popups(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_popups_type ON popups(type);

-- Seed sample popup
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM popups) THEN
    INSERT INTO popups (title, description, type, trigger, pages, image_url, promo_code, discount_percent, cta_link, cta_text, start_date, end_date)
VALUES 
  ('Offre Spéciale Avril', 'Profitez de 25% de réduction sur tous nos services - Nous sommes indépendants et fiers!', 'modal', 'page_load', '{home,offres}', '', 'AVRIL25', 25, '/offres', 'Découvrir les offres', CURRENT_DATE, CURRENT_DATE + INTERVAL '20 days')
ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- --- 20260410_create_promo_codes.sql ---
/*
  # Promo Codes Management System

  1. New Tables
    - `promo_codes`
      - `id` (uuid, primary key)
      - `code` (text unique, code to use)
      - `discount_percent` (integer, reduction %)
      - `applicable_services` (text array, which services)
      - `max_uses` (integer, nil = unlimited)
      - `current_uses` (integer, active count)
      - `start_date` (date)
      - `end_date` (date)
      - `is_active` (boolean)
      - `notes` (text, internal notes)
      - `created_at`, `updated_at` (timestamps)

  2. Security
    - Enable RLS: Public can read active codes
    - Only admins can CRUD

  3. Indexes
    - Fast lookup by code
    - Date ranges
    - Active status
*/

-- Promo codes table
CREATE TABLE IF NOT EXISTS promo_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_percent integer NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
  applicable_services text[] DEFAULT '{vitrine,ecommerce,mobile,webapp,presence}',
  max_uses integer,
  current_uses integer DEFAULT 0,
  start_date date DEFAULT CURRENT_DATE,
  end_date date,
  is_active boolean DEFAULT true,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE promo_codes ENABLE ROW LEVEL SECURITY;

-- Public can read active codes (within date range)
DROP POLICY IF EXISTS "Public can read active promo codes" ON promo_codes;
CREATE POLICY "Public can read active promo codes"
  ON promo_codes FOR SELECT
  TO public
  USING (
    is_active = true 
    AND start_date <= CURRENT_DATE 
    AND (end_date IS NULL OR end_date >= CURRENT_DATE)
    AND (max_uses IS NULL OR current_uses < max_uses)
  );

-- Admins can read all codes
DROP POLICY IF EXISTS "Admins can read all promo codes" ON promo_codes;
CREATE POLICY "Admins can read all promo codes"
  ON promo_codes FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- Admins can create codes
DROP POLICY IF EXISTS "Admins can create promo codes" ON promo_codes;
CREATE POLICY "Admins can create promo codes"
  ON promo_codes FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- Admins can update codes
DROP POLICY IF EXISTS "Admins can update promo codes" ON promo_codes;
CREATE POLICY "Admins can update promo codes"
  ON promo_codes FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- Admins can delete codes
DROP POLICY IF EXISTS "Admins can delete promo codes" ON promo_codes;
CREATE POLICY "Admins can delete promo codes"
  ON promo_codes FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_promo_codes_code ON promo_codes(code);
CREATE INDEX IF NOT EXISTS idx_promo_codes_active ON promo_codes(is_active);
CREATE INDEX IF NOT EXISTS idx_promo_codes_dates ON promo_codes(start_date, end_date);

-- Seed sample promo code (optional, comment out if not needed)
INSERT INTO promo_codes (code, discount_percent, applicable_services, max_uses, start_date, end_date, notes)
VALUES 
  ('AVRIL25', 25, '{vitrine,ecommerce,mobile,webapp,presence}', NULL, CURRENT_DATE, CURRENT_DATE + INTERVAL '20 days', 'Offre Flash Avril 2026')
ON CONFLICT (code) DO NOTHING;

-- --- 20260411_create_hero_slides.sql ---
/*
  # Hero Slides Management
  
  1. New Tables
    - `hero_slides`
      - `id` (uuid, primary key)
      - `page` (text, page name: home, offres, etc.)
      - `badge` (text, category/badge text)
      - `title` (text, main title)
      - `description` (text, main description)
      - `subtitle` (text, secondary description)
      - `image` (text, image URL)
      - `primary_cta_text` (text, primary button text)
      - `primary_cta_link` (text, primary button link)
      - `secondary_cta_text` (text, secondary button text)
      - `secondary_cta_link` (text, secondary button link)
      - `order` (integer, display order)
      - `is_active` (boolean)
      - `updated_at` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS: Public can read
    - Only admins can update
*/

-- Hero slides table
CREATE TABLE IF NOT EXISTS hero_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page text NOT NULL DEFAULT 'home',
  badge text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  subtitle text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  primary_cta_text text NOT NULL DEFAULT '',
  primary_cta_link text NOT NULL DEFAULT '',
  secondary_cta_text text NOT NULL DEFAULT '',
  secondary_cta_link text NOT NULL DEFAULT '',
  "order" integer DEFAULT 0,
  is_active boolean DEFAULT true,
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE hero_slides ENABLE ROW LEVEL SECURITY;

-- Public can read active hero slides
DROP POLICY IF EXISTS "Public can read hero slides" ON hero_slides;
CREATE POLICY "Public can read hero slides"
  ON hero_slides FOR SELECT
  TO public
  USING (is_active = true);

-- Only admins can update
DROP POLICY IF EXISTS "Admins can update hero slides" ON hero_slides;
CREATE POLICY "Admins can update hero slides"
  ON hero_slides FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- Admins can create
DROP POLICY IF EXISTS "Admins can create hero slides" ON hero_slides;
CREATE POLICY "Admins can create hero slides"
  ON hero_slides FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_hero_slides_page ON hero_slides(page);
CREATE INDEX IF NOT EXISTS idx_hero_slides_order ON hero_slides(page, "order");

-- Seed default hero slides for home page
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM hero_slides) THEN
    INSERT INTO hero_slides (page, badge, title, description, subtitle, image, primary_cta_text, primary_cta_link, secondary_cta_text, secondary_cta_link, "order")
VALUES 
  ('home', '100% Béninois', 'Nous sommes indépendants', 'MIDEESSI c''est le mouvement qui dit non à la dépendance technologique. On crée nos solutions, avec nos talents, notre vision.', 'Pas d''importation. Pas de dépendance. Juste de l''innovation qui vient du terrain.', '/hero1.webp', 'MIDEESSI Learn', '/learn', 'Nos projets', '/projects', 0),
  ('home', 'Innovation de terrain', 'Du problème à la solution', 'Chaque trimestre on se jette dans un secteur. On écoute. On observe. On crée. Les solutions MIDEESSI? Elles viennent de la vraie vie.', 'Agriculture, santé, commerce, éducation... On crée où c''est nécessaire.', '/hero2.webp', 'Découvrir nos solutions', '/solutions', 'En savoir plus', '/about', 1),
  ('home', 'Souveraineté technologique', 'Consommons béninois', 'Les talents béninois existent. Les idées béninoises font sens. Les solutions béninoises changeront l''Afrique.', 'C''est notre mission. Bâtir l''indépendance technologique du Bénin, ensemble.', '/hero3.webp', 'Nos offres', '/offres', '', '', 2)
ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- --- 20260412_create_ateliers_system.sql ---
/*
  # Ateliers (Workshops) Management System

  1. New Tables
    - `ateliers`
      - `id` (uuid, primary key)
      - `title` (text, workshop title)
      - `slug` (text, unique identifier for URL)
      - `description` (text, short description)
      - `long_description` (text, detailed description)
      - `category` (text, workshop category)
      - `image` (text, image URL)
      - `date` (date, workshop date)
      - `time` (time, workshop start time)
      - `duration` (integer, duration in minutes)
      - `location` (text, physical or online location)
      - `capacity` (integer, max participants)
      - `registered` (integer, current registrations)
      - `language` (text, workshop language)
      - `level` (text, difficulty level: Débutant, Intermédiaire, Avancé)
      - `instructor_id` (uuid, foreign key to instructors table)
      - `is_online` (boolean)
      - `meet_link` (text, optional video call link)
      - `status` (text: upcoming, ongoing, completed, cancelled)
      - `price` (integer, price in FCFA cents)
      - `tags` (text[], array of tags)
      - `created_at`, `updated_at` (timestamps)

    - `atelier_registrations`
      - `id` (uuid, primary key)
      - `atelier_id` (uuid, foreign key)
      - `user_email` (text, participant email)
      - `first_name` (text)
      - `last_name` (text)
      - `phone` (text)
      - `company` (text)
      - `status` (text: registered, attended, cancelled)
      - `registered_at` (timestamp)
      - `attended_at` (timestamp, nullable)

    - `atelier_instructors`
      - `id` (uuid, primary key)
      - `name` (text)
      - `title` (text)
      - `image` (text)
      - `bio` (text)
      - `created_at`, `updated_at` (timestamps)

    - `atelier_programs`
      - `id` (uuid, primary key)
      - `atelier_id` (uuid, foreign key)
      - `time` (text)
      - `title` (text)
      - `description` (text)
      - `order` (integer)

  2. Security
    - Enable RLS: Public can read published ateliers
    - Authenticated users can register for ateliers
    - Only admins can manage ateliers

  3. Indexes
    - Fast lookup by slug
    - Fast lookup by date and status
    - Fast lookup for registrations by email
*/

-- Atelier Instructors table
CREATE TABLE IF NOT EXISTS atelier_instructors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  title text NOT NULL,
  image text NOT NULL,
  bio text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Ateliers (Workshops) table
CREATE TABLE IF NOT EXISTS ateliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL,
  long_description text NOT NULL,
  category text NOT NULL CHECK (category IN ('technologie', 'business', 'design', 'marketing', 'finance', 'autre')),
  image text NOT NULL,
  date date NOT NULL,
  time time NOT NULL,
  duration integer NOT NULL CHECK (duration > 0),
  location text NOT NULL,
  capacity integer NOT NULL CHECK (capacity > 0),
  registered integer DEFAULT 0 CHECK (registered >= 0),
  language text NOT NULL CHECK (language IN ('Français', 'Anglais', 'Mixte')),
  level text NOT NULL CHECK (level IN ('Débutant', 'Intermédiaire', 'Avancé')),
  instructor_id uuid REFERENCES atelier_instructors(id) ON DELETE SET NULL,
  is_online boolean DEFAULT false,
  meet_link text,
  status text NOT NULL CHECK (status IN ('upcoming', 'ongoing', 'completed', 'cancelled')) DEFAULT 'upcoming',
  price integer NOT NULL DEFAULT 0 CHECK (price >= 0),
  tags text[] DEFAULT '{}',
  objectives text[] DEFAULT '{}',
  prerequisites text[] DEFAULT '{}',
  materials text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Atelier Program (schedule)
CREATE TABLE IF NOT EXISTS atelier_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  atelier_id uuid NOT NULL REFERENCES ateliers(id) ON DELETE CASCADE,
  time text NOT NULL,
  title text NOT NULL,
  description text,
  order_index integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Atelier Registrations
CREATE TABLE IF NOT EXISTS atelier_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  atelier_id uuid NOT NULL REFERENCES ateliers(id) ON DELETE CASCADE,
  user_email text NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  phone text NOT NULL,
  company text,
  status text NOT NULL CHECK (status IN ('registered', 'attended', 'cancelled')) DEFAULT 'registered',
  registered_at timestamptz DEFAULT now(),
  attended_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(atelier_id, user_email)
);

-- Enable RLS
ALTER TABLE atelier_instructors ENABLE ROW LEVEL SECURITY;
ALTER TABLE ateliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE atelier_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE atelier_registrations ENABLE ROW LEVEL SECURITY;

-- RLS policies for atelier_instructors
DROP POLICY IF EXISTS "Public can read instructors" ON atelier_instructors;
CREATE POLICY "Public can read instructors" 
  ON atelier_instructors FOR SELECT 
  USING (true);

-- RLS policies for ateliers
DROP POLICY IF EXISTS "Public can read published ateliers" ON ateliers;
CREATE POLICY "Public can read published ateliers" 
  ON ateliers FOR SELECT 
  USING (status != 'cancelled' OR status IS NOT NULL);

DROP POLICY IF EXISTS "Admins can manage ateliers" ON ateliers;
CREATE POLICY "Admins can manage ateliers"
  ON ateliers FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.admins 
      WHERE id = auth.uid()
    )
  );

-- RLS policies for atelier_programs
DROP POLICY IF EXISTS "Public can read programs for published ateliers" ON atelier_programs;
CREATE POLICY "Public can read programs for published ateliers"
  ON atelier_programs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM ateliers 
      WHERE ateliers.id = atelier_programs.atelier_id 
      AND ateliers.status != 'cancelled'
    )
  );

-- RLS policies for atelier_registrations
DROP POLICY IF EXISTS "Public can register for ateliers" ON atelier_registrations;
CREATE POLICY "Public can register for ateliers"
  ON atelier_registrations FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view their own registrations" ON atelier_registrations;
CREATE POLICY "Users can view their own registrations"
  ON atelier_registrations FOR SELECT
  USING (user_email = auth.jwt()->>'email' OR EXISTS (SELECT 1 FROM public.admins WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Admins can manage all registrations" ON atelier_registrations;
CREATE POLICY "Admins can manage all registrations"
  ON atelier_registrations FOR ALL
  USING (EXISTS (SELECT 1 FROM public.admins WHERE id = auth.uid()));

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_ateliers_slug ON ateliers(slug);
CREATE INDEX IF NOT EXISTS idx_ateliers_date ON ateliers(date);
CREATE INDEX IF NOT EXISTS idx_ateliers_status ON ateliers(status);
CREATE INDEX IF NOT EXISTS idx_ateliers_category ON ateliers(category);
CREATE INDEX IF NOT EXISTS idx_atelier_registrations_email ON atelier_registrations(user_email);
CREATE INDEX IF NOT EXISTS idx_atelier_registrations_atelier ON atelier_registrations(atelier_id);
CREATE INDEX IF NOT EXISTS idx_atelier_programs_atelier ON atelier_programs(atelier_id);

-- Function to update registered count when someone registers
CREATE OR REPLACE FUNCTION update_atelier_registered_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE ateliers SET registered = registered + 1 WHERE id = NEW.atelier_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE ateliers SET registered = registered - 1 WHERE id = OLD.atelier_id AND registered > 0;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update registered count
DROP TRIGGER IF EXISTS trigger_update_atelier_registered ON atelier_registrations;
CREATE TRIGGER trigger_update_atelier_registered
AFTER INSERT OR DELETE ON atelier_registrations
FOR EACH ROW
EXECUTE FUNCTION update_atelier_registered_count();

-- --- 20260414_create_clients_system.sql ---
-- ============================================================================
-- CLIENTS SYSTEM TABLES
-- Created: 2026-04-14
-- ============================================================================

-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- TABLE: clients
-- ============================================================================
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) UNIQUE NOT NULL, -- e.g., "JASI-001"
  nom_marque VARCHAR(255) NOT NULL,
  nom_responsable VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL, -- SHA256 hash of password
  password_temp VARCHAR(255), -- Temporary password for first login (plain text, should be hashed client-side)
  password_changed BOOLEAN DEFAULT false, -- Has client changed their password?
  pack VARCHAR(50) NOT NULL CHECK (pack IN ('kpevi', 'eya', 'jago')),
  numero_contrat VARCHAR(100) NOT NULL,
  date_debut DATE NOT NULL,
  duree_mois INTEGER NOT NULL,
  est_periode_test BOOLEAN DEFAULT false,
  statut VARCHAR(50) DEFAULT 'actif' CHECK (statut IN ('actif', 'inactif', 'suspendu')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- TABLE: client_infos
-- ============================================================================
CREATE TABLE IF NOT EXISTS client_infos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) UNIQUE NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  description_activite TEXT,
  produits_phares TEXT,
  couleurs_marque TEXT,
  lien_logo TEXT,
  ton_souhaite TEXT[] DEFAULT ARRAY[]::TEXT[], -- Array: luxe, accessible, familial, professionnel
  lien_facebook TEXT,
  lien_tiktok TEXT,
  acces_facebook_login VARCHAR(255),
  acces_facebook_password VARCHAR(255), -- Encrypted
  acces_tiktok_login VARCHAR(255),
  acces_tiktok_password VARCHAR(255), -- Encrypted
  acces_facebook_admin_envoye BOOLEAN DEFAULT false,
  promotions_evenements TEXT,
  contact_urgence_nom VARCHAR(255),
  contact_urgence_tel VARCHAR(20),
  soumis_le TIMESTAMP WITH TIME ZONE,
  modifie_le TIMESTAMP WITH TIME ZONE
);

-- ============================================================================
-- TABLE: kpis
-- ============================================================================
CREATE TABLE IF NOT EXISTS kpis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  mois DATE NOT NULL, -- First day of month
  publications_livrees INTEGER DEFAULT 0,
  publications_prevues INTEGER DEFAULT 16,
  taux_engagement FLOAT DEFAULT 0,
  croissance_abonnes INTEGER DEFAULT 0,
  messages_generes INTEGER DEFAULT 0,
  budget_pub_depense INTEGER DEFAULT 0,
  budget_pub_alloue INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(client_id, mois)
);

-- ============================================================================
-- TABLE: calendrier_editorial
-- ============================================================================
CREATE TABLE IF NOT EXISTS calendrier_editorial (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  date_publication DATE NOT NULL,
  plateforme VARCHAR(50) NOT NULL CHECK (plateforme IN ('facebook', 'tiktok')),
  theme TEXT NOT NULL,
  statut VARCHAR(50) DEFAULT 'planifie' CHECK (statut IN ('planifie', 'publie', 'en_attente_validation')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- TABLE: rapports
-- ============================================================================
CREATE TABLE IF NOT EXISTS rapports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  mois DATE NOT NULL,
  titre VARCHAR(255) NOT NULL,
  url_pdf TEXT NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- TABLE: messages
-- ============================================================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  expediteur VARCHAR(50) NOT NULL CHECK (expediteur IN ('client', 'admin')),
  contenu TEXT NOT NULL,
  lu BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_client_id ON clients(client_id);
CREATE INDEX IF NOT EXISTS idx_clients_statut ON clients(statut);
CREATE INDEX IF NOT EXISTS idx_client_infos_client_id ON client_infos(client_id);
CREATE INDEX IF NOT EXISTS idx_kpis_client_id ON kpis(client_id);
CREATE INDEX IF NOT EXISTS idx_kpis_mois ON kpis(mois);
CREATE INDEX IF NOT EXISTS idx_calendrier_client_id ON calendrier_editorial(client_id);
CREATE INDEX IF NOT EXISTS idx_calendrier_date ON calendrier_editorial(date_publication);
CREATE INDEX IF NOT EXISTS idx_rapports_client_id ON rapports(client_id);
CREATE INDEX IF NOT EXISTS idx_rapports_mois ON rapports(mois);
CREATE INDEX IF NOT EXISTS idx_messages_client_id ON messages(client_id);
CREATE INDEX IF NOT EXISTS idx_messages_lu ON messages(lu);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_infos ENABLE ROW LEVEL SECURITY;
ALTER TABLE kpis ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendrier_editorial ENABLE ROW LEVEL SECURITY;
ALTER TABLE rapports ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- CLIENTS TABLE POLICIES
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow admin to insert clients" ON clients;
DROP POLICY IF EXISTS "Allow admin to select clients" ON clients;
DROP POLICY IF EXISTS "Allow admin to update clients" ON clients;
DROP POLICY IF EXISTS "Allow clients to select own record" ON clients;

-- Create new policies
DROP POLICY IF EXISTS "Allow admin to insert clients" ON clients;
CREATE POLICY "Allow admin to insert clients" ON clients
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin to select clients" ON clients;
CREATE POLICY "Allow admin to select clients" ON clients
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow admin to update clients" ON clients;
CREATE POLICY "Allow admin to update clients" ON clients
  FOR UPDATE
  WITH CHECK (true);

-- ============================================================================
-- CLIENT_INFOS TABLE POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Allow admin to insert client infos" ON client_infos;
DROP POLICY IF EXISTS "Allow admin to select client infos" ON client_infos;
DROP POLICY IF EXISTS "Allow admin to update client infos" ON client_infos;

CREATE POLICY "Allow admin to insert client infos" ON client_infos
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin to select client infos" ON client_infos;
CREATE POLICY "Allow admin to select client infos" ON client_infos
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow admin to update client infos" ON client_infos;
CREATE POLICY "Allow admin to update client infos" ON client_infos
  FOR UPDATE
  WITH CHECK (true);

-- ============================================================================
-- KPIS TABLE POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Allow admin to insert kpis" ON kpis;
DROP POLICY IF EXISTS "Allow admin to select kpis" ON kpis;
DROP POLICY IF EXISTS "Allow admin to update kpis" ON kpis;

CREATE POLICY "Allow admin to insert kpis" ON kpis
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin to select kpis" ON kpis;
CREATE POLICY "Allow admin to select kpis" ON kpis
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow admin to update kpis" ON kpis;
CREATE POLICY "Allow admin to update kpis" ON kpis
  FOR UPDATE
  WITH CHECK (true);

-- ============================================================================
-- CALENDRIER_EDITORIAL TABLE POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Allow admin to insert calendar entries" ON calendrier_editorial;
DROP POLICY IF EXISTS "Allow admin to select calendar entries" ON calendrier_editorial;
DROP POLICY IF EXISTS "Allow admin to update calendar entries" ON calendrier_editorial;

CREATE POLICY "Allow admin to insert calendar entries" ON calendrier_editorial
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin to select calendar entries" ON calendrier_editorial;
CREATE POLICY "Allow admin to select calendar entries" ON calendrier_editorial
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow admin to update calendar entries" ON calendrier_editorial;
CREATE POLICY "Allow admin to update calendar entries" ON calendrier_editorial
  FOR UPDATE
  WITH CHECK (true);

-- ============================================================================
-- RAPPORTS TABLE POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Allow admin to insert rapports" ON rapports;
DROP POLICY IF EXISTS "Allow admin to select rapports" ON rapports;
DROP POLICY IF EXISTS "Allow admin to update rapports" ON rapports;

CREATE POLICY "Allow admin to insert rapports" ON rapports
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin to select rapports" ON rapports;
CREATE POLICY "Allow admin to select rapports" ON rapports
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow admin to update rapports" ON rapports;
CREATE POLICY "Allow admin to update rapports" ON rapports
  FOR UPDATE
  WITH CHECK (true);

-- ============================================================================
-- MESSAGES TABLE POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Allow admin to insert messages" ON messages;
DROP POLICY IF EXISTS "Allow admin to select messages" ON messages;
DROP POLICY IF EXISTS "Allow admin to update messages" ON messages;

CREATE POLICY "Allow admin to insert messages" ON messages
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin to select messages" ON messages;
CREATE POLICY "Allow admin to select messages" ON messages
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow admin to update messages" ON messages;
CREATE POLICY "Allow admin to update messages" ON messages
  FOR UPDATE
  WITH CHECK (true);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to generate client_id (JASI-XXX format)
CREATE OR REPLACE FUNCTION generate_client_id() 
RETURNS VARCHAR(20) AS $$
DECLARE
  new_id VARCHAR(20);
  max_num INTEGER;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(client_id, 6) AS INTEGER)), 0) INTO max_num
  FROM clients
  WHERE client_id LIKE 'JASI-%';
  
  new_id := 'JASI-' || LPAD((max_num + 1)::TEXT, 3, '0');
  RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- Function to generate temp password (12 alphanumeric characters)
CREATE OR REPLACE FUNCTION generate_temp_password() 
RETURNS VARCHAR(12) AS $$
BEGIN
  RETURN SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  ) || SUBSTRING(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    FLOOR(RANDOM() * 62)::INTEGER + 1,
    1
  );
END;
$$ LANGUAGE plpgsql;

-- --- 20260414_add_objectives_system.sql ---
-- ============================================================================
-- OBJECTIVES & WEEKLY TARGETS SYSTEM
-- Created: 2026-04-14
-- ============================================================================

-- ============================================================================
-- TABLE: weekly_objectives
-- ============================================================================
CREATE TABLE IF NOT EXISTS weekly_objectives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  target_value INTEGER,
  unit VARCHAR(100), -- ex: "publications", "followers", "engagement_rate", etc
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'achieved', 'failed', 'cancelled')),
  actual_value INTEGER,
  progress_percentage INTEGER DEFAULT 0,
  priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
  category VARCHAR(50), -- ex: "content", "engagement", "growth", "roi"
  validated_by_admin BOOLEAN DEFAULT false,
  validated_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- TABLE: global_objectives
-- ============================================================================
CREATE TABLE IF NOT EXISTS global_objectives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  service_start_date DATE NOT NULL,
  service_end_date DATE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  target_value INTEGER,
  unit VARCHAR(100),
  current_value INTEGER DEFAULT 0,
  progress_percentage INTEGER DEFAULT 0,
  category VARCHAR(50),
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'on_hold')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- TABLE: client_reports
-- ============================================================================
CREATE TABLE IF NOT EXISTS client_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  period_month DATE NOT NULL, -- First day of the month
  title VARCHAR(255) NOT NULL,
  description TEXT,
  metrics_data JSONB, -- Flexible storage for various metrics
  summary TEXT,
  file_url TEXT,
  generated_by_admin VARCHAR(255),
  is_published BOOLEAN DEFAULT false,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(client_id, period_month)
);

-- ============================================================================
-- TABLE: editorial_calendar_items
-- ============================================================================
CREATE TABLE IF NOT EXISTS editorial_calendar_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  date DATE NOT NULL,
  platform VARCHAR(50) NOT NULL CHECK (platform IN ('facebook', 'tiktok', 'instagram', 'linkedin')),
  content_type VARCHAR(100), -- ex: "post", "story", "reel", "video"
  title VARCHAR(255) NOT NULL,
  description TEXT,
  content_brief TEXT,
  status VARCHAR(50) DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'published', 'cancelled', 'postponed')),
  content_url TEXT,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_weekly_objectives_client_id ON weekly_objectives(client_id);
CREATE INDEX IF NOT EXISTS idx_weekly_objectives_week_start ON weekly_objectives(week_start);
CREATE INDEX IF NOT EXISTS idx_weekly_objectives_status ON weekly_objectives(status);
CREATE INDEX IF NOT EXISTS idx_global_objectives_client_id ON global_objectives(client_id);
CREATE INDEX IF NOT EXISTS idx_global_objectives_status ON global_objectives(status);
CREATE INDEX IF NOT EXISTS idx_client_reports_client_id ON client_reports(client_id);
CREATE INDEX IF NOT EXISTS idx_client_reports_period_month ON client_reports(period_month);
CREATE INDEX IF NOT EXISTS idx_editorial_calendar_client_id ON editorial_calendar_items(client_id);
CREATE INDEX IF NOT EXISTS idx_editorial_calendar_date ON editorial_calendar_items(date);
CREATE INDEX IF NOT EXISTS idx_editorial_calendar_platform ON editorial_calendar_items(platform);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Enable RLS on new tables
ALTER TABLE weekly_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE global_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE editorial_calendar_items ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow admin to manage weekly objectives" ON weekly_objectives;
DROP POLICY IF EXISTS "Allow clients to view their weekly objectives" ON weekly_objectives;
DROP POLICY IF EXISTS "Allow admin to manage global objectives" ON global_objectives;
DROP POLICY IF EXISTS "Allow clients to view their global objectives" ON global_objectives;
DROP POLICY IF EXISTS "Allow admin to manage reports" ON client_reports;
DROP POLICY IF EXISTS "Allow clients to view their reports" ON client_reports;
DROP POLICY IF EXISTS "Allow admin to manage editorial calendar" ON editorial_calendar_items;
DROP POLICY IF EXISTS "Allow clients to view their editorial calendar" ON editorial_calendar_items;

-- Weekly Objectives Policies
DROP POLICY IF EXISTS "Allow admin to manage weekly objectives" ON weekly_objectives;
CREATE POLICY "Allow admin to manage weekly objectives" ON weekly_objectives
  FOR ALL WITH CHECK (true);

DROP POLICY IF EXISTS "Allow clients to view their weekly objectives" ON weekly_objectives;
CREATE POLICY "Allow clients to view their weekly objectives" ON weekly_objectives
  FOR SELECT USING (true);

-- Global Objectives Policies
DROP POLICY IF EXISTS "Allow admin to manage global objectives" ON global_objectives;
CREATE POLICY "Allow admin to manage global objectives" ON global_objectives
  FOR ALL WITH CHECK (true);

DROP POLICY IF EXISTS "Allow clients to view their global objectives" ON global_objectives;
CREATE POLICY "Allow clients to view their global objectives" ON global_objectives
  FOR SELECT USING (true);

-- Client Reports Policies
DROP POLICY IF EXISTS "Allow admin to manage reports" ON client_reports;
CREATE POLICY "Allow admin to manage reports" ON client_reports
  FOR ALL WITH CHECK (true);

DROP POLICY IF EXISTS "Allow clients to view their reports" ON client_reports;
CREATE POLICY "Allow clients to view their reports" ON client_reports
  FOR SELECT USING (true);

-- Editorial Calendar Policies
DROP POLICY IF EXISTS "Allow admin to manage editorial calendar" ON editorial_calendar_items;
CREATE POLICY "Allow admin to manage editorial calendar" ON editorial_calendar_items
  FOR ALL WITH CHECK (true);

DROP POLICY IF EXISTS "Allow clients to view their editorial calendar" ON editorial_calendar_items;
CREATE POLICY "Allow clients to view their editorial calendar" ON editorial_calendar_items
  FOR SELECT USING (true);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to calculate progress based on achieved weekly objectives
CREATE OR REPLACE FUNCTION calculate_global_progress(client_id_param VARCHAR(20))
RETURNS VOID AS $$
DECLARE
  global_objs RECORD;
  achieved_count INTEGER;
  total_count INTEGER;
  new_progress INTEGER;
BEGIN
  FOR global_objs IN
    SELECT id, target_value FROM global_objectives 
    WHERE client_id = client_id_param AND status = 'active'
  LOOP
    -- Count achieved weekly objectives for this category
    SELECT 
      COUNT(CASE WHEN status = 'achieved' THEN 1 END) as achieved,
      COUNT(*) as total
    INTO achieved_count, total_count
    FROM weekly_objectives
    WHERE client_id = client_id_param AND status IN ('achieved', 'failed');

    -- Calculate progress percentage
    IF total_count > 0 THEN
      new_progress := (achieved_count * 100) / total_count;
    ELSE
      new_progress := 0;
    END IF;

    -- Update the global objective
    UPDATE global_objectives
    SET progress_percentage = new_progress,
        updated_at = NOW(),
        current_value = CASE 
          WHEN current_value IS NULL THEN 0 
          ELSE current_value + achieved_count 
        END
    WHERE id = global_objs.id;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- --- 20260415_fix_rls_policies.sql ---
-- ============================================================================
-- FIX RLS POLICIES - Fix permissions for clients
-- Created: 2026-04-15
-- Purpose: Allow clients to save their information without destroying existing data
-- ============================================================================

-- ============================================================================
-- CLIENT_INFOS TABLE POLICIES - Fix for upsert operations
-- ============================================================================

-- Drop only the restrictive policies (won't affect data)
DROP POLICY IF EXISTS "Allow admin to insert client infos" ON client_infos;
DROP POLICY IF EXISTS "Allow admin to select client infos" ON client_infos;
DROP POLICY IF EXISTS "Allow admin to update client infos" ON client_infos;

-- Recreate with proper permissions for both clients and admin
DROP POLICY IF EXISTS "Allow all to insert client infos" ON client_infos;
CREATE POLICY "Allow all to insert client infos" ON client_infos
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all to select client infos" ON client_infos;
CREATE POLICY "Allow all to select client infos" ON client_infos
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow all to update client infos" ON client_infos;
CREATE POLICY "Allow all to update client infos" ON client_infos
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Add delete policy for admin if needed
DROP POLICY IF EXISTS "Allow all to delete client infos" ON client_infos;
CREATE POLICY "Allow all to delete client infos" ON client_infos
  FOR DELETE
  USING (true);

-- ============================================================================
-- KPIS TABLE POLICIES - Fix for client operations
-- ============================================================================

DROP POLICY IF EXISTS "Allow admin to insert kpis" ON kpis;
DROP POLICY IF EXISTS "Allow admin to select kpis" ON kpis;
DROP POLICY IF EXISTS "Allow admin to update kpis" ON kpis;

DROP POLICY IF EXISTS "Allow all to insert kpis" ON kpis;
CREATE POLICY "Allow all to insert kpis" ON kpis
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all to select kpis" ON kpis;
CREATE POLICY "Allow all to select kpis" ON kpis
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow all to update kpis" ON kpis;
CREATE POLICY "Allow all to update kpis" ON kpis
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all to delete kpis" ON kpis;
CREATE POLICY "Allow all to delete kpis" ON kpis
  FOR DELETE
  USING (true);

-- ============================================================================
-- CALENDRIER_EDITORIAL TABLE POLICIES - Fix for client operations
-- ============================================================================

DROP POLICY IF EXISTS "Allow admin to insert calendar entries" ON calendrier_editorial;
DROP POLICY IF EXISTS "Allow admin to select calendar entries" ON calendrier_editorial;
DROP POLICY IF EXISTS "Allow admin to update calendar entries" ON calendrier_editorial;

DROP POLICY IF EXISTS "Allow all to insert calendar entries" ON calendrier_editorial;
CREATE POLICY "Allow all to insert calendar entries" ON calendrier_editorial
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all to select calendar entries" ON calendrier_editorial;
CREATE POLICY "Allow all to select calendar entries" ON calendrier_editorial
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow all to update calendar entries" ON calendrier_editorial;
CREATE POLICY "Allow all to update calendar entries" ON calendrier_editorial
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all to delete calendar entries" ON calendrier_editorial;
CREATE POLICY "Allow all to delete calendar entries" ON calendrier_editorial
  FOR DELETE
  USING (true);

-- ============================================================================
-- RAPPORTS TABLE POLICIES - Fix for client operations
-- ============================================================================

DROP POLICY IF EXISTS "Allow admin to insert rapports" ON rapports;
DROP POLICY IF EXISTS "Allow admin to select rapports" ON rapports;
DROP POLICY IF EXISTS "Allow admin to update rapports" ON rapports;

DROP POLICY IF EXISTS "Allow all to insert rapports" ON rapports;
CREATE POLICY "Allow all to insert rapports" ON rapports
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all to select rapports" ON rapports;
CREATE POLICY "Allow all to select rapports" ON rapports
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow all to update rapports" ON rapports;
CREATE POLICY "Allow all to update rapports" ON rapports
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all to delete rapports" ON rapports;
CREATE POLICY "Allow all to delete rapports" ON rapports
  FOR DELETE
  USING (true);

-- ============================================================================
-- MESSAGES TABLE POLICIES - Fix for client operations
-- ============================================================================

DROP POLICY IF EXISTS "Allow admin to insert messages" ON messages;
DROP POLICY IF EXISTS "Allow admin to select messages" ON messages;
DROP POLICY IF EXISTS "Allow admin to update messages" ON messages;

DROP POLICY IF EXISTS "Allow all to insert messages" ON messages;
CREATE POLICY "Allow all to insert messages" ON messages
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all to select messages" ON messages;
CREATE POLICY "Allow all to select messages" ON messages
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow all to update messages" ON messages;
CREATE POLICY "Allow all to update messages" ON messages
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all to delete messages" ON messages;
CREATE POLICY "Allow all to delete messages" ON messages
  FOR DELETE
  USING (true);

-- ============================================================================
-- Note: This migration only modifies RLS policies
-- No data is created, modified, or deleted
-- All existing data in all tables is preserved
-- ============================================================================

-- --- 20260604_add_auth_userid.sql ---
-- Add auth_user_id to clients to link to supabase auth.users when present
ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS auth_user_id UUID;

-- Optional index
CREATE INDEX IF NOT EXISTS idx_clients_auth_user_id ON clients(auth_user_id);

-- --- 20260604_add_sequences_and_ids.sql ---
-- ==========================================================================
-- Sequences table and next_client_id function
-- Created: 2026-06-04
-- Purpose: provide atomic, per-pole client_id generation (PD-/DT-)
-- ==========================================================================

-- Table to keep counters per pole
CREATE TABLE IF NOT EXISTS sequences (
  pole TEXT PRIMARY KEY,
  dernier_num INTEGER DEFAULT 0 NOT NULL
);

-- Initialize rows for known poles (idempotent)
INSERT INTO sequences(pole, dernier_num) VALUES
  ('presence_digitale', 0)
ON CONFLICT (pole) DO NOTHING;

INSERT INTO sequences(pole, dernier_num) VALUES
  ('dev_tech', 0)
ON CONFLICT (pole) DO NOTHING;

-- Function to atomically get next client id for a pole
-- SECURITY DEFINER allows the function to run with elevated privileges (owner permissions)
-- This is necessary for the function to work even when called by the anon key
CREATE OR REPLACE FUNCTION next_client_id(pole_input TEXT)
RETURNS TEXT 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_num INTEGER;
  prefix TEXT;
BEGIN
  WITH upsert AS (
    INSERT INTO sequences(pole, dernier_num)
    VALUES (pole_input, 1)
    ON CONFLICT (pole) DO UPDATE SET dernier_num = sequences.dernier_num + 1
    RETURNING dernier_num
  )
  SELECT dernier_num INTO new_num FROM upsert;

  IF new_num IS NULL THEN
    -- Fallback: select current and increment safely
    UPDATE sequences SET dernier_num = dernier_num + 1 WHERE pole = pole_input RETURNING dernier_num INTO new_num;
  END IF;

  IF pole_input = 'presence_digitale' THEN
    prefix := 'PD-';
  ELSIF pole_input = 'dev_tech' THEN
    prefix := 'DT-';
  ELSE
    RAISE EXCEPTION 'Unknown pole: %', pole_input;
  END IF;

  RETURN prefix || LPAD(new_num::TEXT, 3, '0');
END;
$$ LANGUAGE plpgsql VOLATILE;

-- Safety index
CREATE INDEX IF NOT EXISTS idx_sequences_pole ON sequences(pole);

-- ============================================================================
-- RLS CONFIGURATION FOR SEQUENCES TABLE
-- ============================================================================

-- Enable RLS on sequences table (system table, limited access)
ALTER TABLE sequences ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow public to call next_client_id via RPC" ON sequences;
DROP POLICY IF EXISTS "Allow authenticated users full access" ON sequences;

-- Allow authenticated users and public to read sequences (needed for the RPC function)
DROP POLICY IF EXISTS "Allow authenticated and service role access" ON sequences;
CREATE POLICY "Allow authenticated and service role access" ON sequences
  FOR ALL
  USING (true);

-- Grant execute permission on the function to the anon role (public access)
GRANT EXECUTE ON FUNCTION next_client_id(TEXT) TO anon, authenticated, service_role;

-- --- 20260604_create_livrables_factures.sql ---
-- ============================================================================
-- CREATE TABLES: livrables + factures
-- Created: 2026-06-04
-- ============================================================================

CREATE TABLE IF NOT EXISTS livrables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  titre VARCHAR(255) NOT NULL,
  description TEXT,
  type VARCHAR(50) NOT NULL CHECK (type IN ('link', 'file', 'report')),
  url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS factures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
  periode VARCHAR(100) NOT NULL,
  montant INTEGER NOT NULL,
  statut VARCHAR(50) NOT NULL DEFAULT 'En attente' CHECK (statut IN ('En attente', 'Payée', 'Annulée')),
  emitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_livrables_client_id ON livrables(client_id);
CREATE INDEX IF NOT EXISTS idx_livrables_created_at ON livrables(created_at);
CREATE INDEX IF NOT EXISTS idx_factures_client_id ON factures(client_id);
CREATE INDEX IF NOT EXISTS idx_factures_emitted_at ON factures(emitted_at);

ALTER TABLE livrables ENABLE ROW LEVEL SECURITY;
ALTER TABLE factures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow admin to insert livrables" ON livrables;
DROP POLICY IF EXISTS "Allow admin to select livrables" ON livrables;
DROP POLICY IF EXISTS "Allow admin to update livrables" ON livrables;
DROP POLICY IF EXISTS "Allow admin to delete livrables" ON livrables;

CREATE POLICY "Allow admin to insert livrables" ON livrables FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow admin to select livrables" ON livrables FOR SELECT USING (true);
CREATE POLICY "Allow admin to update livrables" ON livrables FOR UPDATE WITH CHECK (true);
CREATE POLICY "Allow admin to delete livrables" ON livrables FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow admin to insert factures" ON factures;
DROP POLICY IF EXISTS "Allow admin to select factures" ON factures;
DROP POLICY IF EXISTS "Allow admin to update factures" ON factures;
DROP POLICY IF EXISTS "Allow admin to delete factures" ON factures;

CREATE POLICY "Allow admin to insert factures" ON factures FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow admin to select factures" ON factures FOR SELECT USING (true);
CREATE POLICY "Allow admin to update factures" ON factures FOR UPDATE WITH CHECK (true);
CREATE POLICY "Allow admin to delete factures" ON factures FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow client to select own livrables" ON livrables;
CREATE POLICY "Allow client to select own livrables" ON livrables FOR SELECT USING (
  auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM clients WHERE clients.client_id = livrables.client_id AND clients.auth_user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Allow client to select own factures" ON factures;
CREATE POLICY "Allow client to select own factures" ON factures FOR SELECT USING (
  auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM clients WHERE clients.client_id = factures.client_id AND clients.auth_user_id = auth.uid()
  )
);

-- --- 20260604_rls_client_access.sql ---
-- RLS: allow clients (authenticated users) to access their own data

-- clients: allow select where auth.uid() matches auth_user_id
DROP POLICY IF EXISTS "Allow client to select own record" ON clients;
CREATE POLICY "Allow client to select own record" ON clients
  FOR SELECT
  USING (auth.uid() IS NOT NULL AND auth.uid() = auth_user_id);

-- client_infos: allow select/update where clients.client_id matches and auth.uid matches
DROP POLICY IF EXISTS "Allow client to select own infos" ON client_infos;
CREATE POLICY "Allow client to select own infos" ON client_infos
  FOR SELECT
  USING (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM clients WHERE clients.client_id = client_infos.client_id AND clients.auth_user_id = auth.uid()));

DROP POLICY IF EXISTS "Allow client to update own infos" ON client_infos;
CREATE POLICY "Allow client to update own infos" ON client_infos
  FOR UPDATE
  USING (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM clients WHERE clients.client_id = client_infos.client_id AND clients.auth_user_id = auth.uid()))
  WITH CHECK (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM clients WHERE clients.client_id = client_infos.client_id AND clients.auth_user_id = auth.uid()));

-- messages: allow clients to select/insert their own messages
DROP POLICY IF EXISTS "Allow client to select own messages" ON messages;
CREATE POLICY "Allow client to select own messages" ON messages
  FOR SELECT
  USING (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM clients WHERE clients.client_id = messages.client_id AND clients.auth_user_id = auth.uid()));

DROP POLICY IF EXISTS "Allow client to insert messages" ON messages;
CREATE POLICY "Allow client to insert messages" ON messages
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM clients WHERE clients.client_id = messages.client_id AND clients.auth_user_id = auth.uid()));

-- rapports: clients can select their own rapports
DROP POLICY IF EXISTS "Allow client to select own rapports" ON rapports;
CREATE POLICY "Allow client to select own rapports" ON rapports
  FOR SELECT
  USING (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM clients WHERE clients.client_id = rapports.client_id AND clients.auth_user_id = auth.uid()));

-- --- 20260626_add_comments_likes_system.sql ---
-- Create blog_comments table
CREATE TABLE IF NOT EXISTS blog_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create blog_likes table
CREATE TABLE IF NOT EXISTS blog_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(blog_id, user_id)
);

-- Ensure the blog_posts table exists for the blog_id reference pattern
CREATE TABLE IF NOT EXISTS blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT DEFAULT '',
  content TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  author TEXT DEFAULT 'MIDEESSI Team',
  category TEXT DEFAULT 'Général',
  tags TEXT[] DEFAULT '{}',
  is_featured BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT false,
  views INTEGER DEFAULT 0,
  published_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create book_comments table
CREATE TABLE IF NOT EXISTS book_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create book_likes table
CREATE TABLE IF NOT EXISTS book_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(book_id, user_id)
);

-- Enable RLS for new tables
ALTER TABLE blog_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE book_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE book_likes ENABLE ROW LEVEL SECURITY;

-- Policies for blog_comments
DROP POLICY IF EXISTS "Anyone can view blog comments" ON blog_comments;
CREATE POLICY "Anyone can view blog comments"
  ON blog_comments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create blog comments" ON blog_comments;
CREATE POLICY "Authenticated users can create blog comments"
  ON blog_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own blog comments" ON blog_comments;
CREATE POLICY "Users can delete their own blog comments"
  ON blog_comments FOR DELETE
  USING (auth.uid() = user_id);

-- Policies for blog_likes
DROP POLICY IF EXISTS "Anyone can view blog likes" ON blog_likes;
CREATE POLICY "Anyone can view blog likes"
  ON blog_likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create blog likes" ON blog_likes;
CREATE POLICY "Authenticated users can create blog likes"
  ON blog_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own blog likes" ON blog_likes;
CREATE POLICY "Users can delete their own blog likes"
  ON blog_likes FOR DELETE
  USING (auth.uid() = user_id);

-- Policies for book_comments
DROP POLICY IF EXISTS "Anyone can view book comments" ON book_comments;
CREATE POLICY "Anyone can view book comments"
  ON book_comments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create book comments" ON book_comments;
CREATE POLICY "Authenticated users can create book comments"
  ON book_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own book comments" ON book_comments;
CREATE POLICY "Users can delete their own book comments"
  ON book_comments FOR DELETE
  USING (auth.uid() = user_id);

-- Policies for book_likes
DROP POLICY IF EXISTS "Anyone can view book likes" ON book_likes;
CREATE POLICY "Anyone can view book likes"
  ON book_likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create book likes" ON book_likes;
CREATE POLICY "Authenticated users can create book likes"
  ON book_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own book likes" ON book_likes;
CREATE POLICY "Users can delete their own book likes"
  ON book_likes FOR DELETE
  USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_blog_comments_blog_id ON blog_comments(blog_id);
CREATE INDEX IF NOT EXISTS idx_blog_comments_user_id ON blog_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_blog_likes_blog_id ON blog_likes(blog_id);
CREATE INDEX IF NOT EXISTS idx_blog_likes_user_id ON blog_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_book_comments_book_id ON book_comments(book_id);
CREATE INDEX IF NOT EXISTS idx_book_comments_user_id ON book_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_book_likes_book_id ON book_likes(book_id);
CREATE INDEX IF NOT EXISTS idx_book_likes_user_id ON book_likes(user_id);

-- --- 20260630_create_quote_requests.sql ---
-- ============================================================================
-- CREATE TABLE: quote_requests
-- Created: 2026-06-30
-- ============================================================================

CREATE TABLE IF NOT EXISTS quote_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id VARCHAR(20) REFERENCES clients(client_id) ON DELETE SET NULL,
  email VARCHAR(255) NOT NULL,
  nom VARCHAR(255) NOT NULL,
  entreprise VARCHAR(255),
  telephone VARCHAR(50),
  offre_type VARCHAR(50) NOT NULL CHECK (offre_type IN ('presence', 'tech')),
  offre_slug VARCHAR(100),
  offre_nom VARCHAR(255) NOT NULL,
  message TEXT,
  attachment_url TEXT,
  attachment_type VARCHAR(50),
  quote_pdf_url TEXT,
  admin_comment TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'in_review', 'quote_ready', 'confirmed', 'rejected')),
  progress INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_quote_requests_client_id ON quote_requests(client_id);
CREATE INDEX IF NOT EXISTS idx_quote_requests_email ON quote_requests(email);
CREATE INDEX IF NOT EXISTS idx_quote_requests_status ON quote_requests(status);
CREATE INDEX IF NOT EXISTS idx_quote_requests_created_at ON quote_requests(created_at);

-- --- 20260704000000_fix_user_profile_rls.sql ---
-- Fix user profile creation for Supabase auth signups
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
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.users (id, email, username)
  VALUES (
    p_user_id,
    COALESCE(NULLIF(TRIM(p_email), ''), ''),
    COALESCE(NULLIF(TRIM(p_username), ''), 'user')
  )
  ON CONFLICT (id) DO NOTHING;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_user_profile(UUID, TEXT, TEXT) TO authenticated;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'users'
      AND policyname = 'Users can read their own data'
  ) THEN
    DROP POLICY "Users can read their own data" ON public.users;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'users'
      AND policyname = 'Users can create their own profile'
  ) THEN
    DROP POLICY "Users can create their own profile" ON public.users;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'users'
      AND policyname = 'Users can update their own data'
  ) THEN
    DROP POLICY "Users can update their own data" ON public.users;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'users'
      AND policyname = 'Anyone can view profiles'
  ) THEN
    DROP POLICY "Anyone can view profiles" ON public.users;
  END IF;
END $$;

DROP POLICY IF EXISTS "Users can read their own data" ON public.users;
CREATE POLICY "Users can read their own data"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can create their own profile" ON public.users;
CREATE POLICY "Users can create their own profile"
  ON public.users FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own data" ON public.users;
CREATE POLICY "Users can update their own data"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Anyone can view profiles" ON public.users;
CREATE POLICY "Anyone can view profiles"
  ON public.users FOR SELECT
  USING (true);

-- --- 20260704_book_interactions_complete.sql ---
-- =============================================================================
-- MIGRATION: Système complet Livres — Likes, Commentaires, Sauvegardes, Partages
-- Date: 20260704
-- Description:
--   1. Crée les tables manquantes : book_saves, book_shares
--   2. Ajoute les colonnes manquantes sur book_comments (updated_at déjà là)
--   3. Fixe les politiques RLS sur book_comments et book_likes (UPDATE manquant)
--   4. Met en place les politiques RLS pour book_saves et book_shares
--   5. Ajoute les indexes de performance
--   6. Met à jour la contrainte user_id pour garantir la cohérence avec auth.uid()
--   7. Fonction compteur de vues sur les books
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 0. S'assurer que la table books existe (elle est gérée par AdminPdfs)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  description TEXT DEFAULT '',
  price NUMERIC DEFAULT 0,
  author TEXT DEFAULT 'MIDEESSI Team',
  cover_color TEXT DEFAULT 'from-blue-500 to-blue-700',
  cover_image TEXT DEFAULT '',
  back_cover_image TEXT DEFAULT '',
  chapters JSONB DEFAULT '[]'::jsonb,
  article_url TEXT DEFAULT '',
  buy_url TEXT DEFAULT '',
  pdf_url TEXT DEFAULT '',
  week_added TEXT DEFAULT '',
  is_new BOOLEAN DEFAULT true,
  is_bestseller BOOLEAN DEFAULT false,
  rating NUMERIC DEFAULT 4.5,
  students INTEGER DEFAULT 0,
  pages INTEGER DEFAULT 50,
  level TEXT DEFAULT 'Débutant',
  views INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE books ENABLE ROW LEVEL SECURITY;

-- Permettre à tout le monde de lire les livres
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'books' AND policyname = 'Anyone can view books'
  ) THEN
    CREATE POLICY "Anyone can view books" ON books FOR SELECT USING (true);
  END IF;
END $$;

-- Seuls les admins peuvent créer/modifier/supprimer des livres
-- (La gestion se fait via le panel admin avec Supabase Auth)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'books' AND policyname = 'Admins can manage books'
  ) THEN
    CREATE POLICY "Admins can manage books" ON books FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM admins WHERE id = auth.uid()
        )
      );
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. TABLE book_comments — Commentaires et notes sur les livres
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS book_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) >= 3 AND char_length(content) <= 2000),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Contrainte : un utilisateur ne peut laisser qu'un seul commentaire par livre
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'book_comments_book_user_unique'
  ) THEN
    -- (Threaded replies enabled from day 1)
  END IF;
END $$;

ALTER TABLE book_comments ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes politiques si elles existent
DROP POLICY IF EXISTS "Anyone can view book comments" ON book_comments;
DROP POLICY IF EXISTS "Authenticated users can create book comments" ON book_comments;
DROP POLICY IF EXISTS "Users can delete their own book comments" ON book_comments;
DROP POLICY IF EXISTS "Users can update their own book comments" ON book_comments;

-- Recréer les politiques proprement
DROP POLICY IF EXISTS "Anyone can view book comments" ON book_comments;
CREATE POLICY "Anyone can view book comments"
  ON book_comments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create book comments" ON book_comments;
CREATE POLICY "Authenticated users can create book comments"
  ON book_comments FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

DROP POLICY IF EXISTS "Users can update their own book comments" ON book_comments;
CREATE POLICY "Users can update their own book comments"
  ON book_comments FOR UPDATE
  USING (auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

DROP POLICY IF EXISTS "Users can delete their own book comments" ON book_comments;
CREATE POLICY "Users can delete their own book comments"
  ON book_comments FOR DELETE
  USING (auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

-- Trigger pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_book_comment_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_book_comment_updated_at ON book_comments;
CREATE TRIGGER trigger_book_comment_updated_at
  BEFORE UPDATE ON book_comments
  FOR EACH ROW
  EXECUTE FUNCTION update_book_comment_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. TABLE book_likes — Likes sur les livres
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS book_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(book_id, user_id)
);

ALTER TABLE book_likes ENABLE ROW LEVEL SECURITY;

-- Supprimer et recréer les politiques
DROP POLICY IF EXISTS "Anyone can view book likes" ON book_likes;
DROP POLICY IF EXISTS "Authenticated users can create book likes" ON book_likes;
DROP POLICY IF EXISTS "Users can delete their own book likes" ON book_likes;

CREATE POLICY "Anyone can view book likes"
  ON book_likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create book likes" ON book_likes;
CREATE POLICY "Authenticated users can create book likes"
  ON book_likes FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

DROP POLICY IF EXISTS "Users can delete their own book likes" ON book_likes;
CREATE POLICY "Users can delete their own book likes"
  ON book_likes FOR DELETE
  USING (auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. TABLE book_saves — Sauvegardes / Favoris de livres
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS book_saves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(book_id, user_id)
);

ALTER TABLE book_saves ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour book_saves
DROP POLICY IF EXISTS "Users can view their own saves" ON book_saves;
DROP POLICY IF EXISTS "Authenticated users can save books" ON book_saves;
DROP POLICY IF EXISTS "Users can delete their own saves" ON book_saves;

-- Un utilisateur ne voit que ses propres sauvegardes
CREATE POLICY "Users can view their own saves"
  ON book_saves FOR SELECT
  USING (auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

DROP POLICY IF EXISTS "Authenticated users can save books" ON book_saves;
CREATE POLICY "Authenticated users can save books"
  ON book_saves FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

DROP POLICY IF EXISTS "Users can delete their own saves" ON book_saves;
CREATE POLICY "Users can delete their own saves"
  ON book_saves FOR DELETE
  USING (auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. TABLE book_shares — Historique des partages
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS book_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  -- user_id peut être NULL pour les partages anonymes
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  -- Type de partage : 'clipboard', 'native', 'whatsapp', 'twitter', etc.
  share_type TEXT DEFAULT 'clipboard' CHECK (share_type IN ('clipboard', 'native', 'whatsapp', 'twitter', 'facebook', 'email', 'other')),
  -- Timestamp UTC du partage
  shared_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE book_shares ENABLE ROW LEVEL SECURITY;

-- Politiques pour book_shares
DROP POLICY IF EXISTS "Anyone can log a share" ON book_shares;
DROP POLICY IF EXISTS "Admins can view all shares" ON book_shares;
DROP POLICY IF EXISTS "Users can view their own shares" ON book_shares;

-- Tout le monde peut enregistrer un partage (y compris anonyme)
CREATE POLICY "Anyone can log a share"
  ON book_shares FOR INSERT
  WITH CHECK (true);

-- Les utilisateurs connectés voient leur historique de partages
DROP POLICY IF EXISTS "Users can view their own shares" ON book_shares;
CREATE POLICY "Users can view their own shares"
  ON book_shares FOR SELECT
  USING (
    user_id IS NULL -- partages anonymes non visibles
    OR auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1)
  );

-- Les admins voient tout
DROP POLICY IF EXISTS "Admins can view all shares" ON book_shares;
CREATE POLICY "Admins can view all shares"
  ON book_shares FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM admins WHERE id = auth.uid())
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Compteur de vues sur les books (incrémenté à chaque visite de la page)
-- ─────────────────────────────────────────────────────────────────────────────

-- Ajouter la colonne views si elle n'existe pas encore
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'books' AND column_name = 'views'
  ) THEN
    ALTER TABLE books ADD COLUMN views INTEGER DEFAULT 0;
  END IF;
END $$;

-- Ajouter les colonnes manquantes si la table books existait déjà avant cette migration
ALTER TABLE books ADD COLUMN IF NOT EXISTS cover_color TEXT DEFAULT 'from-blue-500 to-blue-700';
ALTER TABLE books ADD COLUMN IF NOT EXISTS cover_image TEXT DEFAULT '';
ALTER TABLE books ADD COLUMN IF NOT EXISTS article_url TEXT DEFAULT '';
ALTER TABLE books ADD COLUMN IF NOT EXISTS buy_url TEXT DEFAULT '';
ALTER TABLE books ADD COLUMN IF NOT EXISTS pdf_url TEXT DEFAULT '';
ALTER TABLE books ADD COLUMN IF NOT EXISTS week_added TEXT DEFAULT '';
ALTER TABLE books ADD COLUMN IF NOT EXISTS is_new BOOLEAN DEFAULT true;
ALTER TABLE books ADD COLUMN IF NOT EXISTS is_bestseller BOOLEAN DEFAULT false;
ALTER TABLE books ADD COLUMN IF NOT EXISTS rating NUMERIC DEFAULT 4.5;
ALTER TABLE books ADD COLUMN IF NOT EXISTS students INTEGER DEFAULT 0;
ALTER TABLE books ADD COLUMN IF NOT EXISTS pages INTEGER DEFAULT 50;
ALTER TABLE books ADD COLUMN IF NOT EXISTS level TEXT DEFAULT 'Débutant';

-- Fonction RPC pour incrémenter les vues de manière sécurisée (pas de RLS bypass nécessaire)
CREATE OR REPLACE FUNCTION increment_book_views(p_book_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE books SET views = COALESCE(views, 0) + 1 WHERE id = p_book_id;
END;
$$;

-- Autoriser tout utilisateur (même anonyme) à appeler cette fonction
REVOKE ALL ON FUNCTION increment_book_views(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION increment_book_views(UUID) TO anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Fonction RPC pour basculer un like (toggle) de manière atomique
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION toggle_book_like(p_book_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_liked BOOLEAN;
  v_count INTEGER;
BEGIN
  -- Récupérer l'ID de l'utilisateur public depuis auth.uid()
  SELECT id INTO v_user_id FROM users WHERE id = auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Non authentifié';
  END IF;

  -- Vérifier si le like existe déjà
  SELECT EXISTS (
    SELECT 1 FROM book_likes
    WHERE book_id = p_book_id AND user_id = v_user_id
  ) INTO v_liked;

  IF v_liked THEN
    -- Supprimer le like
    DELETE FROM book_likes WHERE book_id = p_book_id AND user_id = v_user_id;
    v_liked := false;
  ELSE
    -- Ajouter le like
    INSERT INTO book_likes (book_id, user_id) VALUES (p_book_id, v_user_id)
    ON CONFLICT (book_id, user_id) DO NOTHING;
    v_liked := true;
  END IF;

  -- Compter le nombre de likes
  SELECT COUNT(*) INTO v_count FROM book_likes WHERE book_id = p_book_id;

  RETURN json_build_object('liked', v_liked, 'count', v_count);
END;
$$;

REVOKE ALL ON FUNCTION toggle_book_like(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION toggle_book_like(UUID) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Fonction RPC pour basculer une sauvegarde (toggle) de manière atomique
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION toggle_book_save(p_book_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_saved BOOLEAN;
BEGIN
  SELECT id INTO v_user_id FROM users WHERE id = auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Non authentifié';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM book_saves
    WHERE book_id = p_book_id AND user_id = v_user_id
  ) INTO v_saved;

  IF v_saved THEN
    DELETE FROM book_saves WHERE book_id = p_book_id AND user_id = v_user_id;
    v_saved := false;
  ELSE
    INSERT INTO book_saves (book_id, user_id) VALUES (p_book_id, v_user_id)
    ON CONFLICT (book_id, user_id) DO NOTHING;
    v_saved := true;
  END IF;

  RETURN json_build_object('saved', v_saved);
END;
$$;

REVOKE ALL ON FUNCTION toggle_book_save(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION toggle_book_save(UUID) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. Vue agrégée pour les statistiques d'un livre (utilisée par l'admin & la page détail)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW book_stats AS
SELECT
  b.id AS book_id,
  b.title,
  b.category,
  COALESCE(b.views, 0) AS views,
  COUNT(DISTINCT bl.id) AS likes_count,
  COUNT(DISTINCT bc.id) AS comments_count,
  COUNT(DISTINCT bs.id) AS saves_count,
  COUNT(DISTINCT bsh.id) AS shares_count,
  ROUND(AVG(bc.rating), 1) AS avg_rating
FROM books b
LEFT JOIN book_likes bl ON bl.book_id = b.id
LEFT JOIN book_comments bc ON bc.book_id = b.id
LEFT JOIN book_saves bs ON bs.book_id = b.id
LEFT JOIN book_shares bsh ON bsh.book_id = b.id
GROUP BY b.id, b.title, b.category, b.views;

-- Autoriser la lecture de la vue à tous
GRANT SELECT ON book_stats TO anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. Indexes de performance
-- ─────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_book_comments_book_id    ON book_comments(book_id);
CREATE INDEX IF NOT EXISTS idx_book_comments_user_id    ON book_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_book_comments_created_at ON book_comments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_book_likes_book_id       ON book_likes(book_id);
CREATE INDEX IF NOT EXISTS idx_book_likes_user_id       ON book_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_book_saves_book_id       ON book_saves(book_id);
CREATE INDEX IF NOT EXISTS idx_book_saves_user_id       ON book_saves(user_id);
CREATE INDEX IF NOT EXISTS idx_book_shares_book_id      ON book_shares(book_id);
CREATE INDEX IF NOT EXISTS idx_book_shares_user_id      ON book_shares(user_id);
CREATE INDEX IF NOT EXISTS idx_book_shares_shared_at    ON book_shares(shared_at DESC);
CREATE INDEX IF NOT EXISTS idx_books_category           ON books(category);
CREATE INDEX IF NOT EXISTS idx_books_created_at         ON books(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_books_is_bestseller      ON books(is_bestseller) WHERE is_bestseller = true;

-- --- 20260704_create_dynamic_projects_and_team.sql ---
create extension if not exists "uuid-ossp";

create table if not exists public.dynamic_projects (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  category text not null default 'autre',
  tagline text default '',
  description text default '',
  long_description text default '',
  image_url text default '',
  logo_url text default '',
  website text default '',
  status text default 'En cours',
  launch_date text default '',
  target_audience jsonb default '[]'::jsonb,
  features jsonb default '[]'::jsonb,
  benefits jsonb default '[]'::jsonb,
  technologies jsonb default '[]'::jsonb,
  cta_text text default 'Découvrir',
  cta_url text default '#',
  contact_email text default 'contact@mideessi.com',
  is_published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.dynamic_team_members (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  role text not null,
  short_description text default '',
  full_bio text default '',
  join_date text default '',
  education text default '',
  skills jsonb default '[]'::jsonb,
  specialties jsonb default '[]'::jsonb,
  passions jsonb default '[]'::jsonb,
  image_url text default '',
  location text default '',
  email text default '',
  social_links jsonb default '{}'::jsonb,
  projects jsonb default '[]'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.dynamic_projects enable row level security;
alter table public.dynamic_team_members enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'dynamic_projects'
      and policyname = 'Dynamic projects are viewable by everyone'
  ) then
    create policy "Dynamic projects are viewable by everyone"
      on public.dynamic_projects
      for select
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'dynamic_team_members'
      and policyname = 'Dynamic team members are viewable by everyone'
  ) then
    create policy "Dynamic team members are viewable by everyone"
      on public.dynamic_team_members
      for select
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'dynamic_projects'
      and policyname = 'Dynamic projects can be managed by admins'
  ) then
    create policy "Dynamic projects can be managed by admins"
      on public.dynamic_projects
      for all
      using (auth.role() = 'authenticated')
      with check (auth.role() = 'authenticated');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'dynamic_team_members'
      and policyname = 'Dynamic team members can be managed by admins'
  ) then
    create policy "Dynamic team members can be managed by admins"
      on public.dynamic_team_members
      for all
      using (auth.role() = 'authenticated')
      with check (auth.role() = 'authenticated');
  end if;
end $$;

-- --- 20260704_create_recruitment_offers_and_applications.sql ---
create extension if not exists "uuid-ossp";

create table if not exists public.recruitment_offers (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  role text not null,
  location text default '',
  type text default 'Temps plein',
  description text default '',
  requirements jsonb default '[]'::jsonb,
  apply_link text default '',
  image_url text default '',
  is_published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.recruitment_applications (
  id uuid primary key default uuid_generate_v4(),
  offer_id uuid references public.recruitment_offers(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text default '',
  cv_url text default '',
  portfolio_url text default '',
  cover_letter text default '',
  status text default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.recruitment_offers enable row level security;
alter table public.recruitment_applications enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'recruitment_offers'
      and policyname = 'Recruitment offers are viewable by everyone'
  ) then
    create policy "Recruitment offers are viewable by everyone"
      on public.recruitment_offers
      for select
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'recruitment_applications'
      and policyname = 'Recruitment applications can be inserted by anyone'
  ) then
    create policy "Recruitment applications can be inserted by anyone"
      on public.recruitment_applications
      for insert
      with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'recruitment_applications'
      and policyname = 'Recruitment applications are readable by admins'
  ) then
    create policy "Recruitment applications are readable by admins"
      on public.recruitment_applications
      for select
      using (auth.role() = 'authenticated');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'recruitment_offers'
      and policyname = 'Recruitment offers can be managed by admins'
  ) then
    create policy "Recruitment offers can be managed by admins"
      on public.recruitment_offers
      for all
      using (auth.role() = 'authenticated')
      with check (auth.role() = 'authenticated');
  end if;
end $$;

-- --- 20260704_delete_user_account.sql ---
-- SQL Migration: Add function to delete user accounts
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Deleting from auth.users will automatically cascade to public.users via the FK reference.
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_user_account() TO authenticated;

-- --- 20260704_fix_blog_interactions.sql ---
-- Blog interactions: real likes and comments for published blog posts
CREATE TABLE IF NOT EXISTS blog_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES blog_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blog_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(blog_id, user_id)
);

CREATE TABLE IF NOT EXISTS blog_comment_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES blog_comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(comment_id, user_id)
);

ALTER TABLE blog_comments ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES blog_comments(id) ON DELETE CASCADE;
ALTER TABLE blog_comments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE blog_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_comment_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view blog comments" ON blog_comments;
DROP POLICY IF EXISTS "Authenticated users can create blog comments" ON blog_comments;
DROP POLICY IF EXISTS "Users can delete their own blog comments" ON blog_comments;
DROP POLICY IF EXISTS "Anyone can view blog likes" ON blog_likes;
DROP POLICY IF EXISTS "Authenticated users can create blog likes" ON blog_likes;
DROP POLICY IF EXISTS "Users can delete their own blog likes" ON blog_likes;
DROP POLICY IF EXISTS "Anyone can view blog comment likes" ON blog_comment_likes;
DROP POLICY IF EXISTS "Authenticated users can create blog comment likes" ON blog_comment_likes;
DROP POLICY IF EXISTS "Users can delete their own blog comment likes" ON blog_comment_likes;

DROP POLICY IF EXISTS "Anyone can view blog comments" ON blog_comments;
CREATE POLICY "Anyone can view blog comments"
  ON blog_comments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create blog comments" ON blog_comments;
CREATE POLICY "Authenticated users can create blog comments"
  ON blog_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own blog comments" ON blog_comments;
CREATE POLICY "Users can update their own blog comments"
  ON blog_comments FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own blog comments" ON blog_comments;
CREATE POLICY "Users can delete their own blog comments"
  ON blog_comments FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can view blog likes" ON blog_likes;
CREATE POLICY "Anyone can view blog likes"
  ON blog_likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create blog likes" ON blog_likes;
CREATE POLICY "Authenticated users can create blog likes"
  ON blog_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own blog likes" ON blog_likes;
CREATE POLICY "Users can delete their own blog likes"
  ON blog_likes FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can view blog comment likes" ON blog_comment_likes;
CREATE POLICY "Anyone can view blog comment likes"
  ON blog_comment_likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create blog comment likes" ON blog_comment_likes;
CREATE POLICY "Authenticated users can create blog comment likes"
  ON blog_comment_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own blog comment likes" ON blog_comment_likes;
CREATE POLICY "Users can delete their own blog comment likes"
  ON blog_comment_likes FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_blog_comments_blog_id ON blog_comments(blog_id);
CREATE INDEX IF NOT EXISTS idx_blog_comments_user_id ON blog_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_blog_comments_parent_id ON blog_comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_blog_likes_blog_id ON blog_likes(blog_id);
CREATE INDEX IF NOT EXISTS idx_blog_likes_user_id ON blog_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_blog_comment_likes_comment_id ON blog_comment_likes(comment_id);
CREATE INDEX IF NOT EXISTS idx_blog_comment_likes_user_id ON blog_comment_likes(user_id);

-- --- 20260705_book_progress_and_bookmarks.sql ---
-- =============================================================================
-- MIGRATION: Suivi de progression et marque-pages pour les livres
-- Date: 20260705
-- Description:
--   1. Crée la table book_progress pour sauvegarder l'avancement de la lecture
--   2. Configure les politiques de sécurité RLS (Row Level Security)
--   3. Crée des index de performance pour un chargement rapide
-- =============================================================================

CREATE TABLE IF NOT EXISTS book_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_page_read INTEGER DEFAULT 1 NOT NULL CHECK (last_page_read >= 1),
  progress_percent NUMERIC DEFAULT 0 NOT NULL CHECK (progress_percent >= 0 AND progress_percent <= 100),
  last_read_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  bookmarks JSONB DEFAULT '[]'::jsonb NOT NULL,
  UNIQUE(book_id, user_id)
);

-- RLS
ALTER TABLE book_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own book progress" ON book_progress;

CREATE POLICY "Users can manage their own book progress" ON book_progress
  FOR ALL
  USING (auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1))
  WITH CHECK (auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

-- Indexes de performance
CREATE INDEX IF NOT EXISTS idx_book_progress_user_book ON book_progress(user_id, book_id);
CREATE INDEX IF NOT EXISTS idx_book_progress_last_read ON book_progress(last_read_at DESC);

-- --- 20260705_add_study_notes.sql ---
-- =============================================================================
-- MIGRATION: Notes d'études synchronisées et extension de book_progress
-- Date: 20260705
-- Description:
--   1. Ajoute la colonne study_notes à la table book_progress si non existante
-- =============================================================================

ALTER TABLE book_progress ADD COLUMN IF NOT EXISTS study_notes TEXT DEFAULT '';

-- --- 20260705_create_quizzes_system.sql ---
-- =============================================================================
-- MIGRATION: Système de Quiz Interactifs pour les Livres (Ebooks)
-- Date: 20260705
-- Description:
--   1. Crée les tables book_quizzes, quiz_questions et user_quiz_attempts
--   2. Configure les politiques RLS pour l'accès public/utilisateur
--   3. Index de performance
-- =============================================================================

-- Table des Quiz
CREATE TABLE IF NOT EXISTS book_quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  trigger_page INTEGER NOT NULL CHECK (trigger_page >= 1), -- Page après laquelle le quiz apparaît
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des Questions
CREATE TABLE IF NOT EXISTS quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES book_quizzes(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  options JSONB NOT NULL, -- Tableau d'options ex: ["Option A", "Option B", "Option C"]
  correct_option_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des scores / tentatives utilisateurs
CREATE TABLE IF NOT EXISTS user_quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES book_quizzes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL, -- Nombre de bonnes réponses
  total_questions INTEGER NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, quiz_id)
);

-- Activation RLS
ALTER TABLE book_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_quiz_attempts ENABLE ROW LEVEL SECURITY;

-- Politiques de lecture publique pour les quiz
DROP POLICY IF EXISTS "Anyone can view quizzes" ON book_quizzes;
CREATE POLICY "Anyone can view quizzes" ON book_quizzes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Anyone can view quiz questions" ON quiz_questions;
CREATE POLICY "Anyone can view quiz questions" ON quiz_questions FOR SELECT USING (true);

-- Politiques utilisateur pour les tentatives
DROP POLICY IF EXISTS "Users can manage their attempts" ON user_quiz_attempts;
CREATE POLICY "Users can manage their attempts" ON user_quiz_attempts
  FOR ALL
  USING (auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1))
  WITH CHECK (auth.uid() = (SELECT id FROM users WHERE id = user_id LIMIT 1));

-- Politiques administrateur pour l'édition des quiz
DROP POLICY IF EXISTS "Admins can manage quizzes" ON book_quizzes;
CREATE POLICY "Admins can manage quizzes" ON book_quizzes FOR ALL
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Admins can manage quiz questions" ON quiz_questions;
CREATE POLICY "Admins can manage quiz questions" ON quiz_questions FOR ALL
  USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- Indexation
CREATE INDEX IF NOT EXISTS idx_book_quizzes_book ON book_quizzes(book_id, trigger_page);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz ON quiz_questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user ON user_quiz_attempts(user_id);

-- --- 20260705_profile_privacy.sql ---
-- =============================================================================
-- MIGRATION: Confidentialité de la Bibliothèque & Profil Public
-- Date: 20260705
-- Description:
--   1. Ajoute la colonne is_library_public à la table users
-- =============================================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_library_public BOOLEAN DEFAULT true NOT NULL;

-- --- 20260706_add_book_downloads.sql ---
-- Migration: add downloads counter, book_downloads table, trigger, and RPC

-- Add downloads column to books
ALTER TABLE public.books
ADD COLUMN IF NOT EXISTS downloads bigint DEFAULT 0;

-- Create table to log downloads
CREATE TABLE IF NOT EXISTS public.book_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  user_id uuid NULL,
  ip text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Trigger function to increment books.downloads after insert on book_downloads
CREATE OR REPLACE FUNCTION public._increment_book_downloads_trigger()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.books
  SET downloads = COALESCE(downloads, 0) + 1
  WHERE id = NEW.book_id;
  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS trg_book_downloads_after_insert ON public.book_downloads;
CREATE TRIGGER trg_book_downloads_after_insert
AFTER INSERT ON public.book_downloads
FOR EACH ROW
EXECUTE FUNCTION public._increment_book_downloads_trigger();

-- RPC function to record a download and return the current downloads count
CREATE OR REPLACE FUNCTION public.increment_book_download(p_book_id uuid, p_user_id uuid DEFAULT NULL, p_ip text DEFAULT NULL)
RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE
  v_id uuid;
  v_count bigint;
BEGIN
  INSERT INTO public.book_downloads(book_id, user_id, ip) VALUES (p_book_id, p_user_id, p_ip) RETURNING id INTO v_id;
  SELECT downloads FROM public.books WHERE id = p_book_id INTO v_count;
  RETURN COALESCE(v_count, 0);
END;
$$ SECURITY DEFINER;

-- --- 20260706_create_book_reads_and_leaderboard.sql ---
-- =============================================================================
-- MIGRATION: book_reads + public leaderboard view
-- Date: 20260706
-- Description:
--   1. Create table `book_reads` to store per-visit read events (anonymous or authed)
--   2. Enable RLS and allow inserts from anonymous users for logging reads
--   3. Create view `book_leaderboard` aggregating quiz scores per book (public)
-- =============================================================================

CREATE TABLE IF NOT EXISTS book_reads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  session_key TEXT,
  read_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE book_reads ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert a read (we only log the event)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'book_reads' AND policyname = 'Anyone can log book reads'
  ) THEN
    CREATE POLICY "Anyone can log book reads" ON book_reads FOR INSERT WITH CHECK (true);
  END IF;
END $$;

GRANT SELECT, INSERT ON book_reads TO anon, authenticated;

-- Leaderboard: aggregate quiz attempt scores per book + user info
CREATE OR REPLACE VIEW book_leaderboard AS
SELECT
  q.book_id,
  a.user_id,
  u.username,
  u.avatar_url,
  SUM(a.score) AS total_score,
  SUM(a.total_questions) AS total_questions
FROM user_quiz_attempts a
JOIN book_quizzes q ON q.id = a.quiz_id
JOIN users u ON u.id = a.user_id
GROUP BY q.book_id, a.user_id, u.username, u.avatar_url;

GRANT SELECT ON book_leaderboard TO anon, authenticated;

-- --- 20260707_add_book_progress_completion.sql ---
-- =============================================================================
-- MIGRATION: Marquer un livre comme terminé
-- Date: 20260707
-- Description:
--   1. Ajoute un indicateur explicite de lecture terminée au suivi de progression des livres.
-- =============================================================================

ALTER TABLE book_progress
  ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT FALSE NOT NULL;

COMMENT ON COLUMN book_progress.is_completed IS 'Indique si l’utilisateur a confirmé la lecture complète du livre.';

-- --- 20260708_add_book_comment_replies_and_likes.sql ---
-- Add nested book comment replies and comment likes support

ALTER TABLE book_comments
  ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES book_comments(id) ON DELETE CASCADE;

-- Preserve one top-level review per user/book, allow multiple replies by the same user
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'book_comments_book_user_unique'
  ) THEN
    ALTER TABLE book_comments DROP CONSTRAINT IF EXISTS book_comments_book_user_unique;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_book_comments_unique_root_review
  ON book_comments(book_id, user_id)
  WHERE parent_id IS NULL;

CREATE TABLE IF NOT EXISTS book_comment_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES book_comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(comment_id, user_id)
);

ALTER TABLE book_comment_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view book comment likes" ON book_comment_likes;
DROP POLICY IF EXISTS "Authenticated users can create book comment likes" ON book_comment_likes;
DROP POLICY IF EXISTS "Users can delete their own book comment likes" ON book_comment_likes;

CREATE POLICY "Anyone can view book comment likes"
  ON book_comment_likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create book comment likes" ON book_comment_likes;
CREATE POLICY "Authenticated users can create book comment likes"
  ON book_comment_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own book comment likes" ON book_comment_likes;
CREATE POLICY "Users can delete their own book comment likes"
  ON book_comment_likes FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_book_comments_parent_id ON book_comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_book_comment_likes_comment_id ON book_comment_likes(comment_id);
CREATE INDEX IF NOT EXISTS idx_book_comment_likes_user_id ON book_comment_likes(user_id);

-- >>> supabase/migrations/20260821_004_web_projects_profiles_sync_and_storage.sql <<<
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

-- 8e. Livres : 4e de couverture & sommaire des chapitres (sync 20260822_005)
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS back_cover_image TEXT DEFAULT '';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS chapters JSONB DEFAULT '[]'::jsonb;

-- 8f. Livres : slugs SEO uniques & auto-générés (sync 20260822_006)
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS slug TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS books_slug_unique_idx
  ON public.books (slug)
  WHERE slug IS NOT NULL AND btrim(slug) <> '';

