-- Track idempotent buyer ebook email delivery and admin sale notification
ALTER TABLE public.book_purchases
  ADD COLUMN IF NOT EXISTS fulfillment_email_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (fulfillment_email_status IN ('pending', 'sending', 'sent', 'failed')),
  ADD COLUMN IF NOT EXISTS fulfillment_email_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_notified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS email_last_error TEXT;
