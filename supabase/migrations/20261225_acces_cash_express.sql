-- Séparation parcours Comptant (rapide, sans compte obligatoire ni pièce KYC)
-- et parcours MIDEESSI ACCÈS (échelonné en 3 tranches, compte + contrat + KYC APDP).

alter table public.acces_dossiers
  alter column user_id drop not null;

alter table public.acces_dossiers
  drop constraint if exists acces_dossiers_installment_requires_user;

alter table public.acces_dossiers
  add constraint acces_dossiers_installment_requires_user
  check (payment_mode = 'cash' or user_id is not null);

alter table public.acces_dossiers
  drop constraint if exists acces_dossiers_status_check;

alter table public.acces_dossiers
  add constraint acces_dossiers_status_check
  check (status in (
    'commande_comptant',
    'attente_piece',
    'soumis_attente_paiement',
    'premier_versement_recu',
    'en_production',
    'apercu_envoye',
    'en_ligne',
    'solde_complet',
    'suspendu',
    'annule'
  ));
