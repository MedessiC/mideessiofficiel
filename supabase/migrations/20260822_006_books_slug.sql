-- Add SEO slug column to public.books with unique index, backfill, and auto-slug trigger
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS slug TEXT;

CREATE OR REPLACE FUNCTION public.slugify_book_title(raw_text TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(
    NULLIF(
      btrim(
        regexp_replace(
          regexp_replace(
            translate(
              lower(
                replace(replace(replace(replace(COALESCE(raw_text, ''), 'œ', 'oe'), 'Œ', 'oe'), 'æ', 'ae'), 'Æ', 'ae')
              ),
              'àáâãäåçèéêëìíîïñòóôõöøùúûüýÿ',
              'aaaaaaceeeeiiiinoooooouuuuyy'
            ),
            '[^a-z0-9]+', '-', 'g'
          ),
          '-{2,}', '-', 'g'
        ),
        '-'
      ),
      ''
    ),
    'livre'
  );
$$;

CREATE OR REPLACE FUNCTION public.books_ensure_unique_slug()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  base_slug TEXT;
  candidate TEXT;
  suffix INT := 2;
BEGIN
  base_slug := public.slugify_book_title(
    COALESCE(NULLIF(btrim(NEW.slug), ''), NEW.title)
  );
  candidate := base_slug;

  WHILE EXISTS (
    SELECT 1
    FROM public.books b
    WHERE b.slug = candidate
      AND b.id <> NEW.id
  ) LOOP
    candidate := base_slug || '-' || suffix;
    suffix := suffix + 1;
  END LOOP;

  NEW.slug := candidate;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_books_ensure_unique_slug ON public.books;
CREATE TRIGGER trg_books_ensure_unique_slug
  BEFORE INSERT OR UPDATE OF title, slug
  ON public.books
  FOR EACH ROW
  EXECUTE FUNCTION public.books_ensure_unique_slug();

-- Backfill existing rows cleanly without collision
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT id, title
    FROM public.books
    WHERE slug IS NULL OR btrim(slug) = ''
    ORDER BY created_at ASC, id ASC
  LOOP
    UPDATE public.books
    SET slug = public.slugify_book_title(rec.title)
    WHERE id = rec.id;
  END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS books_slug_unique_idx
  ON public.books (slug)
  WHERE slug IS NOT NULL AND btrim(slug) <> '';
