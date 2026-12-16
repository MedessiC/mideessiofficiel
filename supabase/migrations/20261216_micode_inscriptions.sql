-- Table d'inscriptions MICODE (Cohortes Mobile & Ordi)
-- À exécuter dans Supabase SQL Editor avant d'activer les paiements FeexPay.

CREATE TABLE IF NOT EXISTS public.micode_inscriptions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference         text NOT NULL UNIQUE,
  cohorte           text NOT NULL CHECK (cohorte IN ('mobile', 'ordi')),
  full_name         text NOT NULL,
  phone             text NOT NULL,
  email             text NOT NULL,
  amount            integer NOT NULL DEFAULT 5000 CHECK (amount > 0),
  currency          text NOT NULL DEFAULT 'XOF',
  status            text NOT NULL DEFAULT 'pending_payment'
                    CHECK (status IN ('pending_payment', 'paid', 'failed')),
  provider          text NOT NULL DEFAULT 'feexpay',
  provider_ref      text,
  provider_network  text,
  failure_reason    text,
  paid_at           timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_micode_inscriptions_status
  ON public.micode_inscriptions (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_micode_inscriptions_email
  ON public.micode_inscriptions (email);

-- Sécurité : seul le serveur (service_role) lit et écrit les inscriptions.
ALTER TABLE public.micode_inscriptions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.micode_inscriptions FROM anon, authenticated;
