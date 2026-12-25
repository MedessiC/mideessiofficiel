import { ACCES_WHATSAPP_DISPLAY, type AccesPackSlug, buildWhatsAppAccesUrl } from './accesOffer';

export type LocalSeoPageSlug =
  | 'creation-site-web-cotonou'
  | 'site-ecommerce-mobile-money-benin'
  | 'application-web-benin'
  | 'prix-site-web-benin'
  | 'formation-developpement-web-cotonou-benin'
  | 'agence-web-cotonou-benin';

export interface LocalSeoHighlight {
  label: string;
  value: string;
  note: string;
}

export interface LocalSeoDeliverable {
  title: string;
  detail: string;
}

export interface LocalSeoPaymentOption {
  badge: string;
  title: string;
  priceHeadline: string;
  scheduleLine: string;
  identityRule: string;
  bullets: string[];
  ctaLabel: string;
  ctaTo: string;
  highlighted?: boolean;
}

export interface LocalSeoSectorCase {
  sector: string;
  locationExample: string;
  need: string;
  solution: string;
  outcome: string;
}

export interface LocalSeoProcessStep {
  step: string;
  title: string;
  duration: string;
  description: string;
}

export interface LocalSeoFaqItem {
  question: string;
  answer: string;
}

export interface LocalSeoRelatedLink {
  to: string;
  title: string;
  description: string;
  tag: string;
}

export interface LocalSeoPageConfig {
  slug: LocalSeoPageSlug;
  path: string;
  packSlug: AccesPackSlug;
  packName: string;
  startingPriceNumber: number;
  breadcrumbLabel: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  eyebrow: string;
  heroTitle: string;
  heroAccent: string;
  heroSubtitle: string;
  whatsappHeroMessage: string;
  whatsappMidMessage: string;
  whatsappBottomMessage: string;
  contractHref: string;
  highlights: LocalSeoHighlight[];
  deliverablesTitle: string;
  deliverablesSubtitle: string;
  deliverables: LocalSeoDeliverable[];
  pricingTitle: string;
  pricingSubtitle: string;
  paymentOptions: LocalSeoPaymentOption[];
  sectorsTitle: string;
  sectorsSubtitle: string;
  sectors: LocalSeoSectorCase[];
  localCoverageTitle: string;
  localCoverageIntro: string;
  coveredZones: string[];
  processTitle: string;
  processSteps: LocalSeoProcessStep[];
  faqTitle: string;
  faqSubtitle: string;
  faqs: LocalSeoFaqItem[];
  relatedLinks: LocalSeoRelatedLink[];
  bottomCtaTitle: string;
  bottomCtaSubtitle: string;
  serviceTypeSchema: string;
  serviceOfferDescription: string;
}

export const MIDEESSI_COMPANY_PROOF = {
  legalName: 'MIDEESSI TECH S.A.R.L.',
  capital: '3 000 000 FCFA',
  rccm: 'RB/COT/26 B 43411',
  ifu: '3202688549855',
  addressShort: 'Îlot 1953, Parcelle O, Zogbo, 9e arrondissement, Cotonou, Bénin',
  manager: 'Vivotin Medessi COOVI',
  whatsappDisplay: ACCES_WHATSAPP_DISPLAY,
  phoneDisplay: '+229 01 64 40 96 91',
  email: 'contact@mideessi.com',
  billingNote: 'Facturation normalisée e-MECeF (DGI Bénin) & conformité APDP (Loi n° 2017-20)',
};

