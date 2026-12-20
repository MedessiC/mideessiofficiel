-- Strengthen per-person deduplication for promo codes (normalize Gmail aliases & last 8 phone digits)
CREATE OR REPLACE FUNCTION public.normalize_promo_email(raw_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_clean TEXT := lower(trim(coalesce(raw_email, '')));
  v_local TEXT;
  v_domain TEXT;
BEGIN
  IF position('@' in v_clean) = 0 THEN
    RETURN v_clean;
  END IF;
  v_local := split_part(v_clean, '@', 1);
  v_domain := split_part(v_clean, '@', 2);
  IF v_domain IN ('gmail.com', 'googlemail.com') THEN
    v_local := replace(split_part(v_local, '+', 1), '.', '');
    v_domain := 'gmail.com';
  ELSE
    v_local := split_part(v_local, '+', 1);
  END IF;
  RETURN v_local || '@' || v_domain;
END;
$$;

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
  v_email TEXT := public.normalize_promo_email(p_email);
  v_phone_digits TEXT := regexp_replace(trim(coalesce(p_phone, '')), '\D', '', 'g');
  v_phone_tail TEXT := right(v_phone_digits, 8);
  v_phone_clean TEXT := regexp_replace(trim(coalesce(p_phone, '')), '\s+', '', 'g');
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
      AND (
        public.normalize_promo_email(r.email) = v_email
        OR (
          length(v_phone_tail) >= 8
          AND right(regexp_replace(r.phone, '\D', '', 'g'), 8) = v_phone_tail
        )
        OR r.phone = v_phone_clean
      )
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
  VALUES (v_code, p_reference, lower(trim(coalesce(p_email, ''))), v_phone_clean);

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
