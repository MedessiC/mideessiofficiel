export type AccesHeroSlug = 'vitrine' | 'portfolio' | 'e-commerce' | 'application-web';
export type AccesPackSlug = AccesHeroSlug | 'sur-mesure';
export type AccesPaymentMode = 'installment' | 'cash';

export interface AccesPackDefinition {
  slug: AccesPackSlug;
  heroWord: string;
  pillLabel: string;
  name: string;
  shortDesc: string;
  subtitle: string;
  totalPrice: number;
  upfrontAmount: number;
  monthlyAmount: number;
  installmentsCount: number; // total tranches including 1er versement (3)
  estimatedDays: string;
  shortDays: string;
  exampleDomain: string;
  deliverables: string[];
  installmentSummary: string;
  isCustomBase?: boolean;
}

export interface AccesFeatureAddon {
  id: string;
  label: string;
  shortLabel: string;
  priceDelta: number | null; // null = sur devis
  priceBadge: string;
  includedIn?: AccesPackSlug[];
}

export const ACCES_CONTRACT_VERSION = 'v1.2-2026-12';
export const ACCES_WHATSAPP_NUMBER = '2290190118443';
export const ACCES_WHATSAPP_DISPLAY = '+229 01 90 11 84 43';
export const ACCES_HERO_STARTING_PRICE = '50 000 FCFA';

export const ACCES_PACKS: Record<AccesPackSlug, AccesPackDefinition> = {
  'e-commerce': {
    slug: 'e-commerce',
    heroWord: 'e-commerce',
    pillLabel: 'E-Commerce',
    name: 'Site E-Commerce',
    shortDesc: 'Vendre en ligne & Mobile Money',
    subtitle: 'Boutique complète avec paiement Mobile Money (MTN, Moov, Wave) · Livraison 7 à 10 jours ouvrés.',
    totalPrice: 150000,
    upfrontAmount: 50000,
    monthlyAmount: 50000,
    installmentsCount: 3,
    estimatedDays: '7 à 10 jours ouvrés',
    shortDays: '7–10 j',
    exampleDomain: 'votre-boutique.com',
    installmentSummary: 'Base dès 150 000 FCFA (3 tranches dès 50 000 FCFA) — ajustable selon fonctionnalités',
    deliverables: [
      'Catalogue produits, panier et fiches optimisées mobile',
      'Paiement Mobile Money (MTN, Moov, Wave) & suivi commandes',
      'Bouton WhatsApp direct sur chaque produit',
      'Configuration nom de domaine (.com an 1 inclus) & mise en ligne',
    ],
  },
  portfolio: {
    slug: 'portfolio',
    heroWord: 'portfolio',
    pillLabel: 'Portfolio',
    name: 'Site Portfolio',
    shortDesc: 'Exposer vos réalisations & devis',
    subtitle: 'Mettez en scène vos projets et recevez des demandes de devis · Livraison 3 à 5 jours ouvrés.',
    totalPrice: 125000,
    upfrontAmount: 50000,
    monthlyAmount: 37500,
    installmentsCount: 3,
    estimatedDays: '3 à 5 jours ouvrés',
    shortDays: '3–5 j',
    exampleDomain: 'votre-studio.com',
    installmentSummary: 'Base dès 125 000 FCFA (1er versement dès 50 000 FCFA + 2 × 37 500 FCFA)',
    deliverables: [
      'Galerie de projets avec photos HD & études de cas',
      'Présentation structurée de votre parcours et prestations',
      'Prise de rendez-vous & devis direct sur WhatsApp',
      'Configuration nom de domaine (.com an 1 inclus) & visibilité Google',
    ],
  },
  vitrine: {
    slug: 'vitrine',
    heroWord: 'présentation pro',
    pillLabel: 'Vitrine Pro',
    name: 'Site Vitrine Entreprise',
    shortDesc: 'Présenter votre entreprise (5–7 pages)',
    subtitle: 'Présentez votre société avec sérieux et attirez des clients dès 3 à 5 jours ouvrés.',
    totalPrice: 125000,
    upfrontAmount: 50000,
    monthlyAmount: 37500,
    installmentsCount: 3,
    estimatedDays: '3 à 5 jours ouvrés',
    shortDays: '3–5 j',
    exampleDomain: 'votre-entreprise.com',
    installmentSummary: 'Base dès 125 000 FCFA (1er versement dès 50 000 FCFA + 2 × 37 500 FCFA)',
    deliverables: [
      'Site sur mesure de 5 à 7 pages responsive mobile & ordinateur',
      'Formulaire de devis & redirection directe WhatsApp',
      'Aide à la rédaction des textes via un appel/brief vocal de 15 min',
      'Configuration nom de domaine (.com an 1 inclus) & mise en ligne',
    ],
  },
  'application-web': {
    slug: 'application-web',
    heroWord: 'gestion sur mesure',
    pillLabel: 'App Web',
    name: 'Application Web sur mesure',
    shortDesc: 'Portail client, gestion & tableaux de bord',
    subtitle: 'Plateforme métier sécurisée, gestion de dossiers et automatisations · 14 à 21 jours ouvrés.',
    totalPrice: 250000,
    upfrontAmount: 100000,
    monthlyAmount: 75000,
    installmentsCount: 3,
    estimatedDays: '14 à 21 jours ouvrés',
    shortDays: '14–21 j',
    exampleDomain: 'app.votre-entreprise.com',
    installmentSummary: 'Base dès 250 000 FCFA (1er versement dès 100 000 FCFA + 2 × 75 000 FCFA)',
    deliverables: [
      'Espace client & administration multi-rôles sécurisé',
      'Tableaux de bord temps réel & exports de suivi',
      'Notifications automatisées WhatsApp / email',
      'Déploiement sécurisé & transfert documenté au solde final',
    ],
  },
  'sur-mesure': {
    slug: 'sur-mesure',
    heroWord: 'projet spécifique',
    pillLabel: 'Projet spécifique',
    name: 'Site spécifique / Sur mesure',
    shortDesc: 'Réservation, immobilier, école, marketplace, média…',
    subtitle: 'Architecture dédiée à votre métier (immobilier, hôtel, formation, clinique, marketplace) · Devis confirmé avant démarrage.',
    totalPrice: 250000,
    upfrontAmount: 100000,
    monthlyAmount: 75000,
    installmentsCount: 3,
    estimatedDays: '10 à 30 jours ouvrés selon périmètre',
    shortDays: 'Sur étude',
    exampleDomain: 'votre-plateforme.com',
    installmentSummary: 'Tarif ajusté sur devis écrit selon les fonctionnalités demandées (base dès 250 000 FCFA)',
    deliverables: [
      'Cahier des charges calibré sur votre secteur et vos règles métier',
      'Modules spécifiques (réservation, annonces, inscriptions, espace membres…)',
      'Devis détaillé et échéancier validés par écrit avant tout paiement',
      'Mise en ligne sur votre domaine & transfert complet au solde final',
    ],
    isCustomBase: true,
  },
};

