-- Support 0 FCFA promo redemptions & atomic limited-use book promo codes (e.g. ESSOR max 3 uses)
ALTER TABLE public.book_purchases
  DROP CONSTRAINT IF EXISTS book_purchases_amount_check;

ALTER TABLE public.book_purchases
  ADD CONSTRAINT book_purchases_amount_check CHECK (amount >= 0);

ALTER TABLE public.book_purchases
  ADD COLUMN IF NOT EXISTS promo_code TEXT;

CREATE TABLE IF NOT EXISTS public.book_promo_codes (
  code TEXT PRIMARY KEY,
  book_slug TEXT NULL,
  discount_type TEXT NOT NULL DEFAULT 'free' CHECK (discount_type IN ('free', 'percent', 'fixed')),
  discount_value INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL CHECK (max_uses > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.book_promo_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL REFERENCES public.book_promo_codes(code) ON DELETE CASCADE,
  purchase_reference TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_book_promo_email
  ON public.book_promo_redemptions (code, lower(email));

CREATE UNIQUE INDEX IF NOT EXISTS uq_book_promo_phone
  ON public.book_promo_redemptions (code, phone);

ALTER TABLE public.book_promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_promo_redemptions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.claim_book_promo_code(
  p_code TEXT,
  p_book_slug TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_reference TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_code TEXT := upper(trim(coalesce(p_code, '')));
  v_slug TEXT := lower(trim(coalesce(p_book_slug, '')));
  v_email TEXT := lower(trim(coalesce(p_email, '')));
  v_phone TEXT := regexp_replace(trim(coalesce(p_phone, '')), '\s+', '', 'g');
  v_row public.book_promo_codes%ROWTYPE;
  v_new_used INTEGER;
BEGIN
  IF v_code = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'INVALID_CODE');
  END IF;

  SELECT *
  INTO v_row
  FROM public.book_promo_codes
  WHERE code = v_code
  FOR UPDATE;

  IF NOT FOUND OR NOT v_row.is_active THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'INVALID_CODE');
  END IF;

  IF v_row.book_slug IS NOT NULL AND lower(v_row.book_slug) <> v_slug THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'WRONG_BOOK');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.book_promo_redemptions r
    WHERE r.code = v_code
      AND (lower(r.email) = v_email OR r.phone = v_phone)
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'ALREADY_REDEEMED');
  END IF;

  IF v_row.used_count >= v_row.max_uses THEN
    RETURN jsonb_build_object(
      'ok', false,
      'reason', 'EXHAUSTED',
      'used_count', v_row.used_count,
      'max_uses', v_row.max_uses
    );
  END IF;

  UPDATE public.book_promo_codes
  SET used_count = used_count + 1
  WHERE code = v_code
  RETURNING used_count INTO v_new_used;

  INSERT INTO public.book_promo_redemptions (code, purchase_reference, email, phone)
  VALUES (v_code, p_reference, v_email, v_phone);

  RETURN jsonb_build_object(
    'ok', true,
    'code', v_code,
    'discount_type', v_row.discount_type,
    'discount_value', v_row.discount_value,
    'used_count', v_new_used,
    'max_uses', v_row.max_uses,
    'remaining', GREATEST(v_row.max_uses - v_new_used, 0)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_book_promo_code(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_book_promo_code(TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

INSERT INTO public.book_promo_codes (code, book_slug, discount_type, discount_value, max_uses, used_count, is_active)
VALUES ('ESSOR', 'cybersecurite-les-bases-pour-pratiquer', 'free', 0, 3, 0, true)
ON CONFLICT (code) DO NOTHING;
