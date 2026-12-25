-- Support officiel Instagram (@mideessiofficiel_) dans le bot commentaires Meta MIDEESSI

ALTER TABLE public.facebook_bot_settings
  ADD COLUMN IF NOT EXISTS instagram_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ig_account_id text NOT NULL DEFAULT '17841480214394399',
  ADD COLUMN IF NOT EXISTS ig_username text NOT NULL DEFAULT 'mideessiofficiel_';

UPDATE public.facebook_bot_settings
SET
  instagram_enabled = COALESCE(instagram_enabled, true),
  ig_account_id = '17841480214394399',
  ig_username = 'mideessiofficiel_',
  updated_at = now()
WHERE id = 'default';

ALTER TABLE public.facebook_comment_replies
  ADD COLUMN IF NOT EXISTS platform text NOT NULL DEFAULT 'facebook';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'facebook_comment_replies_platform_check'
  ) THEN
    ALTER TABLE public.facebook_comment_replies
      ADD CONSTRAINT facebook_comment_replies_platform_check
      CHECK (platform IN ('facebook', 'instagram'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_fb_comment_replies_platform_created
  ON public.facebook_comment_replies (platform, created_at DESC);
