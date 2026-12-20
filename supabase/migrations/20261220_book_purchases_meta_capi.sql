-- Meta Conversions API (CAPI) attribution & idempotent dispatch tracking for book_purchases
ALTER TABLE public.book_purchases
  ADD COLUMN IF NOT EXISTS meta_fbp TEXT,
  ADD COLUMN IF NOT EXISTS meta_fbc TEXT,
  ADD COLUMN IF NOT EXISTS meta_source_url TEXT,
  ADD COLUMN IF NOT EXISTS meta_client_ip TEXT,
  ADD COLUMN IF NOT EXISTS meta_user_agent TEXT,
  ADD COLUMN IF NOT EXISTS meta_capi_checkout_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS meta_capi_purchase_sent_at TIMESTAMPTZ;
