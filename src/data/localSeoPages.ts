import { ACCES_WHATSAPP_DISPLAY, type AccesPackSlug, buildWhatsAppAccesUrl } from './accesOffer';

export type LocalSeoPageSlug =
  | 'creation-site-web-cotonou'
  | 'site-ecommerce-mobile-money-benin'
  | 'application-web-benin';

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
        to: '/site-ecommerce-mobile-money-benin',
        title: 'Site E-Commerce Mobile Money au Bénin',
        description: 'Vendez en ligne avec MTN MoMo, Moov Money, Wave, frais de livraison par quartier et commande WhatsApp.',
        tag: 'Dès 150 000 FCFA · 7–10 j',
      },
      {
        to: '/application-web-benin',
        title: 'Application Web & Plateforme Métier au Bénin',
        description: 'Portails multi-utilisateurs, gestion interne, intégration FedaPay, exports Excel et automatisations IA.',
        tag: 'Dès 250 000 FCFA · 14–21 j',
      },
      {
        to: '/acces',
        title: 'Découvrir le programme MIDEESSI ACCÈS',
        description: 'Aperçus interactifs, parcours complet en 6 étapes et modalités du paiement fractionné en 3 tranches.',
        tag: 'Paiement en 3 tranches',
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
        to: '/creation-site-web-cotonou',
        title: 'Création de site vitrine à Cotonou',
        description: 'Besoin avant tout de présenter votre entreprise, cabinet ou commerce en 3 à 5 jours ouvrés ?',
        tag: 'Dès 125 000 FCFA · 3–5 j',
      },
      {
        to: '/application-web-benin',
        title: 'Application Web & Plateforme sur mesure',
        description: 'Marketplace multi-vendeurs, gestion de stock avancée, portail revendeurs ou plateforme SaaS.',
        tag: 'Dès 250 000 FCFA · 14–21 j',
      },
      {
        to: '/acces/contrat?pack=e-commerce',
        title: 'Lire le contrat MIDEESSI ACCÈS E-Commerce',
        description: 'Comparez Comptant Express (zéro pièce d’identité) et paiement fractionné en 3 tranches avant de vous engager.',
        tag: 'Contrat 7 articles',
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
        to: '/creation-site-web-cotonou',
        title: 'Création de site vitrine à Cotonou',
        description: 'Besoin d’une présence corporate crédible et rapide avant de déployer un outil métier complet ?',
        tag: 'Dès 125 000 FCFA · 3–5 j',
      },
      {
        to: '/site-ecommerce-mobile-money-benin',
        title: 'Site E-Commerce Mobile Money au Bénin',
        description: 'Boutique en ligne complète avec MTN MoMo, Moov Money, Wave et logistique par quartier.',
        tag: 'Dès 150 000 FCFA · 7–10 j',
      },
      {
        to: '/acces',
        title: 'Découvrir MIDEESSI ACCÈS & nos formules',
        description: 'Comparez nos packs, consultez le parcours en 6 étapes et préparez votre dossier en ligne.',
        tag: 'Comptant ou 3 tranches',
      },
    ],
    bottomCtaTitle: 'Transformez vos processus internes en plateforme web fiable',
    bottomCtaSubtitle:
      'Partagez votre besoin sur WhatsApp (+229 90 11 84 43) : nous organisons un cadrage technique clair sous 24 h ouvrées avec estimation chiffrée en FCFA.',
    serviceTypeSchema: 'Développement d’application web et plateforme métier sur mesure au Bénin',
    serviceOfferDescription:
      'Développement d’application web multi-utilisateurs sur mesure au Bénin avec gestion des rôles, intégration FedaPay/Kkiapay, tableaux de bord, exports Excel/PDF et automatisations IA.',
  },
};

export const LOCAL_SEO_PAGE_LIST: LocalSeoPageConfig[] = [
  LOCAL_SEO_PAGES['creation-site-web-cotonou'],
  LOCAL_SEO_PAGES['site-ecommerce-mobile-money-benin'],
  LOCAL_SEO_PAGES['application-web-benin'],
];

export function buildLocalSeoWhatsAppUrl(message: string): string {
  return buildWhatsAppAccesUrl(message);
}

export function buildLocalSeoStructuredData(page: LocalSeoPageConfig): Record<string, unknown> {
  const siteUrl = 'https://mideessi.com';
  const pageUrl = `${siteUrl}${page.path}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfessionalService',
        '@id': `${siteUrl}/#local-business`,
        name: 'MIDEESSI TECH S.A.R.L.',
        alternateName: 'MIDEESSI Web',
        url: siteUrl,
        logo: `${siteUrl}/logo.png`,
        image: `${siteUrl}/og/solutions.jpg`,
        description:
          'Agence web et studio logiciel à Cotonou (Bénin) spécialisé dans la création de sites web professionnels, boutiques e-commerce Mobile Money (MTN MoMo, Moov, Wave), applications web sur mesure et automatisations IA.',
        telephone: '+2290164409691',
        email: 'contact@mideessi.com',
        taxID: '3202688549855',
        priceRange: '125 000 FCFA - 2 500 000 FCFA',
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
          latitude: 6.3703,
          longitude: 2.3912,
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
            opens: '08:30',
            closes: '18:30',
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
          'https://www.facebook.com/profile.php?id=61578393594703',
          'https://linkedin.com/company/mideessi',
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
            name: 'MIDEESSI ACCÈS',
            item: `${siteUrl}/acces`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: page.breadcrumbLabel,
            item: pageUrl,
          },
        ],
      },
    ],
  };
}