export const LOCAL_SEO_PAGES: Record<LocalSeoPageSlug, LocalSeoPageConfig> = {
  'creation-site-web-cotonou': {
    slug: 'creation-site-web-cotonou',
    path: '/creation-site-web-cotonou',
    packSlug: 'vitrine',
    packName: 'Site Vitrine Entreprise Cotonou',
    startingPriceNumber: 125000,
    breadcrumbLabel: 'Création de site web à Cotonou',
    seoTitle: 'Création site web Cotonou dès 125 000 FCFA | MIDEESSI',
    seoDescription:
      'Création de site web professionnel à Cotonou & au Bénin dès 125 000 FCFA. Livraison 3 à 5 jours ouvrés, paiement comptant ou fractionné en 3 tranches MIDEESSI ACCÈS.',
    seoKeywords: [
      'création site web cotonou',
      'agence web cotonou bénin',
      'création site internet bénin',
      'site vitrine pme cotonou',
      'prix site web bénin fcfa',
      'site web abomey-calavi porto-novo parakou',
      'MIDEESSI ACCÈS',
    ],
    eyebrow: 'Agence Web · Cotonou & Bénin',
    heroTitle: 'Création de site web à Cotonou & au Bénin',
    heroAccent: 'dès 125 000 FCFA, livré en 3 à 5 jours ouvrés.',
    heroSubtitle:
      'Un site vitrine professionnel pensé pour les PME, cabinets et commerces de Cotonou, Abomey-Calavi, Porto-Novo et Parakou : rapide en 4G, orienté conversion WhatsApp, avec choix libre entre Paiement Comptant Express ou paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS.',
    whatsappHeroMessage:
      'Bonjour MIDEESSI, je souhaite créer un site web professionnel à Cotonou / au Bénin (base 125 000 FCFA). Pouvez-vous me présenter les étapes ?',
    whatsappMidMessage:
      'Bonjour MIDEESSI, je compare le paiement comptant et MIDEESSI ACCÈS (3 tranches dès 50 000 FCFA) pour mon site vitrine au Bénin.',
    whatsappBottomMessage:
      'Bonjour MIDEESSI, je veux lancer mon site web professionnel cette semaine (brief vocal de 15 min). Quels sont vos créneaux ?',
    contractHref: '/acces/contrat?pack=vitrine',
    highlights: [
      {
        label: 'Tarif transparent',
        value: 'Dès 125 000 FCFA',
        note: 'Ou 1er versement dès 50 000 FCFA via MIDEESSI ACCÈS (3 tranches)',
      },
      {
        label: 'Délai maîtrisé',
        value: '3 à 5 jours ouvrés',
        note: 'Aperçu privé validé avant mise en ligne sur votre domaine',
      },
      {
        label: 'Structure enregistrée',
        value: 'S.A.R.L. à Zogbo',
        note: 'Contrat écrit, facture normalisée e-MECeF & support WhatsApp local',
      },
    ],
    deliverablesTitle: 'Ce que comprend votre site web professionnel',
    deliverablesSubtitle:
      'Conçu depuis Cotonou pour charger vite sur smartphone Android/4G et transformer vos visiteurs Google ou Facebook en contacts WhatsApp qualifiés.',
    deliverables: [
      {
        title: '5 à 7 pages sur mesure & mobile-first',
        detail:
          'Accueil, À propos, Services détaillés, Réalisations/Galerie, Contact avec carte de localisation Cotonou/Bénin et Mentions légales. Lisible parfaitement sur téléphone comme sur ordinateur.',
      },
      {
        title: 'Conversion WhatsApp & demande de devis en 1 clic',
        detail:
          'Boutons WhatsApp pré-remplis avec le service consulté, appel direct et formulaire court optimisé pour les prospects pressés de Ganhi, Calavi ou de la diaspora.',
      },
      {
        title: 'Nom de domaine .com (année 1) & HTTPS inclus',
        detail:
          'Réservation et configuration technique de votre domaine professionnel (votre-entreprise.com), certificat SSL sécurisé et accompagnement possible sur une extension .bj.',
      },
      {
        title: 'SEO local Google Bénin & structure propre',
        detail:
          'Balises titres, métadonnées géolocalisées (Cotonou, Calavi, Bénin), vitesse optimisée et cohérence avec votre fiche Google Business Profile pour ressortir sur les recherches locales.',
      },
      {
        title: 'Brief vocal de 15 minutes suffisant',
        detail:
          'Vous n’avez pas encore vos textes rédigés ? Un échange vocal WhatsApp ou un rendez-vous au bureau de Zogbo suffit à structurer un contenu clair et crédible pour votre métier.',
      },
      {
        title: 'Aperçu privé + 2 séries de retouches incluses',
        detail:
          'Avant l’ouverture au public, vous testez votre site sur un lien privé. Deux séries d’ajustements (textes, visuels, couleurs) sont comprises avant publication officielle.',
      },
    ],
    pricingTitle: 'Deux façons claires de régler votre site web',
    pricingSubtitle:
      'Le tarif forfaitaire de base est identique dans les deux cas. Vous choisissez librement la modalité la plus adaptée à la trésorerie de votre entreprise.',
    paymentOptions: [
      {
        badge: 'Option 01 · Comptant Express',
        title: 'Paiement Comptant Express',
        priceHeadline: 'Dès 125 000 FCFA',
        scheduleLine: 'Règlement direct (intégral ou 50 % au démarrage / 50 % avant mise en ligne)',
        identityRule: 'Zéro pièce d’identité demandée',
        bullets: [
          'Démarrage express après validation du brief et du devis écrit',
          'Transfert immédiat de 100 % des accès administrateur dès le solde final',
          'Règlement par MTN MoMo, Moov Money, Wave, Celtiis Cash, virement ou espèces au siège',
          'Facture normalisée e-MECeF émise par MIDEESSI TECH S.A.R.L.',
        ],
        ctaLabel: 'Choisir le comptant',
        ctaTo: '/acces/contrat?pack=vitrine&mode=cash',
      },
      {
        badge: 'Option 02 · MIDEESSI ACCÈS',
        title: 'Paiement fractionné en 3 tranches',
        priceHeadline: '1er versement dès 50 000 FCFA',
        scheduleLine: '50 000 FCFA au démarrage + 2 tranches de 37 500 FCFA tous les 30 jours (total base 125 000 FCFA)',
        identityRule: 'Contrat écrit de prestation de services + pièce filigranée APDP (purgée ≤ 6 mois après solde)',
        bullets: [
          'Mise en ligne immédiate après validation de votre aperçu privé (vous recevez vos clients pendant l’échelonnement)',
          'Tarif forfaitaire ferme validé par écrit avant tout premier versement',
          'Contrat électronique en 7 articles horodaté (SHA-256) + réserve de propriété technique jusqu’au solde',
          'Transfert intégral du code source et du nom de domaine sous 5 jours ouvrés après la 3e tranche',
        ],
        ctaLabel: 'Voir le contrat ACCÈS',
        ctaTo: '/acces/contrat?pack=vitrine&mode=installment',
        highlighted: true,
      },
    ],
    sectorsTitle: 'Exemples de sites vitrines conçus pour le marché béninois',
    sectorsSubtitle:
      'Chaque secteur a ses codes de confiance à Cotonou et dans l’UEMOA. Nous adaptons la structure de vos pages à la façon dont vos clients vous choisissent réellement.',
    sectors: [
      {
        sector: 'Cabinets & Professions libérales',
        locationExample: 'Ganhi · Haie Vive · Cadjèhoun',
        need: 'Inspirer confiance aux entreprises locales, ONG et partenaires internationaux avant le premier rendez-vous.',
        solution: 'Présentation des domaines d’expertise (avocat, notaire, expert-comptable, clinique, bureau d’études), profil de l’équipe et prise de RDV.',
        outcome: 'Crédibilité institutionnelle immédiate lors des appels d’offres et vérifications Google.',
      },
      {
        sector: 'PME, BTP, Transit & Immobilier',
        locationExample: 'Akpakpa · Zone Portuaire · Fidjrossè',
        need: 'Montrer des chantiers, agréments ou biens disponibles sans envoyer 20 photos en vrac sur WhatsApp.',
        solution: 'Catalogue de réalisations structuré, fiches services téléchargeables et demande de devis qualifiée.',
        outcome: 'Moins d’échanges improductifs et une image structurée face aux clients grands comptes ou diaspora.',
      },
      {
        sector: 'Commerces, Restaurants, Hôtels & Salons',
        locationExample: 'Cotonou · Abomey-Calavi · Ouidah',
        need: 'Être trouvé sur Google Maps et permettre aux clients de consulter carte, tarifs et localisation en 10 secondes.',
        solution: 'Site léger mobile-first, menu ou grille tarifaire claire, itinéraire Google Maps et réservation WhatsApp 1 clic.',
        outcome: 'Conversion directe du trafic local et des visiteurs de passage sans dépendre uniquement des algorithmes sociaux.',
      },
      {
        sector: 'Écoles privées, Centres de formation & ONG',
        locationExample: 'Abomey-Calavi · Porto-Novo · Parakou',
        need: 'Informer les parents, étudiants ou bailleurs sur les filières, pièces à fournir, calendrier et rapports d’impact.',
        solution: 'Espace programmes clair, formulaires de pré-inscription et page transparence institutionnelle.',
        outcome: 'Inscriptions mieux préparées et crédibilité renforcée auprès des partenaires techniques et financiers.',
      },
    ],
    localCoverageTitle: 'Accompagnement de proximité à Cotonou et partout au Bénin',
    localCoverageIntro:
      'Notre bureau est basé à Zogbo (9e arrondissement de Cotonou). Nous travaillons en rendez-vous physique dans le Grand Nokoué et 100 % à distance sur WhatsApp/visio pour les autres villes du Bénin et la diaspora.',
    coveredZones: [
      'Cotonou (Zogbo, Ganhi, Haie Vive, Akpakpa, Fidjrossè, Cadjèhoun, Kouhounou)',
      'Abomey-Calavi (Godomey, Calavi-Centre, Akassato, Togba)',
      'Porto-Novo & Sèmè-Kpodji',
      'Ouidah & Allada',
      'Parakou, Bohicon & Abomey',
      'Entrepreneurs de la diaspora béninoise (France, Belgique, Canada, USA)',
    ],
    processTitle: 'Comment nous livrons votre site en 3 à 5 jours ouvrés',
    processSteps: [
      {
        step: '01',
        title: 'Échange WhatsApp & cadrage clair',
        duration: '15 min',
        description:
          'Vous nous expliquez votre activité en message vocal ou écrit sur +229 90 11 84 43. Nous confirmons par écrit le périmètre exact et le montant ferme (comptant ou 3 tranches MIDEESSI ACCÈS).',
      },
      {
        step: '02',
        title: 'Validation & démarrage atelier',
        duration: 'Jour 1',
        description:
          'En comptant, aucune pièce d’identité n’est demandée. En MIDEESSI ACCÈS, vous signez le contrat en ligne en 3 minutes et déposez votre pièce filigranée APDP avant le 1er versement.',
      },
      {
        step: '03',
        title: 'Aperçu privé & ajustements',
        duration: 'Jours 2 à 4',
        description:
          'Nous construisons votre site, optimisons les textes et le rendu mobile 4G, puis vous envoyons un lien privé d’aperçu avec 2 séries de retouches incluses.',
      },
      {
        step: '04',
        title: 'Mise en ligne sur votre domaine',
        duration: 'Jour 3 à 5',
        description:
          'Dès votre feu vert, votre site est publié sur votre nom de domaine avec suivi d’utilisation. Maintenance optionnelle disponible dès 15 000 FCFA/mois.',
      },
    ],
    faqTitle: 'Questions fréquentes — Création de site web à Cotonou',
    faqSubtitle: 'Réponses directes sur les tarifs en FCFA, les délais, le contrat et la propriété.',
    faqs: [
      {
        question: 'Quel est le prix réel d’un site web professionnel à Cotonou ?',
        answer:
          'Chez MIDEESSI TECH S.A.R.L., un site vitrine entreprise (5 à 7 pages sur mesure, mobile-first, domaine .com année 1 inclus) démarre à 125 000 FCFA. Si vous ajoutez des modules spécifiques (réservation en ligne, multilingue FR/EN, espace membres, blog administrable), le montant définitif ajusté est confirmé par écrit avant tout premier paiement.',
      },
      {
        question: 'Quelle est la différence entre le Paiement Comptant Express et MIDEESSI ACCÈS ?',
        answer:
          'Le tarif de base est identique. En Paiement Comptant Express, aucune pièce d’identité n’est demandée et vous réglez directement la prestation. Avec MIDEESSI ACCÈS, vous bénéficiez d’un paiement fractionné en 3 tranches encadré par contrat écrit de prestation de services (dès 50 000 FCFA au démarrage + 2 × 37 500 FCFA tous les 30 jours) avec mise en ligne immédiate après validation de l’aperçu.',
      },
      {
        question: 'Proposez-vous des noms de domaine en .com ou en .bj ?',
        answer:
          'Le nom de domaine en .com (1re année) est inclus dans le forfait de base. Si votre organisation souhaite une extension nationale .bj (très appréciée des institutions, cabinets et entreprises locales), nous gérons également l’enregistrement et la configuration technique sur devis complémentaire transparent.',
      },
      {
        question: 'Je n’ai ni textes rédigés ni photos professionnelles : puis-je quand même démarrer ?',
        answer:
          'Oui. Un brief vocal de 15 minutes sur WhatsApp (ou un passage à notre bureau de Zogbo) nous permet de structurer vos textes commerciaux de base et de sélectionner une direction visuelle sobre adaptée à votre secteur. Une option rédaction complète + identité visuelle (+25 000 FCFA) est aussi disponible si besoin.',
      },
      {
        question: 'Suis-je propriétaire de mon site web et de mon nom de domaine ?',
        answer:
          'Oui. En paiement comptant, 100 % des accès (code source, hébergement, nom de domaine) vous appartiennent dès le règlement final. En paiement fractionné MIDEESSI ACCÈS, MIDEESSI TECH S.A.R.L. conserve la réserve de propriété technique pendant l’échelonnement, puis transfère intégralement tous les accès sous 5 jours ouvrés après la 3e tranche.',
      },
      {
        question: 'Que se passe-t-il après la livraison si je veux modifier des textes ou sécuriser le site ?',
        answer:
          'Vous pouvez gérer votre site en autonomie ou souscrire à un forfait Maintenance, Hébergement & Support mensuel sans obligation cachée : Essentiel (15 000 FCFA/mois), Business (25 000 FCFA/mois) ou Croissance (45 000 FCFA/mois) incluant mises à jour, sauvegardes et support WhatsApp.',
      },
    ],
    relatedLinks: [
      {
        to: '/prix-site-web-benin',
        title: 'Prix d’un site web au Bénin en 2026',
        description: 'Grille tarifaire complète en FCFA : vitrine 125 000 F, e-commerce 150 000 F, app web dès 250 000 F et maintenance.',
        tag: 'Guide tarifs 2026',
      },
      {
        to: '/agence-web-cotonou-benin',
        title: 'Agence Web & Studio Logiciel à Cotonou',
        description: 'Découvrez MIDEESSI TECH S.A.R.L. à Zogbo : sites web, Mobile Money, applications métier, essor.bj et MICODÉ.',
        tag: 'S.A.R.L. · Cotonou',
      },
      {
        to: '/site-ecommerce-mobile-money-benin',
        title: 'Site E-Commerce Mobile Money au Bénin',
        description: 'Vendez en ligne avec MTN MoMo, Moov Money, Wave, frais de livraison par quartier et commande WhatsApp.',
        tag: 'Dès 150 000 FCFA · 7–10 j',
      },
    ],
    bottomCtaTitle: 'Donnez à votre entreprise une vitrine fiable à Cotonou',
    bottomCtaSubtitle:
      'Expliquez votre activité en 2 minutes sur WhatsApp (+229 90 11 84 43) ou consultez directement les conditions contractuelles sur notre espace dédié.',
    serviceTypeSchema: 'Création de site web professionnel à Cotonou et au Bénin',
    serviceOfferDescription:
      'Création de site vitrine professionnel sur mesure (5 à 7 pages, responsive mobile 4G, nom de domaine .com année 1 inclus, livraison 3 à 5 jours ouvrés), payable comptant ou via le paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS.',
  },

  'site-ecommerce-mobile-money-benin': {
    slug: 'site-ecommerce-mobile-money-benin',
    path: '/site-ecommerce-mobile-money-benin',
    packSlug: 'e-commerce',
    packName: 'Site E-Commerce Mobile Money Bénin',
    startingPriceNumber: 150000,
    breadcrumbLabel: 'Site E-Commerce Mobile Money au Bénin',
    seoTitle: 'Site E-Commerce Mobile Money Bénin (MoMo, Wave) | MIDEESSI',
    seoDescription:
      'Création de site E-Commerce au Bénin avec MTN MoMo, Moov Money & Wave (FedaPay/Kkiapay), livraison par quartier et commande WhatsApp 1 clic. Dès 150 000 FCFA.',
    seoKeywords: [
      'site e-commerce mobile money bénin',
      'boutique en ligne cotonou mtn momo',
      'intégration fedapay kkiapay bénin',
      'créer boutique en ligne bénin fcfa',
      'e-commerce moov money wave bénin',
      'site de vente en ligne cotonou calavi',
      'MIDEESSI ACCÈS e-commerce',
    ],
    eyebrow: 'E-Commerce · Mobile Money Bénin',
    heroTitle: 'Site E-Commerce Mobile Money au Bénin',
    heroAccent: 'MTN MoMo, Moov Money & Wave intégrés dès 150 000 FCFA.',
    heroSubtitle:
      'Transformez vos ventes Facebook et WhatsApp en une vraie boutique en ligne ouverte 24h/24 pour vos clients de Cotonou, Abomey-Calavi, Porto-Novo et de la diaspora : paiement FedaPay / Kkiapay, livraison par quartier, commande WhatsApp en 1 clic et mise en ligne en 7 à 10 jours ouvrés.',
    whatsappHeroMessage:
      'Bonjour MIDEESSI, je veux créer une boutique E-Commerce Mobile Money au Bénin (MTN MoMo, Moov, Wave — dès 150 000 FCFA). Pouvez-vous me guider ?',
    whatsappMidMessage:
      'Bonjour MIDEESSI, je souhaite en savoir plus sur l’intégration FedaPay / Kkiapay et le paiement en 3 × 50 000 FCFA pour ma boutique en ligne.',
    whatsappBottomMessage:
      'Bonjour MIDEESSI, je vends déjà sur WhatsApp/Facebook et je veux lancer mon site e-commerce cette semaine.',
    contractHref: '/acces/contrat?pack=e-commerce',
    highlights: [
      {
        label: 'Tarif boutique complète',
        value: 'Dès 150 000 FCFA',
        note: 'Comptant Express ou 3 × 50 000 FCFA via MIDEESSI ACCÈS',
      },
      {
        label: 'Encaissement natif',
        value: 'FedaPay & Kkiapay',
        note: 'MTN MoMo, Moov Money, Wave, Celtiis Cash & cartes Visa/Mastercard',
      },
      {
        label: 'Mise en ligne rapide',
        value: '7 à 10 jours ouvrés',
        note: 'Catalogue, panier mobile, livraison par quartier & domaine .com inclus',
      },
    ],
    deliverablesTitle: 'Une boutique conçue pour les réalités du commerce au Bénin',
    deliverablesSubtitle:
      'Au Bénin, une boutique qui vend combine encaissement Mobile Money fluide, transparence des frais de livraison par zone et lien direct WhatsApp.',
    deliverables: [
      {
        title: 'Paiement Mobile Money & Cartes (FedaPay / Kkiapay)',
        detail:
          'Intégration propre des passerelles agréées au Bénin pour encaisser MTN MoMo, Moov Money, Wave, Celtiis Cash et les cartes Visa/Mastercard des acheteurs de la diaspora directement vers votre compte marchand.',
      },
      {
        title: 'Livraison par quartier & paiement à la livraison',
        detail:
          'Tarifs de livraison configurés par zone (Cotonou Centre, Akpakpa, Fidjrossè, Calavi/Godomey, Porto-Novo, expéditions Parakou) avec possibilité d’activer le paiement à la livraison selon vos règles.',
      },
      {
        title: 'Commande WhatsApp en 1 clic sur chaque fiche produit',
        detail:
          'Pour les clients qui préfèrent confirmer sur WhatsApp avant de payer, chaque fiche produit génère un message pré-rempli avec le nom de l’article, la taille/variante, le prix en FCFA et le quartier.',
      },
      {
        title: 'Gestion autonome des produits depuis votre smartphone',
        detail:
          'Ajoutez ou modifiez vos articles, prix, promotions, photos et stocks en quelques secondes sans compétence technique, avec tableau de suivi clair des commandes reçues.',
      },
      {
        title: 'Fiches produits ultra-légères pour connexion 4G',
        detail:
          'Images compressées automatiquement et tunnel de commande court en 3 champs essentiels afin d’éviter les abandons de panier sur smartphone.',
      },
      {
        title: 'Nom de domaine .com (an 1), HTTPS & suivi Meta Pixel',
        detail:
          'Domaine professionnel inclus la première année, sécurité SSL et préparation au suivi publicitaire Facebook/Instagram pour rentabiliser vos campagnes produits.',
      },
    ],
    pricingTitle: 'Lancez votre boutique sans bloquer votre fonds de stock',
    pricingSubtitle:
      'Que vous régliez comptant ou en 3 tranches via MIDEESSI ACCÈS, le tarif de base reste identique et confirmé par écrit avant tout encaissement.',
    paymentOptions: [
      {
        badge: 'Option 01 · Comptant Express',
        title: 'Paiement Comptant Express',
        priceHeadline: 'Dès 150 000 FCFA',
        scheduleLine: 'Règlement direct (intégral ou 50 % au démarrage / 50 % avant ouverture publique)',
        identityRule: 'Zéro pièce d’identité demandée',
        bullets: [
          'Mise en ligne en 7 à 10 jours ouvrés avec connexion FedaPay / Kkiapay',
          'Formation prise en main (ajout produits, suivi commandes, gestion stocks)',
          'Transfert complet de tous les accès administrateur dès le règlement final',
          'Facture normalisée e-MECeF délivrée par MIDEESSI TECH S.A.R.L.',
        ],
        ctaLabel: 'Commander comptant',
        ctaTo: '/acces/contrat?pack=e-commerce&mode=cash',
      },
      {
        badge: 'Option 02 · MIDEESSI ACCÈS',
        title: 'Paiement fractionné en 3 tranches',
        priceHeadline: '3 × 50 000 FCFA',
        scheduleLine: '50 000 FCFA au démarrage + 2 tranches de 50 000 FCFA tous les 30 jours (base 150 000 FCFA)',
        identityRule: 'Contrat écrit de prestation de services + pièce filigranée APDP (purgée ≤ 6 mois après solde)',
        bullets: [
          'Vous encaissez vos premières ventes Mobile Money dès la mise en ligne, pendant l’échelonnement',
          'Votre fonds de roulement marchandises reste disponible pour réapprovisionner vos stocks',
          'Contrat 7 articles horodaté (SHA-256) avec réserve de propriété technique jusqu’à la 3e tranche',
          'Propriété intégrale du code, de la boutique et du domaine transférée sous 5 jours ouvrés après solde',
        ],
        ctaLabel: 'Voir le contrat ACCÈS',
        ctaTo: '/acces/contrat?pack=e-commerce&mode=installment',
        highlighted: true,
      },
    ],
    sectorsTitle: 'Boutiques & marques qui gagnent immédiatement avec un e-commerce local',
    sectorsSubtitle:
      'Arrêtez de répondre 60 fois par jour « Prix inbox ? » : envoyez un lien boutique propre où le client choisit sa taille, voit la livraison et paie par Mobile Money.',
    sectors: [
      {
        sector: 'Mode, Vêtements, Pagnes & Accessoires',
        locationExample: 'Cotonou · Calavi · Diaspora',
        need: 'Présenter des collections, tailles, couleurs et ruptures de stock sans saturer les statuts WhatsApp.',
        solution: 'Catalogue filtrable par catégorie/taille, photos rapides à charger et commande Mobile Money ou WhatsApp 1 clic.',
        outcome: 'Commandes enregistrées même la nuit et panier moyen augmenté grâce aux articles associés.',
      },
      {
        sector: 'Cosmétiques, Parfumerie & Parapharmacie',
        locationExample: 'Haie Vive · Fidjrossè · Cadjèhoun',
        need: 'Rassurer sur l’authenticité des produits, afficher conseils d’utilisation et gérer les réachats réguliers.',
        solution: 'Fiches détaillées avec bénéfices, avis clients, packs promos et suivi de commande clair.',
        outcome: 'Moins d’hésitation avant achat et fidélisation plus simple sur les gammes récurrentes.',
      },
      {
        sector: 'Électronique, Téléphonie & Électroménager',
        locationExample: 'Ganhi · Akpakpa · Dantokpa / Grossistes',
        need: 'Comparer les modèles, caractéristiques techniques et garanties pour des paniers de 25 000 à 500 000 FCFA.',
        solution: 'Recherche instantanée, filtres par marque/budget, acompte ou paiement intégral Mobile Money et option retrait boutique.',
        outcome: 'Prospects déjà qualifiés sur le modèle exact et le budget avant même de contacter votre vendeur.',
      },
      {
        sector: 'Agroalimentaire local, Épicerie & Traiteur',
        locationExample: 'Cotonou · Porto-Novo · Export Diaspora',
        need: 'Organiser les commandes groupées, créneaux de livraison par quartier et achats cadeaux depuis l’étranger.',
        solution: 'Zones de livraison paramétrées, encaissement MoMo local + carte bancaire internationale via FedaPay/Kkiapay.',
        outcome: 'Livraisons mieux planifiées et accès direct au pouvoir d’achat de la diaspora béninoise.',
      },
    ],
    localCoverageTitle: 'Une logistique pensée pour les quartiers du Bénin',
    localCoverageIntro:
      'Nous configurons vos grilles tarifaires de livraison et vos options de retrait boutique en fonction des zones que vous desservez réellement, que vous travailliez avec un livreur interne ou des courses à la demande.',
    coveredZones: [
      'Cotonou (zone 1 centre / zone 2 périphérie, retrait boutique Zogbo, Ganhi, Akpakpa, Fidjrossè)',
      'Abomey-Calavi, Godomey, Cocotomey & Akassato',
      'Sèmè-Kpodji & Porto-Novo',
      'Ouidah, Bohicon & Abomey',
      'Expéditions gares routières vers Parakou, Natitingou & le Nord',
      'Commandes payées par la diaspora avec livraison à un proche au Bénin',
    ],
    processTitle: 'Déploiement de votre boutique en 7 à 10 jours ouvrés',
    processSteps: [
      {
        step: '01',
        title: 'Audit catalogue & zones de livraison',
        duration: 'Jour 1',
        description:
          'Sur WhatsApp (+229 90 11 84 43), nous définissons vos catégories produits, vos tarifs de livraison par quartier et votre agrégateur (FedaPay ou Kkiapay).',
      },
      {
        step: '02',
        title: 'Activation compte marchand & design boutique',
        duration: 'Jours 2 à 5',
        description:
          'Nous vous guidons pour activer votre compte FedaPay/Kkiapay, concevons l’interface mobile-first et intégrons vos premiers produits phares.',
      },
      {
        step: '03',
        title: 'Tests réels Mobile Money & WhatsApp',
        duration: 'Jours 6 à 8',
        description:
          'Tests complets du panier, des paiements MTN MoMo / Moov / Wave, des emails/notifications de commande et du bouton WhatsApp 1 clic sur un lien privé.',
      },
      {
        step: '04',
        title: 'Mise en ligne & formation smartphone',
        duration: 'Jours 7 à 10',
        description:
          'Publication sur votre domaine .com et courte session vidéo/WhatsApp pour savoir ajouter vos nouveautés, gérer vos stocks et suivre vos encaissements en toute autonomie.',
      },
    ],
    faqTitle: 'Questions fréquentes — E-Commerce Mobile Money au Bénin',
    faqSubtitle: 'Tout ce qu’un commerçant ou fondateur de marque doit savoir avant de lancer sa boutique.',
    faqs: [
      {
        question: 'Comment l’argent des ventes arrive-t-il sur mon compte MTN MoMo ou Moov Money ?',
        answer:
          'Nous connectons votre boutique à votre propre compte marchand FedaPay ou Kkiapay (créé au nom de votre activité ou entreprise). Lorsque le client paie par MTN MoMo, Moov Money, Wave ou carte bancaire, les fonds arrivent directement sur votre tableau de bord marchand et vous effectuez vos retraits vers votre numéro Mobile Money ou compte bancaire béninois. MIDEESSI ne touche aucune commission sur vos ventes.',
      },
      {
        question: 'Quels sont les frais prélevés par FedaPay ou Kkiapay sur les transactions ?',
        answer:
          'Les agrégateurs appliquent leurs commissions standards par transaction réussie (généralement autour de 1,5 % à 2,5 % en Mobile Money selon l’opérateur et le volume, sans abonnement fixe obligatoire). Vous choisissez si ces frais sont absorbés dans votre marge ou affichés au passage en caisse.',
      },
      {
        question: 'Puis-je proposer à la fois Mobile Money et paiement à la livraison ?',
        answer:
          'Oui. C’est même une pratique très efficace à Cotonou et Abomey-Calavi : vous pouvez autoriser le paiement à la livraison sur certaines zones proches tout en exigeant un paiement Mobile Money (ou un acompte) pour les expéditions hors ville ou les articles sur commande.',
      },
      {
        question: 'Comment gérer mes produits et mes stocks si je n’ai pas d’ordinateur ?',
        answer:
          'L’interface d’administration est conçue pour fonctionner depuis un smartphone : vous prenez vos photos, saisissez le titre, le prix en FCFA, les tailles disponibles et publiez en moins de 2 minutes. Nous chargeons vos premiers produits au lancement puis vous formons à la gestion quotidienne.',
      },
      {
        question: 'Un client basé en France ou au Canada peut-il commander pour un proche à Cotonou ?',
        answer:
          'Oui. Grâce aux passerelles FedaPay ou Kkiapay configurées avec l’option Visa/Mastercard (en plus du Mobile Money local), un acheteur de la diaspora peut régler en ligne par carte bancaire et indiquer le numéro WhatsApp et le quartier du bénéficiaire au Bénin.',
      },
      {
        question: 'Comment fonctionne le paiement en 3 × 50 000 FCFA avec MIDEESSI ACCÈS ?',
        answer:
          'MIDEESSI ACCÈS est un paiement fractionné en 3 tranches encadré par contrat écrit de prestation de services : vous versez 50 000 FCFA au démarrage après validation écrite du périmètre, puis 2 tranches de 50 000 FCFA tous les 30 jours pendant que votre boutique est déjà en ligne et opérationnelle. Si vous préférez régler comptant, aucune pièce d’identité n’est demandée.',
      },
    ],
    relatedLinks: [
      {
        to: '/prix-site-web-benin',
        title: 'Combien coûte un site web au Bénin en 2026 ?',
        description: 'Comparez nos budgets en FCFA (vitrine, e-commerce, app web), les coûts inclus et le paiement comptant ou ACCÈS.',
        tag: 'Barème FCFA 2026',
      },
      {
        to: '/agence-web-cotonou-benin',
        title: 'Agence Web à Cotonou — MIDEESSI TECH S.A.R.L.',
        description: 'Une équipe immatriculée à Zogbo pour accompagner vos projets web, e-commerce, logiciels et billetterie au Bénin.',
        tag: 'Agence web Bénin',
      },
      {
        to: '/application-web-benin',
        title: 'Application Web & Plateforme sur mesure',
        description: 'Marketplace multi-vendeurs, gestion de stock avancée, portail revendeurs ou plateforme SaaS.',
        tag: 'Dès 250 000 FCFA · 14–21 j',
      },
    ],
    bottomCtaTitle: 'Faites encaisser votre boutique en ligne 24h/24 au Bénin',
    bottomCtaSubtitle:
      'Envoyez-nous le lien de votre page Facebook, Instagram ou catalogue WhatsApp sur +229 90 11 84 43 : nous vous indiquons la meilleure configuration FedaPay/Kkiapay pour votre activité.',
    serviceTypeSchema: 'Création de site E-Commerce avec paiement Mobile Money au Bénin',
    serviceOfferDescription:
      'Boutique e-commerce complète avec intégration Mobile Money MTN MoMo, Moov Money et Wave via FedaPay ou Kkiapay, livraison par quartier et commande WhatsApp 1 clic, livrée en 7 à 10 jours ouvrés.',
  },

  'application-web-benin': {
    slug: 'application-web-benin',
    path: '/application-web-benin',
    packSlug: 'application-web',
    packName: 'Application Web & Plateforme Métier Bénin',
    startingPriceNumber: 250000,
    breadcrumbLabel: 'Application web sur mesure au Bénin',
    seoTitle: 'Application web & plateforme métier Bénin | MIDEESSI',
    seoDescription:
      'Développement d’application web et plateforme métier sur mesure au Bénin dès 250 000 FCFA : multi-utilisateurs, FedaPay, exports Excel et automatisations IA.',
    seoKeywords: [
      'développement application web bénin',
      'logiciel sur mesure cotonou',
      'plateforme métier pme bénin',
      'création saas cotonou afrique ouest',
      'application gestion école immobilier microfinance bénin',
      'intégration api fedapay automatisation ia bénin',
      'MIDEESSI TECH SARL',
    ],
    eyebrow: 'Ingénierie Logicielle · Bénin & UEMOA',
    heroTitle: 'Développement d’application web & plateforme métier au Bénin',
    heroAccent: 'dès 250 000 FCFA en 14 à 21 jours, ou sur devis jalonné.',
    heroSubtitle:
      'Digitalisez vos opérations quotidiennes avec une plateforme sécurisée taillée pour votre organisation : espaces multi-utilisateurs (Admin, Agents, Clients), encaissement FedaPay/Kkiapay, exports Excel/PDF, tableaux de bord temps réel et automatisations IA WhatsApp.',
    whatsappHeroMessage:
      'Bonjour MIDEESSI, j’ai un projet d’application web ou de plateforme métier au Bénin (base dès 250 000 FCFA). Pouvons-nous planifier un cadrage technique ?',
    whatsappMidMessage:
      'Bonjour MIDEESSI, je souhaite chiffrer une application web métier (rôles utilisateurs, FedaPay, exports Excel / IA) pour mon organisation.',
    whatsappBottomMessage:
      'Bonjour MIDEESSI, je souhaite vous transmettre mon besoin d’application web / SaaS pour recevoir un cadrage et un devis jalonné.',
    contractHref: '/acces/contrat?pack=application-web',
    highlights: [
      {
        label: 'Socle métier',
        value: 'Dès 250 000 FCFA',
        note: '1er versement dès 100 000 FCFA (ACCÈS 3 tranches) ou devis jalonné',
      },
      {
        label: 'Délai V1 opérationnelle',
        value: '14 à 21 jours ouvrés',
        note: 'Livraison par jalons testables sur environnement de pré-production',
      },
      {
        label: 'Preuve produit réelle',
        value: 'Concepteurs d’essor.bj',
        note: 'Billetterie QR Code Mobile Money & automatisations IA conçues à Cotonou',
      },
    ],
    deliverablesTitle: 'Architecture technique solide, pensée pour vos équipes terrain',
    deliverablesSubtitle:
      'Pas de bricolage fragile : nous développons des applications web modernes (React/TypeScript, PostgreSQL/Supabase, sécurité par rôles RLS) utilisables sur ordinateur comme sur smartphone 4G.',
    deliverables: [
      {
        title: 'Espaces multi-utilisateurs & droits par rôle',
        detail:
          'Séparation stricte entre Direction/Super Admin, Agents/Commerciaux et Clients/Membres avec journaux d’actions, authentification sécurisée et isolation des données.',
      },
      {
        title: 'Encaissements FedaPay / Kkiapay & reçus automatisés',
        detail:
          'Paiement en ligne de frais de scolarité, loyers, cotisations, dossiers ou billets par MTN MoMo, Moov Money, Wave et cartes bancaires, avec génération automatique de reçus PDF numérotés.',
      },
      {
        title: 'Tableaux de bord temps réel & exports Excel / PDF',
        detail:
          'Suivi instantané de vos indicateurs (encaissements, impayés, dossiers en cours, performances agents) avec exports Excel (.xlsx/.csv) et états PDF conformes à vos besoins comptables.',
      },
      {
        title: 'Notifications & automatisations IA (WhatsApp / Email)',
        detail:
          'Rappels d’échéances automatisés, notifications de statut de dossier, tri intelligent ou assistant IA connecté à WhatsApp et à vos bases documentaires internes.',
      },
      {
        title: 'Résilience 4G & usage hybride bureau / terrain',
        detail:
          'Interfaces réactives légères, sauvegarde locale des brouillons formulaires en cas de coupure réseau ponctuelle et fonctionnement fluide sur les tablettes et smartphones de vos agents.',
      },
      {
        title: 'Conformité APDP Bénin & propriété documentée',
        detail:
          'Bonnes pratiques de chiffrement, contrôle d’accès strict conforme à la Loi n° 2017-20 (Code du Numérique), documentation technique et remise complète du code source après solde.',
      },
    ],
    pricingTitle: 'Un chiffrage adapté à la complexité réelle de votre plateforme',
    pricingSubtitle:
      'Nous distinguons clairement un socle d’application métier standard d’une plateforme complexe multi-modules afin d’éviter toute mauvaise surprise budgétaire.',
    paymentOptions: [
      {
        badge: 'Format 01 · Socle Métier Standard',
        title: 'Application Web Métier V1',
        priceHeadline: 'Dès 250 000 FCFA',
        scheduleLine: 'Comptant Express (zéro pièce d’identité) OU MIDEESSI ACCÈS : 100 000 FCFA + 2 × 75 000 FCFA',
        identityRule: 'Périmètre standard 14 à 21 jours ouvrés · Contrat écrit ferme avant démarrage',
        bullets: [
          'Portail client + tableau de bord administration multi-rôles',
          'Gestion structurée de dossiers, demandes, réservations ou adhérents',
          'Exports CSV/Excel, reçus PDF et notifications WhatsApp/email',
          'Déploiement sécurisé sur votre sous-domaine (app.votre-entreprise.com)',
        ],
        ctaLabel: 'Démarrer le socle V1',
        ctaTo: '/acces/contrat?pack=application-web',
      },
      {
        badge: 'Format 02 · Plateforme / SaaS / Mobile',
        title: 'Projet Complexe sur Devis Jalonné',
        priceHeadline: 'Sur étude (jalons 40 / 30 / 30 %)',
        scheduleLine: '40 % au cadrage validé · 30 % à la recette pré-production · 30 % à la mise en production',
        identityRule: 'Cahier des charges fonctionnel, planning de jalons & SLA de maintenance dédiés',
        bullets: [
          'Plateformes SaaS, marketplaces multi-vendeurs, ERP léger ou applications mobiles Android & iOS',
          'Intégrations API avancées (FedaPay, Kkiapay, WhatsApp Business API, IA générative)',
          'Tests de charge, sécurité renforcée des données et formation de vos équipes internes',
          'Contrat d’entreprise S.A.R.L., facturation normalisée e-MECeF et accompagnement évolutif',
        ],
        ctaLabel: 'Décrire mon projet',
        ctaTo: '/acces/contrat?pack=sur-mesure',
        highlighted: true,
      },
    ],
    sectorsTitle: 'Exemples d’applications web métier déployables au Bénin',
    sectorsSubtitle:
      'En plus de nos plateformes internes comme essor.bj (billetterie Mobile Money par QR Code) et notre portail client mideessi.com, nous concevons des outils sur mesure pour ces métiers clés.',
    sectors: [
      {
        sector: 'Cabinets, Institutions & Microfinance / SFD',
        locationExample: 'Cotonou · Abomey-Calavi · UEMOA',
        need: 'Remplacer les fichiers Excel dispersés par un suivi sécurisé des dossiers clients, échéanciers et pièces justificatives.',
        solution: 'Portail multi-agents avec gestion de rôles, coffre documentaire sécurisé, alertes de retard et exports comptables.',
        outcome: 'Traçabilité complète des opérations, gain de plusieurs heures par semaine et réduction des erreurs manuelles.',
      },
      {
        sector: 'Écoles privées, Universités & Centres de formation',
        locationExample: 'Cotonou · Calavi · Porto-Novo · Parakou',
        need: 'Centraliser inscriptions, paiement des tranches de scolarité par Mobile Money, présences et suivi parents.',
        solution: 'Espace direction/enseignants/parents, paiement FedaPay avec reçu instantané et exports des listes de classes.',
        outcome: 'Recouvrement de scolarité simplifié pour les parents et visibilité temps réel pour la direction.',
      },
      {
        sector: 'Agences immobilières, Logistique & Transit portuaire',
        locationExample: 'Cotonou · Zone Portuaire · Akpakpa',
        need: 'Suivre les loyers/quittances ou l’avancement des conteneurs/expéditions et partager un statut fiable aux clients.',
        solution: 'Portail propriétaires/locataires ou portail clients transitaires avec étapes en direct, pièces jointes et alertes WhatsApp.',
        outcome: 'Moins d’appels répétitifs au standard et transparence valorisée par les partenaires et la diaspora.',
      },
      {
        sector: 'Startups SaaS, Billetterie & Plateformes de services',
        locationExample: 'Bénin · Togo · Côte d’Ivoire · Sénégal',
        need: 'Lancer rapidement un MVP robuste capable d’encaisser en FCFA par Mobile Money et d’évoluer sans tout réécrire.',
        solution: 'Architecture modulaire éprouvée (comme notre plateforme essor.bj), tableau de bord admin, API propre et briques IA.',
        outcome: 'Mise sur le marché accélérée avec un partenaire technique local immatriculé et disponible sur la durée.',
      },
    ],
    localCoverageTitle: 'Équipe d’ingénierie à Cotonou, déploiement Bénin & UEMOA',
    localCoverageIntro:
      'Nous concevons et maintenons vos plateformes depuis Cotonou avec des points d’avancement hebdomadaires en présentiel ou en visioconférence pour les dirigeants basés au Bénin, dans l’UEMOA ou dans la diaspora.',
    coveredZones: [
      'Cotonou & Abomey-Calavi (ateliers de cadrage en présentiel à Zogbo ou dans vos locaux)',
      'Porto-Novo, Ouidah, Bohicon & Parakou',
      'Corridor UEMOA : Lomé (Togo), Abidjan (Côte d’Ivoire), Dakar (Sénégal)',
      'Porteurs de projets SaaS de la diaspora (Europe, Amérique du Nord)',
    ],
    processTitle: 'Notre méthodologie de développement sans tunnel opaque',
    processSteps: [
      {
        step: '01',
        title: 'Atelier de cadrage & spécifications',
        duration: 'Jours 1 à 2',
        description:
          'Analyse de vos processus métier, liste des rôles utilisateurs, maquette des écrans clés et validation écrite du devis et du calendrier.',
      },
      {
        step: '02',
        title: 'Architecture base de données & prototype',
        duration: 'Jours 3 à 7',
        description:
          'Mise en place du modèle de données sécurisé, de l’authentification par rôles et validation rapide des écrans principaux sur lien privé.',
      },
      {
        step: '03',
        title: 'Développement métier, FedaPay & exports',
        duration: 'Jours 8 à 16',
        description:
          'Implémentation des workflows, intégration Mobile Money / FedaPay, tableaux de bord, exports Excel/PDF et notifications WhatsApp/IA.',
      },
      {
        step: '04',
        title: 'Recette, mise en production & formation',
        duration: 'Jours 14 à 21',
        description:
          'Tests utilisateurs avec votre équipe, déploiement sécurisé sur votre domaine, remise de la documentation et accompagnement maintenance SLA si souhaité.',
      },
    ],
    faqTitle: 'Questions techniques fréquentes — Application web au Bénin',
    faqSubtitle: 'Réponses concrètes sur la sécurité, la 4G, les intégrations locales et la propriété du code.',
    faqs: [
      {
        question: 'Quelle différence entre un site vitrine et une application web métier ?',
        answer:
          'Un site vitrine présente votre entreprise et capte des contacts. Une application web métier intègre de la logique interne : comptes utilisateurs avec permissions (Admin, Agents, Clients), base de données structurée, suivi de dossiers, paiements automatisés, tableaux de bord et exports Excel/PDF.',
      },
      {
        question: 'Comment sont protégées nos données métier et celles de nos clients (APDP Bénin) ?',
        answer:
          'Nous appliquons le contrôle d’accès par rôle au niveau base de données (Row Level Security), le chiffrement HTTPS/TLS, les journaux d’audit sur les actions sensibles et les principes de minimisation et de purge prévus par le Livre V de la Loi n° 2017-20 portant Code du Numérique en République du Bénin.',
      },
      {
        question: 'L’application peut-elle se connecter à FedaPay, Kkiapay, WhatsApp ou nos fichiers Excel ?',
        answer:
          'Oui. Nous intégrons nativement FedaPay et Kkiapay (MTN MoMo, Moov Money, Wave, cartes), les imports/exports Excel (.xlsx/.csv), la génération de documents PDF (factures, reçus, attestations) ainsi que les notifications email/WhatsApp et connecteurs IA selon le périmètre validé.',
      },
      {
        question: 'Est-ce que nos agents sur le terrain peuvent l’utiliser en 4G sur smartphone ?',
        answer:
          'Oui. Chaque application est pensée responsive et légère dès la conception : écrans tactiles clairs, pagination rapide des données et sauvegarde locale temporaire des saisies pour rester fiable même lorsque la connexion mobile fluctue.',
      },
      {
        question: 'Le code source nous appartient-il une fois le projet réglé ?',
        answer:
          'Oui. Après règlement intégral du prix convenu (comptant, jalons 40/30/30 ou solde de la 3e tranche MIDEESSI ACCÈS), nous transférons la pleine propriété et l’accès complet au dépôt de code, à la base de données et au nom de domaine, accompagnés d’une documentation claire.',
      },
      {
        question: 'Assurez-vous la maintenance, les évolutions et l’hébergement après lancement ?',
        answer:
          'Oui. Nous proposons des contrats mensuels de Maintenance, Hébergement & Support adaptés aux applications métier (Business à 25 000 FCFA/mois ou Croissance à 45 000 FCFA/mois, ou SLA dédié sur mesure pour plateformes à fort trafic) couvrant monitoring, sauvegardes quotidiennes, sécurité et évolutions mineures.',
      },
    ],
    relatedLinks: [
      {
        to: '/agence-web-cotonou-benin',
        title: 'Agence Web & Studio Logiciel à Cotonou',
        description: 'S.A.R.L. immatriculée à Zogbo, conceptrice d’essor.bj : sites web, e-commerce Mobile Money et plateformes métier.',
        tag: 'MIDEESSI TECH S.A.R.L.',
      },
      {
        to: '/prix-site-web-benin',
        title: 'Prix d’un site web & d’une app au Bénin (2026)',
        description: 'Détail transparent des budgets FCFA, maintenance mensuelle et comparaison Comptant vs MIDEESSI ACCÈS.',
        tag: 'Tarifs 2026 FCFA',
      },
      {
        to: '/formation-developpement-web-cotonou-benin',
        title: 'Formation Développement Web à Cotonou (MICODÉ)',
        description: '3 mois de cours en direct (72 h) + 3 mois de stage pratique sur projets réels, dès 45 000 FCFA, sur PC ou smartphone.',
        tag: 'MICODÉ · 45 000 FCFA',
      },
    ],
    bottomCtaTitle: 'Transformez vos processus internes en plateforme web fiable',
    bottomCtaSubtitle:
      'Partagez votre besoin sur WhatsApp (+229 90 11 84 43) : nous organisons un cadrage technique clair sous 24 h ouvrées avec estimation chiffrée en FCFA.',
    serviceTypeSchema: 'Développement d’application web et plateforme métier sur mesure au Bénin',
    serviceOfferDescription:
      'Développement d’application web multi-utilisateurs sur mesure au Bénin avec gestion des rôles, intégration FedaPay/Kkiapay, tableaux de bord, exports Excel/PDF et automatisations IA.',
  },

  'prix-site-web-benin': {
    slug: 'prix-site-web-benin',
    path: '/prix-site-web-benin',
    packSlug: 'vitrine',
    packName: 'Tarifs Création Site Web Bénin 2026',
    startingPriceNumber: 125000,
    breadcrumbLabel: 'Prix d’un site web au Bénin (2026)',
    seoTitle: 'Prix site web Bénin 2026 : Tarifs en FCFA | MIDEESSI',
    seoDescription:
      'Combien coûte un site web au Bénin en 2026 ? Vitrine Pro 125 000 FCFA, E-Commerce Mobile Money 150 000 FCFA, App Web dès 250 000 FCFA, Maintenance 20k–35k F/mois.',
    seoKeywords: [
      'prix site web bénin 2026',
      'combien coûte un site web au bénin',
      'tarif création site internet cotonou fcfa',
      'devis site vitrine e-commerce bénin',
      'prix maintenance site web cotonou',
      'coût nom de domaine .bj .com bénin',
      'MIDEESSI ACCÈS tarif 3 tranches',
    ],
    eyebrow: 'Guide Tarifs 2026 · Bénin (FCFA)',
    heroTitle: 'Combien coûte un site web au Bénin en 2026 ?',
    heroAccent: 'De 125 000 FCFA à 250 000+ FCFA, avec grille claire en FCFA.',
    heroSubtitle:
      'Pas de devis opaques : un Site Vitrine Pro démarre à 125 000 FCFA, un Site E-Commerce Mobile Money à 150 000 FCFA et une Application Web métier dès 250 000 FCFA. Nom de domaine, hébergement optimisé 4G, SSL et SEO local inclus, réglable en Comptant 50/50 ou via paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS dès 50 000 FCFA.',
    whatsappHeroMessage:
      'Bonjour MIDEESSI, j’ai consulté votre guide des prix de site web au Bénin 2026. Pouvez-vous me chiffrer mon projet en FCFA ?',
    whatsappMidMessage:
      'Bonjour MIDEESSI, je compare le paiement comptant 50/50 et MIDEESSI ACCÈS (3 tranches dès 50 000 FCFA) pour mon projet web au Bénin.',
    whatsappBottomMessage:
      'Bonjour MIDEESSI, je souhaite recevoir un devis écrit ferme (Vitrine 125k, E-Commerce 150k ou App Web dès 250k FCFA) pour mon activité.',
    contractHref: '/acces/contrat?pack=vitrine',
    highlights: [
      {
        label: 'Site Vitrine Pro',
        value: '125 000 FCFA',
        note: '5 à 7 pages mobile-first, domaine .com an 1, SSL & SEO local · 3 à 5 jours ouvrés',
      },
      {
        label: 'E-Commerce Mobile Money',
        value: '150 000 FCFA',
        note: 'MTN MoMo, Moov Money, Wave (FedaPay/Kkiapay) & livraison par quartier · 7 à 10 j',
      },
      {
        label: 'App Web & Maintenance',
        value: 'Dès 250 000 FCFA',
        note: 'Plateforme métier sur mesure (14–21 j) · Maintenance optionnelle 20 000 à 35 000 F/mois',
      },
    ],
    deliverablesTitle: 'Grille tarifaire 2026 & postes réellement inclus dans le budget',
    deliverablesSubtitle:
      'Avant de comparer deux devis à Cotonou, vérifiez ce qui est réellement compris (domaine, hébergement, HTTPS, référencement Google, propriété des accès). Voici le détail exact pratiqué par MIDEESSI TECH S.A.R.L.',
    deliverables: [
      {
        title: 'Site Vitrine Pro — 125 000 FCFA (3–5 j ouvrés)',
        detail:
          'Idéal pour PME, cabinets, BTP, restaurants, écoles et indépendants : 5 à 7 pages sur mesure, affichage rapide en 4G, boutons WhatsApp pré-remplis, formulaire de devis et 2 séries de retouches incluses.',
      },
      {
        title: 'Site E-Commerce Mobile Money — 150 000 FCFA (7–10 j ouvrés)',
        detail:
          'Catalogue administrable depuis smartphone, panier mobile rapide, encaissement FedaPay/Kkiapay (MTN MoMo, Moov Money, Wave, cartes Visa/Mastercard), grille de livraison par quartier et commande WhatsApp en 1 clic.',
      },
      {
        title: 'Application Web & Plateforme métier — dès 250 000 FCFA (14–21 j)',
        detail:
          'Espaces multi-utilisateurs (Admin, Agents, Clients), base de données sécurisée, encaissements automatisés, exports Excel/PDF et automatisations IA/WhatsApp. Projets complexes chiffrés sur devis jalonné 40/30/30 %.',
      },
      {
        title: 'Domaine (.com / .bj), Hébergement & SSL inclus',
        detail:
          'Nom de domaine .com offert la 1re année (extension .bj gérée en option officielle selon le tarif registre), hébergement rapide haute disponibilité et certificat HTTPS/SSL actif dès la mise en ligne.',
      },
      {
        title: 'SEO local Google Bénin & performance 4G',
        detail:
          'Balises structurées (Cotonou, Abomey-Calavi, Porto-Novo, Parakou), compression automatique des images pour smartphones Android en 4G et alignement avec votre fiche Google Business Profile.',
      },
      {
        title: 'Maintenance & support local — 20 000 à 35 000 FCFA/mois (optionnel)',
        detail:
          'Sans engagement obligatoire : prévoyez en moyenne 20 000 à 35 000 FCFA/mois pour les PME (paliers Essentiel 15 000 F, Business 25 000 F, Croissance 45 000 F/mois) couvrant sauvegardes, sécurité, hébergement et modifications mensuelles.',
      },
    ],
    pricingTitle: 'Comparatif : Paiement Comptant 50/50 vs MIDEESSI ACCÈS',
    pricingSubtitle:
      'Le prix forfaitaire de base est strictement identique quelle que soit la formule choisie. Vous décidez selon la trésorerie de votre structure.',
    paymentOptions: [
      {
        badge: 'Option 01 · Comptant 50/50 Express',
        title: 'Paiement Comptant (Intégral ou 50/50)',
        priceHeadline: '125 000 / 150 000 / 250 000+ FCFA',
        scheduleLine: '50 % au démarrage du chantier · 50 % après validation de votre aperçu privé, avant ouverture publique',
        identityRule: 'Zéro pièce d’identité demandée · Démarrage immédiat après devis écrit',
        bullets: [
          'Zéro formalité d’identité : seul le devis écrit signé et le règlement déclenchent la production',
          'Remise immédiate de 100 % des accès administrateur, code source et nom de domaine au solde',
          'Paiement par MTN MoMo, Moov Money, Wave, Celtiis Cash, virement bancaire ou espèces à Zogbo',
          'Facture normalisée e-MECeF (DGI Bénin) délivrée par MIDEESSI TECH S.A.R.L.',
        ],
        ctaLabel: 'Démarrer en Comptant 50/50',
        ctaTo: '/acces/contrat?pack=vitrine&mode=cash',
      },
      {
        badge: 'Option 02 · MIDEESSI ACCÈS',
        title: 'Paiement fractionné en 3 tranches',
        priceHeadline: '1er versement dès 50 000 FCFA',
        scheduleLine: 'Vitrine : 50 000 + 2 × 37 500 F · E-Commerce : 3 × 50 000 F · App Web : 100 000 + 2 × 75 000 F (tous les 30 jours)',
        identityRule: 'Paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS + pièce filigranée APDP (purgée ≤ 6 mois après solde)',
        bullets: [
          'Votre site est mis en ligne dès validation de l’aperçu : vous attirez des clients pendant l’échelonnement',
          'Tarif forfaitaire ferme confirmé par écrit avant tout premier versement',
          'Contrat électronique en 7 articles horodaté (SHA-256) avec réserve de propriété technique jusqu’à la 3e tranche',
          'Transfert intégral du code source et du nom de domaine sous 5 jours ouvrés après la 3e tranche',
        ],
        ctaLabel: 'Simuler MIDEESSI ACCÈS',
        ctaTo: '/acces/contrat?pack=vitrine&mode=installment',
        highlighted: true,
      },
    ],
    sectorsTitle: 'Quel budget prévoir selon votre activité au Bénin ?',
    sectorsSubtitle:
      'Quatre repères concrets observés en 2026 auprès des entrepreneurs, PME et institutions de Cotonou, Abomey-Calavi, Porto-Novo et Parakou.',
    sectors: [
      {
        sector: 'PME, Cabinet, BTP, Restaurant ou Consultant',
        locationExample: 'Budget type : 125 000 FCFA (Vitrine Pro)',
        need: 'Être visible sur Google à Cotonou, rassurer lors des appels d’offres et convertir sur WhatsApp sans surpayer.',
        solution: 'Site vitrine 5–7 pages, mobile-first, domaine .com année 1, HTTPS et fiche structurée livré en 3 à 5 jours ouvrés.',
        outcome: 'Investissement amorti dès 1 à 2 nouveaux clients, payable en comptant 50/50 ou dès 50 000 FCFA avec MIDEESSI ACCÈS.',
      },
      {
        sector: 'Boutique Mode, Cosmétique, High-Tech ou Agroalimentaire',
        locationExample: 'Budget type : 150 000 FCFA (E-Commerce)',
        need: 'Encaisser par MTN MoMo, Moov Money, Wave et carte diaspora sans dépendre uniquement des réponses manuelles en inbox.',
        solution: 'Boutique complète FedaPay/Kkiapay, livraison par quartier, gestion smartphone et commande WhatsApp 1 clic en 7–10 jours.',
        outcome: 'Zéro commission MIDEESSI sur vos ventes et fonds de stock préservé grâce aux 3 × 50 000 FCFA si besoin.',
      },
      {
        sector: 'École privée, Immobilier, Clinique ou Microfinance',
        locationExample: 'Budget type : dès 250 000 FCFA (App Web V1)',
        need: 'Gérer des comptes utilisateurs, reçus Mobile Money, dossiers clients ou réservations dans une interface dédiée.',
        solution: 'Application web métier sécurisée (14–21 jours ouvrés) avec rôles, exports Excel/PDF et notifications automatisées.',
        outcome: 'Suppression des fichiers dispersés et économie de plusieurs heures d’administration chaque semaine.',
      },
      {
        sector: 'Structure multi-sites, ONG ou Projet Sur Mesure',
        locationExample: 'Budget type : Devis jalonné + Maintenance 20k–35k F/mois',
        need: 'Disposer d’options avancées (multilingue FR/EN, API spécifique, espace membres) avec suivi technique garanti dans le temps.',
        solution: 'Chiffrage transparent par module (+20 000 à +45 000 FCFA/module ou étude dédiée) + maintenance mensuelle locale optionnelle.',
        outcome: 'Budget maîtrisé ligne par ligne avant démarrage et pérennité technique assurée depuis Zogbo, Cotonou.',
      },
    ],
    localCoverageTitle: 'Devis clair en FCFA pour tout le Bénin et la diaspora',
    localCoverageIntro:
      'Que votre entreprise opère à Cotonou ou que vous pilotiez un projet au Bénin depuis l’étranger, nos tarifs restent publiés, identiques et facturés officiellement en FCFA (XOF).',
    coveredZones: [
      'Cotonou (bureau physique à Zogbo · déplacements Ganhi, Haie Vive, Akpakpa, Fidjrossè)',
      'Abomey-Calavi, Godomey & Akassato',
      'Porto-Novo, Sèmè-Kpodji & Ouidah',
      'Parakou, Bohicon, Abomey & Natitingou',
      'Porteurs de projets de la diaspora (paiement Mobile Money local ou virement / carte)',
    ],
    processTitle: 'Comment obtenir votre devis ferme en moins de 24 h',
    processSteps: [
      {
        step: '01',
        title: 'Brief rapide de votre besoin',
        duration: '5 à 15 min',
        description:
          'Indiquez sur WhatsApp (+229 90 11 84 43) votre activité et votre objectif (vitrine, vente Mobile Money ou outil métier).',
      },
      {
        step: '02',
        title: 'Estimation écrite transparente',
        duration: 'Sous 24 h',
        description:
          'Nous vous remettons un chiffrage détaillé en FCFA (base + options éventuelles) avec le choix Comptant 50/50 ou MIDEESSI ACCÈS.',
      },
      {
        step: '03',
        title: 'Production & aperçu privé',
        duration: '3 à 21 jours',
        description:
          'Vous suivez l’avancement et validez votre site sur un lien privé avec 2 séries de retouches comprises avant publication.',
      },
      {
        step: '04',
        title: 'Mise en ligne & propriété claire',
        duration: 'Livraison',
        description:
          'Publication sur votre domaine .com ou .bj avec facture normalisée e-MECeF et transfert documenté de vos accès.',
      },
    ],
    faqTitle: 'Questions fréquentes — Prix d’un site web au Bénin en 2026',
    faqSubtitle: 'Tout comprendre sur les coûts réels, le renouvellement annuel, la maintenance et les écarts de prix du marché.',
    faqs: [
      {
        question: 'Combien coûte réellement un site web professionnel au Bénin en 2026 ?',
        answer:
          'En 2026 au Bénin, les tarifs transparents de MIDEESSI TECH S.A.R.L. s’établissent à 125 000 FCFA pour un Site Vitrine Pro (5–7 pages, 3–5 jours ouvrés), 150 000 FCFA pour un Site E-Commerce Mobile Money (FedaPay/Kkiapay, 7–10 jours ouvrés) et à partir de 250 000 FCFA pour une Application Web métier (14–21 jours ouvrés). Chaque option additionnelle (multilingue +30 000 F, réservation +35 000 F, blog +20 000 F, assistant IA +40 000 F) est chiffrée par écrit avant démarrage.',
      },
      {
        question: 'Quels sont les frais inclus et ceux à renouveler chaque année (domaine .com / .bj, hébergement, SSL) ?',
        answer:
          'La 1re année de nom de domaine .com, l’hébergement optimisé 4G, le certificat SSL (HTTPS) et le SEO local de base sont inclus dans la création. À partir de la 2e année, le renouvellement seul d’un domaine .com coûte environ 10 000 à 15 000 FCFA/an (et une extension .bj suit le barème officiel du registre national). Vous pouvez renouveler vous-même ou le regrouper dans une maintenance mensuelle.',
      },
      {
        question: 'Quelle différence entre le paiement comptant 50/50 et MIDEESSI ACCÈS ?',
        answer:
          'Le tarif forfaitaire de base est identique. En Paiement Comptant 50/50 (50 % au démarrage, 50 % avant mise en ligne), zéro pièce d’identité n’est demandée et tous les accès vous sont remis dès le solde. MIDEESSI ACCÈS est un paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS (dès 50 000 FCFA au démarrage, puis 2 tranches tous les 30 jours), avec pièce d’identité filigranée APDP purgée sous 6 mois après solde et mise en ligne immédiate après validation de l’aperçu.',
      },
      {
        question: 'Pourquoi trouve-t-on parfois des offres à 50 000 FCFA et d’autres à plus de 1 500 000 FCFA à Cotonou ?',
        answer:
          'Les offres très basses (35 000–60 000 FCFA) utilisent souvent des thèmes non optimisés, sans contrat, sans facture normalisée, parfois sans propriété réelle du nom de domaine ni support après livraison. À l’inverse, les devis au-delà de 1 500 000 FCFA concernent soit des agences traditionnelles à forts frais fixes, soit des plateformes sur mesure multi-modules complexes. Notre grille 125 000 / 150 000 / 250 000+ FCFA offre un cadre S.A.R.L. complet calibré pour la rentabilité des PME béninoises.',
      },
      {
        question: 'La maintenance mensuelle de 20 000 à 35 000 FCFA/mois est-elle obligatoire ?',
        answer:
          'Non, elle est strictement optionnelle. Si vous avez une équipe interne ou souhaitez gérer vos mises à jour seul, vous ne payez aucun abonnement forcé. Si vous préférez déléguer les sauvegardes, la sécurité, l’hébergement managé et les modifications mensuelles, la plupart de nos clients PME choisissent un budget compris entre 20 000 et 35 000 FCFA/mois (formules publiées : Essentiel 15 000 F, Business 25 000 F, Croissance 45 000 F/mois).',
      },
      {
        question: 'Délivrez-vous une facture normalisée e-MECeF pour la comptabilité de notre entreprise ?',
        answer:
          'Oui. MIDEESSI TECH S.A.R.L. (RCCM RB/COT/26 B 43411 · IFU 3202688549855) émet systématiquement une facture normalisée e-MECeF conforme à la DGI Bénin pour tous les règlements, qu’ils soient comptants ou échelonnés via MIDEESSI ACCÈS.',
      },
    ],
    relatedLinks: [
      {
        to: '/creation-site-web-cotonou',
        title: 'Création de site vitrine à Cotonou',
        description: 'Tous les détails du Pack Vitrine Pro à 125 000 FCFA livré en 3 à 5 jours ouvrés.',
        tag: '125 000 FCFA · 3–5 j',
      },
      {
        to: '/site-ecommerce-mobile-money-benin',
        title: 'Site E-Commerce Mobile Money au Bénin',
        description: 'Boutique complète à 150 000 FCFA avec MTN MoMo, Moov Money, Wave et livraison par quartier.',
        tag: '150 000 FCFA · 7–10 j',
      },
      {
        to: '/agence-web-cotonou-benin',
        title: 'Agence Web MIDEESSI à Cotonou',
        description: 'Découvrez notre équipe à Zogbo, nos preuves produits (essor.bj) et nos garanties S.A.R.L.',
        tag: 'S.A.R.L. · Zogbo',
      },
    ],
    bottomCtaTitle: 'Obtenez un chiffrage ferme en FCFA pour votre site web',
    bottomCtaSubtitle:
      'Décrivez votre projet en 2 minutes sur WhatsApp (+229 90 11 84 43) ou vérifiez nos conditions contractuelles en ligne avant de décider.',
    serviceTypeSchema: 'Tarification et devis de création de site web au Bénin (2026)',
    serviceOfferDescription:
      'Grille tarifaire transparente de création de sites web au Bénin en 2026 : Site Vitrine Pro 125 000 FCFA, E-Commerce Mobile Money 150 000 FCFA, Application Web dès 250 000 FCFA, payable comptant 50/50 ou via le paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS.',
  },

  'formation-developpement-web-cotonou-benin': {
    slug: 'formation-developpement-web-cotonou-benin',
    path: '/formation-developpement-web-cotonou-benin',
    packSlug: 'vitrine',
    packName: 'Formation Développement Web MICODÉ Cotonou',
    startingPriceNumber: 45000,
    breadcrumbLabel: 'Formation développement web à Cotonou',
    seoTitle: 'Formation développement web Cotonou (MICODÉ) | MIDEESSI',
    seoDescription:
      'Formation développement web & IA à Cotonou et en ligne : Programme MICODÉ 45 000 FCFA (3 mois en direct 72 h + 3 mois stage), PC ou smartphone, et guides PDF dès 2 000 FCFA.',
    seoKeywords: [
      'formation développement web cotonou bénin',
      'apprendre à coder au bénin',
      'formation informatique cotonou 45000 fcfa',
      'programme MICODÉ MIDEESSI',
      'formation développement web smartphone pc bénin',
      'stage développement web cotonou',
      'guides pdf cybersécurité linux bénin',
    ],
    eyebrow: 'Formations Tech · Cotonou & En ligne',
    heroTitle: 'Formation développement web & IA à Cotonou et au Bénin',
    heroAccent: 'Programme MICODÉ à 45 000 FCFA : 3 mois en direct + 3 mois de stage.',
    heroSubtitle:
      'Apprenez à concevoir, coder et déployer de vraies applications web avec l’IA sans copier-coller aveugle : 72 heures de cours en direct (2 × 3 h/semaine), faisable sur PC ou smartphone, suivies de 3 mois de stage pratique sur projets réels chez MIDEESSI. Complétez votre montée en compétences avec notre bibliothèque de guides PDF Cybersécurité & Linux dès 2 000 FCFA.',
    whatsappHeroMessage:
      'Bonjour MIDEESSI, je souhaite m’inscrire ou avoir des informations sur la formation développement web MICODÉ à Cotonou / en ligne (45 000 FCFA, 3 mois + 3 mois de stage).',
    whatsappMidMessage:
      'Bonjour MIDEESSI, je souhaite connaître la prochaine cohorte MICODÉ (cohorte smartphone ou PC) et les modalités d’inscription à 5 000 FCFA + 15 000 FCFA/mois.',
    whatsappBottomMessage:
      'Bonjour MIDEESSI, je veux réserver ma place dans la prochaine cohorte MICODÉ ou découvrir vos guides PDF Cybersécurité & Linux.',
    contractHref: '/micode/inscription',
    highlights: [
      {
        label: 'Tarif accessible',
        value: '45 000 FCFA au total',
        note: 'Soit 15 000 FCFA/mois × 3 + 5 000 FCFA d’inscription via Mobile Money',
      },
      {
        label: 'Parcours complet 6 mois',
        value: '72 h direct + 3 mois stage',
        note: '2 séances de 3 h/semaine en direct + 3 mois de stage pratique chez MIDEESSI',
      },
      {
        label: 'PC ou Smartphone',
        value: '2 cohortes dédiées',
        note: 'Suivez la formation sur ordinateur ou smartphone + guides PDF dès 2 000 FCFA',
      },
    ],
    deliverablesTitle: 'Un parcours pratique orienté projets réels et employabilité',
    deliverablesSubtitle:
      'Conçu par les développeurs qui produisent des plateformes réelles à Cotonou (mideessi.com, essor.bj) : pas de théorie interminable, chaque mois se termine par une réalisation concrète publiée.',
    deliverables: [
      {
        title: 'Mois 1 · Les fondamentaux du web (24 h en direct)',
        detail:
          'Internet, DNS, serveurs, HTTP/HTTPS, conception d’interface mobile-first, HTML5 sémantique, CSS3 (Flexbox & Grid) et bases de logique JavaScript. Livrable : une page vitrine responsive mise en ligne.',
      },
      {
        title: 'Mois 2 · Coder vite avec l’IA en comprenant le code (24 h)',
        detail:
          'Découper un besoin, formuler un prompt technique précis, lire et déboguer le code généré, repérer les failles de sécurité courantes, structurer ses composants et publier sur Git & GitHub.',
      },
      {
        title: 'Mois 3 · Projet réel, backend, auth & soutenance (24 h)',
        detail:
          'Modélisation de base de données, requêtes CRUD/API, authentification et sessions sécurisées, tests sur smartphone/PC et soutenance en direct de votre application déployée devant le jury MIDEESSI.',
      },
      {
        title: 'Mois 4 à 6 · Stage pratique encadré chez MIDEESSI',
        detail:
          'Trois mois d’immersion pratique en télétravail sur des projets réels encadrés : vraies fonctionnalités, revues de code régulières, discipline d’équipe et bilan final de compétences.',
      },
      {
        title: 'Faisable sur ordinateur OU sur smartphone',
        detail:
          'Vous n’avez pas encore de PC ? Notre cohorte Smartphone vous permet de suivre les 72 h de cours, pratiquer le code et livrer vos projets depuis votre téléphone, aux côtés de la cohorte Ordinateur.',
      },
      {
        title: 'Bibliothèque de guides PDF Cybersécurité & Linux dès 2 000 FCFA',
        detail:
          'En complément du programme MICODÉ, accédez sur /librairies à des guides PDF pratiques rédigés en français (Linux, réseau, sécurité applicative, bonnes pratiques dev) accessibles dès 2 000 FCFA par Mobile Money.',
      },
    ],
    pricingTitle: 'Deux façons simples de vous former avec MIDEESSI',
    pricingSubtitle:
      'Inscription 100 % Mobile Money (MTN MoMo, Moov Money, Celtiis Cash et opérateurs UEMOA) sans barrière administrative inutile.',
    paymentOptions: [
      {
        badge: 'Option 01 · Programme MICODÉ (Mensuel)',
        title: 'Paiement mensuel MICODÉ (6 mois)',
        priceHeadline: '15 000 FCFA / mois × 3',
        scheduleLine: '5 000 FCFA de frais d’inscription Mobile Money + 3 mensualités de 15 000 FCFA (total formation : 45 000 FCFA, stage 3 mois inclus)',
        identityRule: 'Inscription immédiate en ligne · Paiement MTN MoMo, Moov Money, Celtiis Cash, Orange Money, Mixx / Free Money',
        bullets: [
          '72 heures de cours en direct (2 séances de 3 h par semaine pendant 3 mois) avec formateurs MIDEESSI',
          'Choix libre entre la cohorte Ordinateur et la cohorte Smartphone dès le formulaire d’inscription',
          '3 mois de stage pratique sur projets réels chez MIDEESSI inclus à l’issue de la soutenance',
          'Accompagnement communauté, revues de code et suivi de progression sur projets concrets',
        ],
        ctaLabel: 'S’inscrire à MICODÉ',
        ctaTo: '/micode/inscription',
        highlighted: true,
      },
      {
        badge: 'Option 02 · Intégral & Guides PDF',
        title: 'Paiement intégral MICODÉ ou Guides PDF',
        priceHeadline: '45 000 FCFA · Guides dès 2 000 FCFA',
        scheduleLine: 'Règlement en une fois de la scolarité MICODÉ sur /apprendre, ou achat à l’unité des guides PDF Cybersécurité & Linux sur /librairies',
        identityRule: 'Accès immédiat aux guides numériques après confirmation Mobile Money · Catalogue ouvert 24h/24',
        bullets: [
          'Option paiement intégral MICODÉ pour valider sereinement l’ensemble des 3 mois de formation en une seule étape',
          'Guides PDF pratiques Cybersécurité, Linux et fondamentaux du développement dès 2 000 FCFA sur /librairies',
          'Catalogue complet des parcours d’apprentissage et du programme détaillé consultable sur /apprendre',
          'Facturation transparente et support WhatsApp local (+229 90 11 84 43) basé à Zogbo, Cotonou',
        ],
        ctaLabel: 'Explorer les guides PDF',
        ctaTo: '/librairies',
      },
    ],
    sectorsTitle: 'À qui s’adressent nos formations tech à Cotonou et en ligne ?',
    sectorsSubtitle:
      'Que vous partiez de zéro ou que vous vouliez professionnaliser vos acquis, le programme est calibré pour produire des résultats vérifiables.',
    sectors: [
      {
        sector: 'Étudiants & Bacheliers (UAC, universités, écoles)',
        locationExample: 'Abomey-Calavi · Cotonou · Porto-Novo · Parakou',
        need: 'Passer des cours théoriques à la capacité réelle de livrer des sites et applications web en production.',
        solution: '72 h de pratique guidée + dépôt GitHub propre + 3 mois de stage pratique valorisable sur CV.',
        outcome: 'Portfolio concret, expérience d’équipe et premier projet déployé avant même la fin de l’année.',
      },
      {
        sector: 'Débutants motivés sans ordinateur portable',
        locationExample: 'Tout le Bénin & Afrique francophone',
        need: 'Ne plus repousser l’apprentissage du code faute de budget pour acheter un PC dès le premier jour.',
        solution: 'Cohorte Smartphone dédiée avec outils adaptés et accompagnement pas à pas par nos formateurs.',
        outcome: 'Montée en compétences immédiate dès 15 000 FCFA/mois et projets livrés depuis son téléphone.',
      },
      {
        sector: 'Reconversion professionnelle & Freelances digitaux',
        locationExample: 'Cotonou · Diaspora · UEMOA (Togo, CI, Sénégal)',
        need: 'Acquérir une compétence rentable (création web, apps IA, intégrations) compatible avec un emploi en journée.',
        solution: 'Rythme soutenable de 2 séances de 3 h/semaine en direct + exercices concrets et soutenance.',
        outcome: 'Autonomie pour facturer ses premiers sites clients ou intégrer une équipe tech.',
      },
      {
        sector: 'Curieux tech, Admins & Passionnés Cybersécurité / Linux',
        locationExample: 'Accès immédiat en ligne (/librairies)',
        need: 'Des supports clairs, structurés et en français sur Linux, la sécurité et les fondamentaux techniques.',
        solution: 'Bibliothèque numérique MIDEESSI avec guides PDF ciblés accessibles dès 2 000 FCFA par Mobile Money.',
        outcome: 'Références pratiques consultables hors-ligne à tout moment, même avec une connexion limitée.',
      },
    ],
    localCoverageTitle: 'Cours en direct depuis Cotonou, accessibles partout au Bénin et dans l’UEMOA',
    localCoverageIntro:
      'Le programme MICODÉ est piloté par l’équipe MIDEESSI TECH S.A.R.L. depuis Zogbo (Cotonou) avec suivi en ligne ouvert aux apprenants du Bénin, du Togo, de Côte d’Ivoire, du Sénégal, du Burkina Faso, du Congo et de la diaspora.',
    coveredZones: [
      'Cotonou & Abomey-Calavi (campus UAC, Godomey, Akpakpa, Zogbo, Fidjrossè)',
      'Porto-Novo, Ouidah, Bohicon, Abomey & Parakou',
      'Paiement Mobile Money multi-pays UEMOA (Bénin, Togo, Côte d’Ivoire, Sénégal, Burkina Faso, Congo)',
      'Suivi 100 % en ligne en direct avec rediffusions et encadrement stage en télétravail',
    ],
    processTitle: 'Votre parcours de l’inscription jusqu’au stage pratique',
    processSteps: [
      {
        step: '01',
        title: 'Inscription Mobile Money (5 000 FCFA)',
        duration: '3 minutes',
        description:
          'Remplissez le formulaire sur /micode/inscription, choisissez votre cohorte (PC ou Smartphone) et validez vos frais d’inscription via Mobile Money.',
      },
      {
        step: '02',
        title: '3 mois de cours en direct (72 h)',
        duration: 'Mois 1 à 3',
        description:
          'Suivez 2 séances de 3 h par semaine : fondamentaux HTML/CSS/JS, développement assisté par l’IA maîtrisé, backend et authentification.',
      },
      {
        step: '03',
        title: 'Soutenance de votre application',
        duration: 'Semaine 12',
        description:
          'Vous mettez votre projet final en production et présentez votre architecture et votre code en direct devant le jury MIDEESSI.',
      },
      {
        step: '04',
        title: '3 mois de stage pratique chez MIDEESSI',
        duration: 'Mois 4 à 6',
        description:
          'Vous rejoignez nos missions encadrées à distance avec revues de code régulières et bilan complet de compétences.',
      },
    ],
    faqTitle: 'Questions fréquentes — Formation développement web à Cotonou',
    faqSubtitle: 'Réponses directes sur le prix, le matériel requis, les horaires et le stage de 3 mois.',
    faqs: [
      {
        question: 'Combien coûte exactement la formation MICODÉ chez MIDEESSI ?',
        answer:
          'La formation complète MICODÉ coûte 45 000 FCFA pour les 3 mois de cours en direct (72 heures), réglable en 3 mensualités de 15 000 FCFA/mois (ou en intégralité), auxquels s’ajoutent 5 000 FCFA de frais d’inscription payables en ligne par Mobile Money. Les 3 mois de stage pratique chez MIDEESSI qui suivent la soutenance sont inclus dans le parcours.',
      },
      {
        question: 'Faut-il obligatoirement posséder un ordinateur pour suivre la formation ?',
        answer:
          'Non. Nous avons prévu deux cohortes dédiées : une cohorte Ordinateur et une cohorte Smartphone. Si vous n’avez pas encore de PC, vous pouvez apprendre, pratiquer et livrer vos projets web depuis votre smartphone Android ou iPhone avec la méthode enseignée par nos formateurs.',
      },
      {
        question: 'Je suis grand débutant et je n’ai jamais codé : puis-je rejoindre MICODÉ ?',
        answer:
          'Oui. Le Mois 1 reprend les bases depuis zéro : fonctionnement d’Internet, serveurs, structure d’interface, HTML5, CSS3 et logique JavaScript. Vous apprenez ensuite au Mois 2 à utiliser l’IA intelligemment en comprenant et vérifiant chaque ligne de code, avant de bâtir un projet complet au Mois 3.',
      },
      {
        question: 'Comment se déroule le stage pratique de 3 mois chez MIDEESSI ?',
        answer:
          'Après la validation de votre projet de fin de formation en Semaine 12, vous enchaînez sur 3 mois de stage pratique en télétravail au sein des projets encadrés de MIDEESSI : tâches concrètes, revues de code par l’équipe technique, organisation professionnelle et bilan final documenté.',
      },
      {
        question: 'Que trouve-t-on dans la bibliothèque de guides PDF dès 2 000 FCFA ?',
        answer:
          'Sur la page /librairies, MIDEESSI propose des guides PDF pratiques en français dédiés à la cybersécurité, à Linux, aux réseaux et aux fondamentaux du développement. Ils sont accessibles dès 2 000 FCFA via Mobile Money et consultables immédiatement après achat pour renforcer votre culture technique à votre rythme.',
      },
      {
        question: 'Comment payer depuis le Bénin ou un autre pays d’Afrique de l’Ouest ?',
        answer:
          'L’inscription en ligne sur /micode/inscription et les achats de guides sur /librairies acceptent les principaux opérateurs Mobile Money : MTN MoMo, Moov Money et Celtiis Cash au Bénin, ainsi que Mixx/T-Money, Flooz, Orange Money et Free Money au Togo, en Côte d’Ivoire, au Sénégal, au Burkina Faso et au Congo.',
      },
    ],
    relatedLinks: [
      {
        to: '/apprendre',
        title: 'Découvrir l’espace Apprendre & MICODÉ',
        description: 'Consultez le programme détaillé mois par mois, le calendrier des séances et les parcours disponibles.',
        tag: 'Programme 6 mois',
      },
      {
        to: '/librairies',
        title: 'Bibliothèque de guides PDF Cybersécurité & Linux',
        description: 'Guides pratiques en français dès 2 000 FCFA payables par Mobile Money avec accès immédiat.',
        tag: 'Dès 2 000 FCFA',
      },
      {
        to: '/agence-web-cotonou-benin',
        title: 'Agence Web & Studio Logiciel MIDEESSI',
        description: 'Découvrez l’entreprise qui porte MICODÉ à Cotonou : création web, e-commerce Mobile Money et essor.bj.',
        tag: 'MIDEESSI TECH S.A.R.L.',
      },
    ],
    bottomCtaTitle: 'Lancez votre carrière en développement web dès la prochaine cohorte',
    bottomCtaSubtitle:
      'Inscrivez-vous en 3 minutes sur /micode/inscription (5 000 FCFA d’inscription + 15 000 FCFA/mois) ou écrivez-nous sur WhatsApp (+229 90 11 84 43) pour toute question.',
    serviceTypeSchema: 'Formation professionnelle en développement web et IA (Programme MICODÉ) à Cotonou et en ligne',
    serviceOfferDescription:
      'Programme MICODÉ : 3 mois de formation développement web & IA en direct (72 heures, 2×3 h/semaine, sur PC ou smartphone) + 3 mois de stage pratique chez MIDEESSI à 45 000 FCFA (15 000 FCFA/mois + 5 000 FCFA inscription), et guides PDF Cybersécurité & Linux dès 2 000 FCFA.',
  },

  'agence-web-cotonou-benin': {
    slug: 'agence-web-cotonou-benin',
    path: '/agence-web-cotonou-benin',
    packSlug: 'vitrine',
    packName: 'Agence Web & Studio Logiciel Cotonou Bénin',
    startingPriceNumber: 125000,
    breadcrumbLabel: 'Agence web à Cotonou & au Bénin',
    seoTitle: 'Agence web Cotonou & Bénin | MIDEESSI TECH S.A.R.L.',
    seoDescription:
      'MIDEESSI TECH S.A.R.L., agence web et studio logiciel à Zogbo, Cotonou (Capital 3M FCFA, e-MECeF). Sites web, e-commerce Mobile Money, apps métier, essor.bj & MICODÉ.',
    seoKeywords: [
      'agence web cotonou bénin',
      'agence digitale cotonou zogbo',
      'studio logiciel bénin',
      'MIDEESSI TECH SARL cotonou',
      'meilleure agence création site web bénin',
      'développement web e-commerce mobile money bénin',
      'essor.bj billetterie bénin',
    ],
    eyebrow: 'Agence Web & Studio Logiciel · Zogbo, Cotonou',
    heroTitle: 'Agence web & studio logiciel à Cotonou, pour tout le Bénin',
    heroAccent: 'MIDEESSI TECH S.A.R.L. : sites web, Mobile Money, apps métier & formations.',
    heroSubtitle:
      'Immatriculée à Cotonou (Zogbo, Capital 3 000 000 FCFA, RCCM RB/COT/26 B 43411, IFU 3202688549855, facturation normalisée e-MECeF), MIDEESSI accompagne les PME, commerces, institutions et entrepreneurs de Cotonou, Abomey-Calavi, Porto-Novo, Parakou et de la diaspora sur des produits numériques concrets et durables.',
    whatsappHeroMessage:
      'Bonjour MIDEESSI TECH S.A.R.L., je recherche une agence web fiable à Cotonou / au Bénin pour mon projet digital. Pouvons-nous en discuter ?',
    whatsappMidMessage:
      'Bonjour MIDEESSI, je souhaite comparer vos formules agence (Paiement Comptant Express ou paiement fractionné MIDEESSI ACCÈS en 3 tranches).',
    whatsappBottomMessage:
      'Bonjour MIDEESSI, je souhaite planifier un échange WhatsApp ou un rendez-vous à votre bureau de Zogbo (Cotonou) pour lancer mon projet.',
    contractHref: '/acces/contrat?pack=vitrine',
    highlights: [
      {
        label: 'S.A.R.L. immatriculée',
        value: 'Capital 3 000 000 FCFA',
        note: 'Zogbo, Cotonou · RCCM RB/COT/26 B 43411 · IFU 3202688549855 · e-MECeF',
      },
      {
        label: 'Offre 360° mesurable',
        value: 'Dès 125 000 FCFA',
        note: 'Sites vitrines, E-Commerce Mobile Money, Apps métier, essor.bj & MICODÉ',
      },
      {
        label: 'Proximité & conformité',
        value: 'Bénin & Diaspora',
        note: 'Bureau physique à Cotonou, contrats écrits OHADA & conformité APDP',
      },
    ],
    deliverablesTitle: 'Tous les pôles d’expertise de notre studio digital à Cotonou',
    deliverablesSubtitle:
      'Plus qu’un simple prestataire de vitrines, MIDEESSI TECH S.A.R.L. réunit ingénierie web, encaissements locaux Mobile Money, produits propres et formation des talents béninois.',
    deliverables: [
      {
        title: 'Création de sites web professionnels (dès 125 000 FCFA)',
        detail:
          'Sites vitrines et portfolios 5–7 pages conçus mobile-first pour la 4G béninoise, orientés prise de contact WhatsApp et référencement local Google, livrés en 3 à 5 jours ouvrés.',
      },
      {
        title: 'Boutiques E-Commerce Mobile Money (dès 150 000 FCFA)',
        detail:
          'Vente en ligne 24h/24 avec intégration native FedaPay / Kkiapay (MTN MoMo, Moov Money, Wave, Celtiis Cash, Visa/Mastercard), livraison par quartier et gestion autonome depuis smartphone.',
      },
      {
        title: 'Applications web métier & automatisations IA (dès 250 000 FCFA)',
        detail:
          'Portails multi-utilisateurs, gestion de dossiers/scolarité/immobilier, tableaux de bord temps réel, exports Excel/PDF et assistants WhatsApp IA développés sur architecture moderne sécurisée.',
      },
      {
        title: 'Billetterie événementielle ESSOR (essor.bj)',
        detail:
          'Notre plateforme produit conçue à Cotonou : création d’événement par lecture IA d’affiche (Bléhoun), billetterie QR Code anti-fraude payable en Mobile Money et mécanique interactive CachePass.',
      },
      {
        title: 'Formations tech MICODÉ & Bibliothèque PDF',
        detail:
          'Transfert concret de compétences au Bénin avec le programme MICODÉ (3 mois en direct 72 h + 3 mois stage à 45 000 FCFA) et des guides PDF Cybersécurité & Linux dès 2 000 FCFA.',
      },
      {
        title: 'Cadre juridique OHADA, e-MECeF & protection APDP',
        detail:
          'Contrats écrits clairs, factures normalisées e-MECeF conformes DGI Bénin, respect du Code du Numérique (APDP, Loi n° 2017-20) et support réactif au bureau de Zogbo ou sur WhatsApp.',
      },
    ],
    pricingTitle: 'Des conditions transparentes adaptées aux entreprises béninoises',
    pricingSubtitle:
      'Avec MIDEESSI TECH S.A.R.L., vous connaissez le montant ferme en FCFA, le délai exact et vos droits de propriété avant tout premier paiement.',
    paymentOptions: [
      {
        badge: 'Option 01 · Comptant Express',
        title: 'Paiement Comptant Express ou Jalons',
        priceHeadline: 'Dès 125 000 FCFA',
        scheduleLine: 'Intégral ou 50/50 sur sites web & e-commerce · Jalons 40 / 30 / 30 % sur plateformes sur mesure',
        identityRule: 'Zéro pièce d’identité demandée en paiement comptant',
        bullets: [
          'Démarrage rapide dès validation du devis écrit et du premier règlement',
          'Propriété intégrale du code source, des accès et du domaine transférée dès le solde',
          'Règlement Mobile Money (MTN MoMo, Moov, Wave, Celtiis), virement bancaire ou espèces à Zogbo',
          'Facture normalisée e-MECeF et contrat S.A.R.L. adaptés aux PME, cabinets et ONG',
        ],
        ctaLabel: 'Choisir le comptant',
        ctaTo: '/acces/contrat?pack=vitrine&mode=cash',
      },
      {
        badge: 'Option 02 · MIDEESSI ACCÈS',
        title: 'Paiement fractionné en 3 tranches',
        priceHeadline: '1er versement dès 50 000 FCFA',
        scheduleLine: '3 tranches espacées de 30 jours sur Vitrine (125k), E-Commerce (150k) ou App Web V1 (250k)',
        identityRule: 'Paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS + pièce filigranée APDP (purgée ≤ 6 mois après solde)',
        bullets: [
          'Mise en ligne immédiate après validation de votre aperçu privé sans attendre la dernière tranche',
          'Tarif forfaitaire de base strictement identique au paiement comptant, confirmé par écrit',
          'Contrat électronique en 7 articles horodaté (SHA-256) avec réserve de propriété technique temporaire',
          'Transfert complet de tous les accès et du nom de domaine sous 5 jours ouvrés après la 3e tranche',
        ],
        ctaLabel: 'Découvrir MIDEESSI ACCÈS',
        ctaTo: '/acces/contrat?pack=vitrine&mode=installment',
        highlighted: true,
      },
    ],
    sectorsTitle: 'Pourquoi les dirigeants béninois choisissent MIDEESSI TECH S.A.R.L.',
    sectorsSubtitle:
      'Nous travaillons avec des profils exigeants qui veulent un partenaire technique local joignable, immatriculé et capable de livrer vite.',
    sectors: [
      {
        sector: 'PME, Cabinets & Sociétés de services',
        locationExample: 'Cotonou (Ganhi, Haie Vive, Akpakpa, Fidjrossè)',
        need: 'Un prestataire légalement constitué capable de signer un contrat clair, facturer en e-MECeF et livrer dans les délais.',
        solution: 'Interlocuteur dédié à Zogbo, design sobre V3 orienté conversion, livraison en 3 à 5 jours et maintenance optionnelle.',
        outcome: 'Image professionnelle solide auprès des clients, banques et donneurs d’ordres.',
      },
      {
        sector: 'Commerçants, Marques & Promoteurs d’événements',
        locationExample: 'Cotonou · Abomey-Calavi · Porto-Novo',
        need: 'Encaisser facilement par Mobile Money des produits physiques ou des billets d’événements sans bricolage manuel.',
        solution: 'Boutiques E-Commerce FedaPay/Kkiapay ou billetterie événementielle QR Code sur notre plateforme essor.bj.',
        outcome: 'Ventes encaissées automatiquement 24h/24 et suivi comptable propre en FCFA.',
      },
      {
        sector: 'Écoles, ONG, Immobilier & Institutions',
        locationExample: 'Abomey-Calavi · Parakou · National',
        need: 'Digitaliser les inscriptions, suivis de dossiers ou paiements tout en respectant la protection des données (APDP).',
        solution: 'Applications web multi-rôles sécurisées, exports Excel/PDF et hébergement résilient adapté à la 4G.',
        outcome: 'Opérations centralisées et traçabilité fiable pour la direction et les partenaires.',
      },
      {
        sector: 'Entrepreneurs de la diaspora béninoise',
        locationExample: 'France · Belgique · Canada · États-Unis',
        need: 'Piloter un lancement commercial ou technologique au Bénin avec une équipe sérieuse, transparente et vérifiable sur place.',
        solution: 'Points visio/WhatsApp réguliers, aperçus privés en ligne, paiements internationaux ou locaux et contrat horodaté.',
        outcome: 'Exécution fluide à distance avec un studio logiciel réellement implanté à Cotonou.',
      },
    ],
    localCoverageTitle: 'Implantée à Zogbo (Cotonou), active sur tout le Bénin et la diaspora',
    localCoverageIntro:
      'Vous pouvez nous rencontrer sur rendez-vous à notre siège d’Îlot 1953, Parcelle O, Zogbo (9e arrondissement de Cotonou) ou collaborer 100 % à distance via WhatsApp et visioconférence.',
    coveredZones: [
      'Cotonou (Zogbo, Ganhi, Haie Vive, Cadjèhoun, Akpakpa, Fidjrossè, Kouhounou)',
      'Abomey-Calavi (Godomey, Calavi-Centre, Akassato, Togba, Cocotomey)',
      'Porto-Novo & Sèmè-Kpodji',
      'Ouidah, Allada, Bohicon & Abomey',
      'Parakou, Natitingou & tout le Nord-Bénin',
      'Diaspora béninoise & partenaires UEMOA (Togo, Côte d’Ivoire, Sénégal)',
    ],
    processTitle: 'Comment se déroule une collaboration avec notre agence',
    processSteps: [
      {
        step: '01',
        title: 'Diagnostic WhatsApp ou RDV Zogbo',
        duration: '15 à 30 min',
        description:
          'Nous clarifions vos objectifs, votre cible et le bon format (vitrine, e-commerce, app métier ou essor.bj) sans jargon inutile.',
      },
      {
        step: '02',
        title: 'Proposition ferme & cadre écrit',
        duration: 'Sous 24 h',
        description:
          'Devis clair en FCFA, calendrier précis et choix libre entre Paiement Comptant Express (zéro pièce d’identité) et MIDEESSI ACCÈS.',
      },
      {
        step: '03',
        title: 'Conception, développement & recette',
        duration: '3 à 21 jours',
        description:
          'Validation sur lien privé avec 2 séries de retouches incluses, tests 4G sur smartphone et vérifications Mobile Money / SEO.',
      },
      {
        step: '04',
        title: 'Lancement, e-MECeF & suivi durable',
        duration: 'Mise en ligne',
        description:
          'Déploiement sur votre domaine, facture normalisée e-MECeF, remise documentée des accès et support maintenance optionnel.',
      },
    ],
    faqTitle: 'Questions fréquentes — Agence web MIDEESSI à Cotonou',
    faqSubtitle: 'Vérifiez notre immatriculation, nos preuves techniques et nos garanties avant de choisir votre agence au Bénin.',
    faqs: [
      {
        question: 'Comment vérifier l’existence légale de MIDEESSI TECH S.A.R.L. à Cotonou ?',
        answer:
          'MIDEESSI TECH S.A.R.L. est une société à responsabilité limitée au capital de 3 000 000 FCFA, immatriculée au RCCM sous le numéro RB/COT/26 B 43411 et titulaire de l’IFU 3202688549855. Notre siège social est situé à Îlot 1953, Parcelle O, Zogbo (9e arrondissement de Cotonou) et toutes nos prestations donnent lieu à une facturation normalisée e-MECeF.',
      },
      {
        question: 'Qu’est-ce qui distingue MIDEESSI des freelances ou agences classiques au Bénin ?',
        answer:
          'Nous combinons la réactivité d’un studio logiciel moderne (livraison 3 à 5 jours pour une vitrine, 7 à 10 jours pour un e-commerce) avec la solidité d’une S.A.R.L. structurée : tarifs publiés en FCFA, preuves produits réelles comme la billetterie essor.bj, conformité APDP, factures e-MECeF et possibilité de régler via le paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS.',
      },
      {
        question: 'Intervenez-vous uniquement à Cotonou ou aussi à Calavi, Porto-Novo, Parakou et pour la diaspora ?',
        answer:
          'Nous intervenons dans tout le Bénin et pour la diaspora. Dans le Grand Nokoué (Cotonou, Abomey-Calavi, Sèmè-Kpodji, Porto-Novo), nous pouvons échanger sur rendez-vous à Zogbo ou dans vos locaux. Pour Parakou, Bohicon, Ouidah et les clients basés en Europe ou en Amérique du Nord, tout le processus (brief, aperçu privé, contrat, paiement et livraison) est fluide à distance.',
      },
      {
        question: 'Qu’est-ce que la plateforme essor.bj développée par MIDEESSI ?',
        answer:
          'essor.bj est notre solution de billetterie événementielle nouvelle génération conçue par le laboratoire MIDEESSI à Cotonou : lecture automatique d’affiche par IA (Bléhoun), vente de tickets par MTN MoMo, Moov Money et Celtiis Cash avec QR Code anti-fraude et jeu interactif CachePass. Elle démontre concrètement notre maîtrise des paiements Mobile Money et de l’ingénierie temps réel.',
      },
      {
        question: 'Est-ce que MIDEESSI forme aussi les équipes ou jeunes développeurs au Bénin ?',
        answer:
          'Oui. Au-delà de nos prestations agence, nous pilotons le programme MICODÉ (3 mois de formation développement web & IA en direct — 72 h — suivis de 3 mois de stage pratique à 45 000 FCFA, sur PC ou smartphone) ainsi qu’une bibliothèque de guides PDF Cybersécurité & Linux dès 2 000 FCFA.',
      },
      {
        question: 'Quels sont vos horaires d’ouverture et comment vous contacter rapidement ?',
        answer:
          'Notre équipe est joignable du lundi au vendredi de 08h00 à 18h00 et le samedi de 09h00 à 14h00 sur WhatsApp Business (+229 90 11 84 43), par téléphone (+229 01 64 40 96 91) ou par email (contact@mideessi.com), ainsi que sur rendez-vous au bureau de Zogbo, Cotonou.',
      },
    ],
    relatedLinks: [
      {
        to: '/prix-site-web-benin',
        title: 'Prix d’un site web au Bénin en 2026',
        description: 'Consultez notre barème transparent en FCFA : vitrine 125k, e-commerce 150k, app web dès 250k et maintenance.',
        tag: 'Tarifs FCFA 2026',
      },
      {
        to: '/site-ecommerce-mobile-money-benin',
        title: 'Site E-Commerce Mobile Money au Bénin',
        description: 'Encaissez MTN MoMo, Moov Money, Wave et cartes diaspora avec livraison par quartier.',
        tag: 'Dès 150 000 FCFA',
      },
      {
        to: '/formation-developpement-web-cotonou-benin',
        title: 'Formation Développement Web MICODÉ',
        description: '3 mois de cours en direct + 3 mois de stage pratique à 45 000 FCFA, sur PC ou smartphone.',
        tag: 'MICODÉ · Cotonou',
      },
    ],
    bottomCtaTitle: 'Confiez votre projet digital à une agence web immatriculée à Cotonou',
    bottomCtaSubtitle:
      'Écrivez-nous directement sur WhatsApp (+229 90 11 84 43) pour un premier diagnostic gratuit ou passez nous rencontrer sur rendez-vous à Zogbo.',
    serviceTypeSchema: 'Agence web, développement logiciel, e-commerce Mobile Money et formation tech à Cotonou (Bénin)',
    serviceOfferDescription:
      'MIDEESSI TECH S.A.R.L., agence web et studio logiciel à Zogbo, Cotonou (Bénin) : création de sites web dès 125 000 FCFA, boutiques E-Commerce Mobile Money dès 150 000 FCFA, applications web sur mesure dès 250 000 FCFA, billetterie essor.bj et formations MICODÉ.',
  },
};