export const ACCES_FEATURE_ADDONS: AccesFeatureAddon[] = [
  {
    id: 'paiement-en-ligne',
    label: 'Paiement en ligne (Mobile Money / Carte bancaire)',
    shortLabel: 'Paiement Mobile Money / Carte',
    priceDelta: 25000,
    priceBadge: '+25 000 FCFA',
    includedIn: ['e-commerce'],
  },
  {
    id: 'reservation-rdv',
    label: 'Système de réservation ou prise de rendez-vous en ligne',
    shortLabel: 'Réservation / Prise de RDV',
    priceDelta: 35000,
    priceBadge: '+35 000 FCFA',
  },
  {
    id: 'multilingue',
    label: 'Site multilingue (Français / Anglais ou autre langue)',
    shortLabel: 'Multilingue (FR / EN)',
    priceDelta: 30000,
    priceBadge: '+30 000 FCFA',
  },
  {
    id: 'espace-membres',
    label: 'Espace client / comptes membres sécurisés',
    shortLabel: 'Espace membres / Comptes',
    priceDelta: 45000,
    priceBadge: '+45 000 FCFA',
    includedIn: ['application-web'],
  },
  {
    id: 'blog-catalogue',
    label: 'Blog, actualités ou catalogue étendu administrable',
    shortLabel: 'Blog / Catalogue étendu',
    priceDelta: 20000,
    priceBadge: '+20 000 FCFA',
  },
  {
    id: 'assistant-ia-whatsapp',
    label: 'Assistant IA / automatisation WhatsApp intégrée',
    shortLabel: 'Assistant IA / WhatsApp',
    priceDelta: 40000,
    priceBadge: '+40 000 FCFA',
  },
  {
    id: 'redaction-identite',
    label: 'Rédaction complète des contenus & identité visuelle',
    shortLabel: 'Rédaction & Identité visuelle',
    priceDelta: 25000,
    priceBadge: '+25 000 FCFA',
  },
  {
    id: 'integration-specifique',
    label: 'Intégration API métier / fonctionnalité spécifique sur mesure',
    shortLabel: 'Fonctionnalité spécifique (sur devis)',
    priceDelta: null,
    priceBadge: 'Sur devis',
  },
];

