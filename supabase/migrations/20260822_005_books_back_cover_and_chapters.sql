-- Add back cover image URL and structured chapters summary to books
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS back_cover_image TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS chapters JSONB DEFAULT '[]'::jsonb;