export const LOCAL_SEO_PAGE_LIST: LocalSeoPageConfig[] = [
  LOCAL_SEO_PAGES['creation-site-web-cotonou'],
  LOCAL_SEO_PAGES['site-ecommerce-mobile-money-benin'],
  LOCAL_SEO_PAGES['application-web-benin'],
  LOCAL_SEO_PAGES['prix-site-web-benin'],
  LOCAL_SEO_PAGES['formation-developpement-web-cotonou-benin'],
  LOCAL_SEO_PAGES['agence-web-cotonou-benin'],
];

export function buildLocalSeoWhatsAppUrl(message: string): string {
  return buildWhatsAppAccesUrl(message);
}

export function buildLocalSeoStructuredData(page: LocalSeoPageConfig): Record<string, unknown> {
  const siteUrl = 'https://mideessi.com';
  const pageUrl = `${siteUrl}${page.path}`;

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'ProfessionalService',
      '@id': `${siteUrl}/#local-business`,
      name: 'MIDEESSI TECH S.A.R.L.',
      alternateName: 'MIDEESSI Web',
      url: siteUrl,
      logo: `${siteUrl}/logo.png`,
      image: `${siteUrl}/og/solutions.jpg`,
      description:
        'Agence web et studio logiciel à Cotonou (Bénin) spécialisé dans la création de sites web professionnels, boutiques e-commerce Mobile Money (MTN MoMo, Moov, Wave), applications web sur mesure, billetterie essor.bj et formations tech MICODÉ.',
      telephone: '+2290164409691',
      email: 'contact@mideessi.com',
      taxID: '3202688549855',
      priceRange: '45 000 FCFA - 2 500 000 FCFA',
      currenciesAccepted: 'XOF',
      paymentAccepted: 'MTN MoMo, Moov Money, Wave, Celtiis Cash, Virement bancaire, Espèces',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Îlot 1953, Parcelle O, Zogbo, 9e arrondissement',
        addressLocality: 'Cotonou',
        addressRegion: 'Littoral',
        addressCountry: 'BJ',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 6.391991,
        longitude: 2.392571,
      },
      areaServed: [
        { '@type': 'City', name: 'Cotonou' },
        { '@type': 'City', name: 'Abomey-Calavi' },
        { '@type': 'City', name: 'Porto-Novo' },
        { '@type': 'City', name: 'Parakou' },
        { '@type': 'Country', name: 'Bénin' },
      ],
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '08:00',
          closes: '18:00',
        },
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Saturday'],
          opens: '09:00',
          closes: '14:00',
        },
      ],
      founder: {
        '@type': 'Person',
        name: 'Vivotin Medessi COOVI',
      },
      sameAs: [
        'https://www.instagram.com/mideessiofficiel_/',
        'https://www.facebook.com/profile.php?id=61578393594703',
        'https://g.page/r/CecvSRn1DgfsEBM/review',
      ],
    },
    {
      '@type': 'Service',
      '@id': `${pageUrl}#service`,
      name: page.serviceTypeSchema,
      serviceType: page.serviceTypeSchema,
      description: page.serviceOfferDescription,
      url: pageUrl,
      provider: {
        '@id': `${siteUrl}/#local-business`,
      },
      areaServed: [
        { '@type': 'City', name: 'Cotonou' },
        { '@type': 'City', name: 'Abomey-Calavi' },
        { '@type': 'City', name: 'Porto-Novo' },
        { '@type': 'City', name: 'Parakou' },
        { '@type': 'Country', name: 'Bénin' },
      ],
      offers: {
        '@type': 'Offer',
        url: `${siteUrl}${page.contractHref}`,
        price: String(page.startingPriceNumber),
        priceCurrency: 'XOF',
        availability: 'https://schema.org/InStock',
        description: page.serviceOfferDescription,
        seller: {
          '@id': `${siteUrl}/#local-business`,
        },
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Accueil',
          item: siteUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: page.slug === 'formation-developpement-web-cotonou-benin' ? 'Apprendre' : 'MIDEESSI ACCÈS',
          item:
            page.slug === 'formation-developpement-web-cotonou-benin'
              ? `${siteUrl}/apprendre`
              : `${siteUrl}/acces`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: page.breadcrumbLabel,
          item: pageUrl,
        },
      ],
    },
  ];

  if (page.slug === 'formation-developpement-web-cotonou-benin') {
    graph.push({
      '@type': 'Course',
      '@id': `${pageUrl}#course-micode`,
      name: 'MICODÉ — Formation Développement Web & IA (3 mois en direct + 3 mois stage)',
      description:
        'Programme MICODÉ par MIDEESSI TECH S.A.R.L. : 3 mois de formation développement web et IA en direct (72 heures, 2×3 h/semaine, faisable sur PC ou smartphone) suivis de 3 mois de stage pratique sur projets réels à Cotonou et en ligne.',
      url: `${siteUrl}/micode/programme`,
      inLanguage: 'fr',
      educationalLevel: 'Débutant à intermédiaire',
      timeRequired: 'P6M',
      provider: {
        '@id': `${siteUrl}/#local-business`,
      },
      hasCourseInstance: [
        {
          '@type': 'CourseInstance',
          courseMode: ['online', 'onsite'],
          courseWorkload: 'PT72H',
          inLanguage: 'fr',
          location: {
            '@type': 'Place',
            name: 'Cotonou (Zogbo) & en ligne',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Îlot 1953, Parcelle O, Zogbo, 9e arrondissement',
              addressLocality: 'Cotonou',
              addressRegion: 'Littoral',
              addressCountry: 'BJ',
            },
          },
        },
      ],
      offers: {
        '@type': 'Offer',
        url: `${siteUrl}/micode/inscription`,
        price: '45000',
        priceCurrency: 'XOF',
        category: 'Paid',
        availability: 'https://schema.org/InStock',
        description:
          'Programme MICODÉ complet : 45 000 FCFA (soit 15 000 FCFA/mois pendant 3 mois + 5 000 FCFA de frais d’inscription via Mobile Money), incluant 3 mois de cours en direct (72 h) et 3 mois de stage pratique chez MIDEESSI.',
        seller: {
          '@id': `${siteUrl}/#local-business`,
        },
      },
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