export const ACCES_HERO_ORDER: AccesHeroSlug[] = [
  'e-commerce',
  'portfolio',
  'vitrine',
  'application-web',
];

export const ACCES_SELECTOR_ORDER: AccesPackSlug[] = [
  'vitrine',
  'portfolio',
  'e-commerce',
  'application-web',
  'sur-mesure',
];

export function resolveAccesPack(slug?: string | null): AccesPackDefinition {
  if (!slug) return ACCES_PACKS['e-commerce'];
  const normalized = slug.toLowerCase().trim();
  if (normalized === 'ecommerce' || normalized === 'e-commerce') return ACCES_PACKS['e-commerce'];
  if (normalized === 'portfolio') return ACCES_PACKS.portfolio;
  if (normalized === 'application-web' || normalized === 'webapp') return ACCES_PACKS['application-web'];
  if (normalized === 'sur-mesure' || normalized === 'specifique' || normalized === 'custom') return ACCES_PACKS['sur-mesure'];
  if (normalized === 'vitrine') return ACCES_PACKS.vitrine;
  return ACCES_PACKS['e-commerce'];
}

export function formatFcfa(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} FCFA`;
}

export function computeAccesSchedule(pack: AccesPackDefinition, mode: AccesPaymentMode) {
  return computeAccesEstimate(pack, mode, [], '');
}

export function computeAccesEstimate(
  pack: AccesPackDefinition,
  mode: AccesPaymentMode,
  selectedFeatureIds: string[] = [],
  customSiteType = '',
) {
  const validSet = new Set(selectedFeatureIds);
  const selectedAddons = ACCES_FEATURE_ADDONS.filter((addon) => validSet.has(addon.id));

  let addonsTotal = 0;
  let hasOnQuoteAddon = false;

  for (const addon of selectedAddons) {
    const alreadyIncluded = addon.includedIn?.includes(pack.slug) ?? false;
    if (alreadyIncluded) continue;
    if (addon.priceDelta === null) {
      hasOnQuoteAddon = true;
    } else {
      addonsTotal += addon.priceDelta;
    }
  }

  const total = pack.totalPrice + addonsTotal;
  const hasCustomType = Boolean(customSiteType.trim()) || Boolean(pack.isCustomBase);
  const isVariableQuote = Boolean(pack.isCustomBase || hasOnQuoteAddon || hasCustomType || selectedAddons.length > 0);

  let upfront = pack.upfrontAmount;
  let monthly = pack.monthlyAmount;
  let remainingTranches = pack.installmentsCount - 1;

  if (mode === 'cash') {
    upfront = total;
    monthly = 0;
    remainingTranches = 0;
  } else if (addonsTotal > 0) {
    // 1er versement ajusté proprement (~40% arrondi aux 5 000 FCFA) + 2 tranches égales sur le solde
    upfront = Math.max(pack.upfrontAmount, Math.round((total * 0.4) / 5000) * 5000);
    monthly = Math.round((total - upfront) / 2);
    remainingTranches = 2;
  }

  const prefix = pack.isCustomBase || hasOnQuoteAddon ? 'À partir de ' : addonsTotal > 0 ? 'Estimation : ' : 'À partir de ';

  return {
    baseTotal: pack.totalPrice,
    addonsTotal,
    total,
    upfront,
    monthly,
    remainingTranches,
    selectedAddons,
    hasOnQuoteAddon,
    isVariableQuote,
    pricePrefix: prefix,
    label:
      mode === 'cash'
        ? `${prefix}${formatFcfa(total)} (comptant)`
        : `${prefix}${formatFcfa(upfront)} au démarrage · Total indicatif ${formatFcfa(total)}`,
  };
}

export function buildWhatsAppAccesUrl(message: string): string {
  return `https://wa.me/${ACCES_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export interface ContractArticle {
  number: string;
  title: string;
  paragraphs: string[];
}

export function buildAccesContractArticles(
  pack: AccesPackDefinition,
  mode: AccesPaymentMode,
  clientLabel?: string,
  desiredDomain?: string,
  selectedFeatureIds: string[] = [],
  customSiteType?: string,
): ContractArticle[] {
  const est = computeAccesEstimate(pack, mode, selectedFeatureIds, customSiteType ?? '');
  const clientText = clientLabel?.trim() || 'Le Client (identifié lors de la validation du dossier)';
  const domainText = desiredDomain?.trim() || 'à confirmer lors du brief de démarrage';
  const specificTypeText = customSiteType?.trim();
  const addonsSummary =
    est.selectedAddons.length > 0
      ? ` Options / fonctionnalités souhaitées : ${est.selectedAddons.map((a) => a.shortLabel).join(', ')}.`
      : '';
  const solutionDescription = specificTypeText
    ? `${pack.name} — Type spécifique précisé : ${specificTypeText}`
    : pack.name;

  return [
    {
      number: 'Article 1',
      title: 'Objet du contrat, périmètre et qualification juridique',
      paragraphs: [
        `Le présent contrat est conclu entre MIDEESSI TECH S.A.R.L. (Capital social : 3 000 000 FCFA, RCCM RB/COT/26 B 43411, IFU 3202688549855, siège social : Îlot 1953, Parcelle O, Zogbo, 9e arrondissement, Cotonou, République du Bénin, représentée par son Gérant Vivotin Medessi COOVI) et ${clientText}.`,
        `MIDEESSI TECH S.A.R.L. s’engage à concevoir, développer et mettre en ligne la solution choisie : ${solutionDescription} (nom de domaine souhaité : ${domainText}), dans un délai indicatif de ${pack.estimatedDays} à compter de la réunion des conditions de démarrage prévues à l’Article 3.${addonsSummary}`,
        'Qualification juridique : le présent engagement constitue une prestation de services numériques (contrat d’entreprise) à paiement fractionné en trois (3) tranches commerciales, à tarif forfaitaire ferme identique au règlement comptant, consenti directement par MIDEESSI TECH S.A.R.L. dans l’exercice normal de son activité conformément au droit commercial OHADA (AUDCG) et aux dérogations de la réglementation bancaire UMOA.',
      ],
    },
    {
      number: 'Article 2',
      title: 'Tarif indicatif, variation selon fonctionnalités et échéancier',
      paragraphs: [
        mode === 'cash'
          ? `Pour le périmètre sélectionné, le tarif de référence est estimé à ${est.pricePrefix.toLowerCase()}${formatFcfa(est.total)}, réglable en un paiement intégral unique avant mise en production.`
          : `Pour le périmètre sélectionné, le tarif de référence est estimé à ${est.pricePrefix.toLowerCase()}${formatFcfa(est.total)}, réparti en ${pack.installmentsCount} tranches : un premier versement estimé à ${formatFcfa(est.upfront)} au démarrage, suivi de ${est.remainingTranches} mensualités de ${formatFcfa(est.monthly)} payables tous les 30 jours calendaires.`,
        'Clause de variation selon fonctionnalités : les tarifs affichés correspondent au périmètre standard de chaque catégorie. Lorsque le projet comporte des fonctionnalités additionnelles, des intégrations particulières ou relève d’un type de site spécifique (ex. réservation, portail immobilier, école, marketplace, espace membres complexe), le montant final et le délai peuvent varier en fonction de la complexité technique réelle.',
        'Dans tous les cas, MIDEESSI TECH S.A.R.L. confirme par écrit le montant définitif arrêté (et le détail des 3 tranches) avant tout encaissement du premier versement. Aucun paiement n’est exigé et aucune production ne démarre sans l’accord écrit du Client sur le montant final. La configuration initiale et le nom de domaine (.com an 1) sont inclus ; l’extension .bj ou toute évolution demandée ultérieurement fait l’objet d’un avenant accepté par écrit.',
      ],
    },
    {
      number: 'Article 3',
      title: 'Conditions obligatoires de démarrage et révisions',
      paragraphs: [
        'La création et la mise en ligne ne démarrent qu’après la réunion effective de quatre éléments : (1) acceptation et signature du présent contrat, (2) transmission d’une photo nette (JPG, PNG ou WebP) d’une pièce d’identité en cours de validité (CIP, CNI ou Passeport) marquée automatiquement du filigrane APDP, (3) validation écrite du montant définitif et encaissement effectif du premier versement, et (4) validation du brief fonctionnel (activité, contacts, logo ou échange vocal de 15 minutes).',
        'Avant ouverture publique, MIDEESSI TECH S.A.R.L. soumet un lien privé d’aperçu au Client. Deux (2) séries de retouches mineures (textes, couleurs, visuels) sont incluses dans le périmètre validé. Le Client dispose de cinq (5) jours ouvrés pour formuler ses observations.',
      ],
    },
    {
      number: 'Article 4',
      title: 'Exploitation immédiate et réserve de propriété technique',
      paragraphs: [
        'Dès la validation de l’aperçu et la mise en ligne, le Client exploite librement et publiquement son site web pour son activité commerciale ou professionnelle.',
        'Toutefois, conformément aux articles 72 à 78 de l’Acte uniforme OHADA portant organisation des sûretés (AUS) et à l’Annexe VII de l’Accord de Bangui (OAPI), jusqu’au paiement intégral du montant définitif convenu, MIDEESSI TECH S.A.R.L. conserve la propriété et l’administration technique exclusive du code source, de l’hébergement, des bases de données serveur et du transfert du nom de domaine.',
        'Le transfert définitif et intégral de l’ensemble des accès techniques, du code source et du nom de domaine au Client intervient sous cinq (5) jours ouvrés après encaissement confirmé de la dernière mensualité.',
      ],
    },
    {
      number: 'Article 5',
      title: 'Retard de paiement, suspension et annulation',
      paragraphs: [
        'En cas de non-paiement d’une mensualité à la date d’échéance prévue, MIDEESSI TECH S.A.R.L. adresse une relance écrite (WhatsApp et/ou email). À défaut de régularisation sous sept (7) jours calendaires, MIDEESSI TECH S.A.R.L. se réserve le droit de suspendre temporairement l’accès public au site web jusqu’à régularisation complète.',
        'Durant cette suspension, les données et fichiers du site sont conservés sans suppression pendant trente (30) jours calendaires. En cas d’annulation à l’initiative du Client après démarrage de la production, les versements déjà encaissés restent définitivement acquis à MIDEESSI TECH S.A.R.L. au titre du travail déjà réalisé.',
      ],
    },
    {
      number: 'Article 6',
      title: 'Protection des données personnelles (Livre V, Loi n° 2017-20 — APDP Bénin)',
      paragraphs: [
        'Conformément au Livre V de la Loi n° 2017-20 portant Code du Numérique en République du Bénin, les informations d’identité et la photo de la pièce d’identité transmises par le Client (marquée automatiquement du filigrane d’usage exclusif MIDEESSI ACCÈS, stockée dans un coffre privé chiffré et consultée uniquement par URL signée temporaire de 60 secondes avec journal d’audit) sont traitées exclusivement par MIDEESSI TECH S.A.R.L. pour l’identification du cocontractant, l’exécution du contrat, la facturation et le suivi des échéances.',
        'La copie de la pièce d’identité est supprimée définitivement au plus tard six (6) mois après le règlement intégral du contrat (ou sous 30 jours pour un dossier abandonné sans démarrage). Les contrats et factures comptables sont archivés selon les délais légaux en vigueur (5 à 10 ans).',
        'Conformément aux articles 437 et suivants du Code du Numérique, le Client dispose des droits d’accès, de rectification, de suppression, d’opposition et d’oubli numérique en écrivant à contact@mideessi.com (réponse sous 30 jours calendaires) et peut saisir l’APDP Bénin (https://apdp.bj).',
      ],
    },
    {
      number: 'Article 7',
      title: 'Preuve électronique (Livre II, Loi n° 2017-20), droit applicable et litiges',
      paragraphs: [
        'Conformément au Livre II de la Loi n° 2017-20 portant Code du Numérique en République du Bénin (articles 284 à 286 relatifs à la signature électronique et articles 299 à 300 relatifs à l’horodatage électronique) ainsi qu’à l’article 5 de l’AUDCG OHADA, le Client reconnaît expressément que son authentification sur mideessi.com, ses cases cochées, sa signature électronique, l’horodatage serveur UTC, son adresse IP et l’empreinte cryptographique SHA-256 valent signature originale et font pleine foi entre les Parties, au même titre que les échanges sur les adresses email et numéros WhatsApp officiels déclarés.',
        'Le présent contrat est régi par le droit en vigueur en République du Bénin et les Actes uniformes OHADA. Tout différend fera l’objet d’une tentative de règlement amiable préalable de quinze (15) jours avant saisine du Tribunal de Commerce de Cotonou (pour les litiges commerciaux) ou des juridictions compétentes de Cotonou.',
      ],
    },
  ];
}

export function buildGeneralAccesContractArticles(): ContractArticle[] {
  return [
    {
      number: 'Article 1',
      title: 'Objet du contrat, parties engagées et qualification juridique',
      paragraphs: [
        'Le présent contrat est conclu entre MIDEESSI TECH S.A.R.L. (Capital social : 3 000 000 FCFA, RCCM RB/COT/26 B 43411, IFU 3202688549855, siège social : Îlot 1953, Parcelle O, Zogbo, 9e arrondissement, Cotonou, République du Bénin, représentée par son Gérant Vivotin Medessi COOVI) et le Client identifié lors de la validation de son dossier sur mideessi.com.',
        'MIDEESSI TECH S.A.R.L. s’engage à concevoir, développer et mettre en ligne la solution web définie au dossier du Client (site vitrine, portfolio, boutique e-commerce, application web ou projet spécifique), dans le délai indicatif confirmé lors du démarrage.',
        'Qualification juridique : le présent engagement constitue une prestation de services numériques (contrat d’entreprise) à paiement fractionné en trois (3) tranches commerciales, à tarif forfaitaire ferme identique au règlement comptant, consenti directement par MIDEESSI TECH S.A.R.L. dans l’exercice normal de son activité conformément au droit commercial OHADA (AUDCG) et aux dérogations de la réglementation bancaire UMOA.',
      ],
    },
    {
      number: 'Article 2',
      title: 'Tarification, variation selon fonctionnalités et échéancier en 3 tranches',
      paragraphs: [
        'À titre de référence pour les périmètres standards : Site Vitrine ou Portfolio à partir de 125 000 FCFA (1er versement dès 50 000 FCFA + 2 mensualités dès 37 500 FCFA) ; Site E-Commerce à partir de 150 000 FCFA (3 versements dès 50 000 FCFA) ; Application Web ou Projet spécifique à partir de 250 000 FCFA (1er versement dès 100 000 FCFA + 2 mensualités dès 75 000 FCFA).',
        'Clause de variation selon fonctionnalités : le montant final et le délai peuvent varier selon les fonctionnalités souhaitées, les intégrations techniques ou le type de site spécifique demandé par le Client.',
        'Dans tous les cas, MIDEESSI TECH S.A.R.L. confirme par écrit le montant définitif arrêté et le détail des trois (3) tranches avant tout encaissement du premier versement. Aucun paiement n’est exigé et aucune production ne démarre sans l’accord écrit du Client sur ce montant final. Les deux mensualités restantes sont payables tous les trente (30) jours calendaires.',
        'La configuration initiale et le nom de domaine (.com 1re année) sont inclus ; l’extension .bj ou toute évolution ultérieure hors périmètre validé fait l’objet d’un avenant écrit.',
      ],
    },
    {
      number: 'Article 3',
      title: 'Conditions de démarrage et révisions incluses',
      paragraphs: [
        'La production ne démarre qu’après réunion effective de quatre éléments : (1) acceptation et signature électronique du présent contrat, (2) transmission d’une photo nette (JPG, PNG ou WebP) d’une pièce d’identité en cours de validité (CIP, CNI ou Passeport) marquée automatiquement du filigrane APDP, (3) accord écrit sur le montant définitif et encaissement du 1er versement, et (4) validation du brief de base (textes, logo ou échange vocal de 15 minutes).',
        'Un lien privé d’aperçu est transmis avant mise en ligne publique. Deux (2) séries de retouches mineures sont incluses. Le Client dispose de cinq (5) jours ouvrés pour formuler ses retours.',
      ],
    },
    {
      number: 'Article 4',
      title: 'Exploitation immédiate et réserve de propriété technique',
      paragraphs: [
        'Dès validation de l’aperçu et mise en ligne, le Client exploite publiquement son site web pour son activité commerciale ou professionnelle.',
        'Conformément aux articles 72 à 78 de l’Acte uniforme OHADA portant organisation des sûretés (AUS) et à l’Annexe VII de l’Accord de Bangui (OAPI), jusqu’au règlement intégral du prix convenu, MIDEESSI TECH S.A.R.L. conserve la propriété et l’administration technique exclusive du code source, de l’hébergement, des bases de données serveur et du transfert du nom de domaine.',
        'Le transfert définitif et intégral de l’ensemble des accès techniques, du code source et du nom de domaine intervient sous cinq (5) jours ouvrés après encaissement confirmé de la dernière mensualité.',
      ],
    },
    {
      number: 'Article 5',
      title: 'Retard de paiement, suspension et annulation',
      paragraphs: [
        'En cas de retard sur une échéance, MIDEESSI TECH S.A.R.L. adresse une relance écrite (WhatsApp et/ou email). À défaut de régularisation sous sept (7) jours calendaires, l’accès public au site peut être temporairement suspendu jusqu’au règlement.',
        'Durant cette suspension, l’ensemble des fichiers et données est conservé sans suppression pendant trente (30) jours calendaires. En cas d’annulation à l’initiative du Client après démarrage de la production, les sommes déjà versées restent acquises à MIDEESSI TECH S.A.R.L. au titre du travail réalisé.',
      ],
    },
    {
      number: 'Article 6',
      title: 'Protection des données personnelles (Livre V, Loi n° 2017-20 — APDP Bénin)',
      paragraphs: [
        'Conformément au Livre V de la Loi n° 2017-20 portant Code du Numérique en République du Bénin, les données d’identité et la photo de pièce d’identité (marquée automatiquement du filigrane d’usage exclusif MIDEESSI ACCÈS, stockée dans un coffre privé chiffré et consultée uniquement par URL signée temporaire de 60 secondes journalisée) sont traitées uniquement pour l’identification du cocontractant, l’exécution du contrat, la facturation et le suivi des échéances.',
        'La copie de la pièce d’identité est supprimée définitivement au plus tard six (6) mois après le règlement intégral du contrat (ou sous 30 jours pour un dossier abandonné sans démarrage). Le Client peut exercer ses droits d’accès, rectification, suppression et opposition auprès de contact@mideessi.com (réponse sous 30 jours calendaires) ou saisir l’APDP Bénin (https://apdp.bj).',
      ],
    },
    {
      number: 'Article 7',
      title: 'Preuve électronique (Livre II, Loi n° 2017-20), droit applicable et règlement des litiges',
      paragraphs: [
        'Conformément au Livre II de la Loi n° 2017-20 portant Code du Numérique en République du Bénin (articles 284 à 286 relatifs à la signature électronique et articles 299 à 300 relatifs à l’horodatage électronique) et à l’article 5 de l’AUDCG OHADA, l’authentification sur mideessi.com, l’acceptation horodatée, les cases cochées, la signature électronique et l’empreinte cryptographique SHA-256 valent engagement contractuel original et font pleine foi entre les Parties.',
        'Le présent contrat est régi par le droit béninois et les Actes uniformes OHADA. Tout différend fera l’objet d’une tentative de règlement amiable de quinze (15) jours avant saisine du Tribunal de Commerce de Cotonou (pour les litiges commerciaux) ou des juridictions compétentes de Cotonou.',
      ],
    },
  ];
}

export function buildCanonicalContractText(
  pack: AccesPackDefinition,
  mode: AccesPaymentMode,
  clientLabel?: string,
  desiredDomain?: string,
  selectedFeatureIds: string[] = [],
  customSiteType?: string,
): string {
  const est = computeAccesEstimate(pack, mode, selectedFeatureIds, customSiteType ?? '');
  const articles = buildAccesContractArticles(pack, mode, clientLabel, desiredDomain, selectedFeatureIds, customSiteType);
  return [
    `CONTRAT MIDEESSI ACCÈS (${ACCES_CONTRACT_VERSION})`,
    `Prestation : ${pack.name}${customSiteType?.trim() ? ` (${customSiteType.trim()})` : ''} | Mode : ${mode} | Estimation : ${formatFcfa(est.total)}${est.isVariableQuote ? ' (ajustable selon fonctionnalités)' : ''}`,
    ...articles.map((a) => `${a.number} — ${a.title}\n${a.paragraphs.join('\n')}`),
  ].join('\n\n');
}
