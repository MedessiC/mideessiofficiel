import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Printer,
  Copy,
  Check,
  Plus,
  Trash2,
  RefreshCw,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  Eye,
  Edit3,
  AlertCircle,
} from 'lucide-react';

interface QuoteLine {
  id: string;
  title: string;
  description: string;
  amount: number;
  included: boolean;
}

interface QuoteState {
  reference: string;
  dateIso: string;
  validity: string;
  deliveryDelay: string;
  projectName: string;
  zoneActivity: string;
  shortObject: string;
  lines: QuoteLine[];
  enableCash: boolean;
  enableAcces3: boolean;
  enableAcces6: boolean;
  customCashStart: number | null;
  customCashDelivery: number | null;
  customAcces3Upfront: number | null;
  customAcces3Monthly: number | null;
  customAcces6Upfront: number | null;
  customAcces6Monthly: number | null;
  enableMaintenance: boolean;
  maintenanceMonthly: number;
  maintenanceDetails: string;
  prerequisites: string;
}

type PresetId = 'vitrine' | 'ecommerce' | 'webapp' | 'sur-mesure' | 'vierge';

interface PresetDefinition {
  id: PresetId;
  label: string;
  deliveryDelay: string;
  projectName: string;
  zoneActivity: string;
  shortObject: string;
  lines: Array<{ title: string; description: string; amount: number; included: boolean }>;
  enableCash: boolean;
  enableAcces3: boolean;
  enableAcces6: boolean;
  enableMaintenance: boolean;
  maintenanceMonthly: number;
  maintenanceDetails: string;
  prerequisites: string;
}

const MAINTENANCE_TIERS = [15000, 25000, 45000] as const;

const PRESETS: PresetDefinition[] = [
  {
    id: 'vitrine',
    label: 'Site Vitrine Pro (125 000 FCFA)',
    deliveryDelay: '3 à 5 jours ouvrés',
    projectName: 'Site Vitrine Entreprise',
    zoneActivity: 'Cotonou, Bénin · Présentation commerciale',
    shortObject: 'Site vitrine professionnel 5 à 7 pages, mobile-first & contact WhatsApp',
    lines: [
      {
        title: 'Conception éditoriale & design sur mesure',
        description:
          'Maquette responsive mobile & ordinateur aux couleurs de votre marque, structure 5 à 7 pages orientée conversion.',
        amount: 45000,
        included: false,
      },
      {
        title: 'Développement web & intégration WhatsApp',
        description:
          'Pages Accueil, Services, À propos, Réalisations et Contact avec formulaire intelligent et bouton WhatsApp direct.',
        amount: 55000,
        included: false,
      },
      {
        title: 'Optimisation SEO local & performance Google',
        description:
          'Structure sémantique, balises métadonnées, vitesse de chargement optimisée et indexation Google.',
        amount: 25000,
        included: false,
      },
      {
        title: 'Mise en ligne, domaine .com & prise en main',
        description:
          'Nom de domaine .com (1re année), hébergement SSL sécurisé, aperçu privé testable et 2 séries d’ajustements.',
        amount: 0,
        included: true,
      },
    ],
    enableCash: true,
    enableAcces3: true,
    enableAcces6: false,
    enableMaintenance: true,
    maintenanceMonthly: 15000,
    maintenanceDetails: 'sauvegardes, mises à jour, sécurité SSL, support',
    prerequisites: 'logo, coordonnées officielles et brief vocal de 15 minutes.',
  },
  {
    id: 'ecommerce',
    label: 'Site E-Commerce Mobile Money (150 000 FCFA)',
    deliveryDelay: '7 à 10 jours ouvrés',
    projectName: 'Boutique E-Commerce Mobile Money',
    zoneActivity: 'Cotonou, Bénin · Vente en ligne',
    shortObject: 'Catalogue produits, panier & encaissement Mobile Money (MTN, Moov, Wave)',
    lines: [
      {
        title: 'Boutique mobile-first & catalogue produits',
        description:
          'Fiches produits structurées, catégories, variantes, recherche rapide, panier et raccourci commande WhatsApp.',
        amount: 60000,
        included: false,
      },
      {
        title: 'Paiement Mobile Money (FedaPay / Kkiapay)',
        description:
          'Encaissement sécurisé MTN MoMo, Moov Money, Celtiis & Wave avec confirmation automatique de commande.',
        amount: 50000,
        included: false,
      },
      {
        title: 'Tableau de bord produits & suivi commandes',
        description:
          'Gestion autonome des articles, stocks, tarifs, statuts de livraison et historique des ventes.',
        amount: 40000,
        included: false,
      },
      {
        title: 'Mise en ligne, domaine .com & formation rapide',
        description:
          'Nom de domaine .com (1re année), hébergement SSL, aperçu privé testable, 2 séries d’ajustements et prise en main.',
        amount: 0,
        included: true,
      },
    ],
    enableCash: true,
    enableAcces3: true,
    enableAcces6: false,
    enableMaintenance: true,
    maintenanceMonthly: 25000,
    maintenanceDetails: 'sauvegardes, suivi passerelle Mobile Money, sécurité, support',
    prerequisites: 'compte marchand FedaPay ou Kkiapay actif, photos et tarifs des premiers produits.',
  },
  {
    id: 'webapp',
    label: 'Application Web Métier (250 000 FCFA)',
    deliveryDelay: '14 à 21 jours ouvrés',
    projectName: 'Application Web Métier',
    zoneActivity: 'Cotonou, Bénin · Portail & gestion interne',
    shortObject: 'Espaces utilisateurs sécurisés, gestion de dossiers & tableaux de bord',
    lines: [
      {
        title: 'Architecture applicative & base de données sécurisée',
        description:
          'Modélisation des données, authentification multi-rôles, cloisonnement des accès et journalisation.',
        amount: 75000,
        included: false,
      },
      {
        title: 'Portail utilisateur & formulaires métier',
        description:
          'Interface fluide mobile & ordinateur pour le dépôt, la consultation et le suivi en temps réel des dossiers.',
        amount: 85000,
        included: false,
      },
      {
        title: 'Espace administration, pilotage & exports',
        description:
          'Tableau de bord Direction, filtres avancés, indicateurs clés, alertes automatiques et exports Excel / PDF.',
        amount: 90000,
        included: false,
      },
      {
        title: 'Déploiement cloud, domaine & accompagnement',
        description:
          'Nom de domaine .com (1re année), hébergement SSL, aperçu privé testable, 2 séries d’ajustements et formation équipe.',
        amount: 0,
        included: true,
      },
    ],
    enableCash: true,
    enableAcces3: true,
    enableAcces6: false,
    enableMaintenance: true,
    maintenanceMonthly: 25000,
    maintenanceDetails: 'sauvegardes quotidiennes, supervision base de données, sécurité, support',
    prerequisites: 'validation des règles métier, rôles utilisateurs et modèles de documents internes.',
  },
  {
    id: 'sur-mesure',
    label: 'Plateforme Sur-Mesure (350 000 FCFA)',
    deliveryDelay: '10 à 14 jours ouvrés',
    projectName: 'Plateforme Web Sur-Mesure',
    zoneActivity: 'Cotonou & Abomey-Calavi, Bénin · Multi-espaces & paiements',
    shortObject: 'Gestion de dossiers, 4 espaces utilisateurs sécurisés & FedaPay',
    lines: [
      {
        title: 'Portail Client en ligne (mobile & ordinateur)',
        description:
          'Renseignements, dépôt de dossier et pièces justificatives, paiement Mobile Money via FedaPay (MTN, Moov, Celtiis) et suivi temps réel.',
        amount: 110000,
        included: false,
      },
      {
        title: 'Espace Agents Commerciaux (comptes sécurisés)',
        description:
          'Accès cloisonné par agent, enregistrement des dossiers terrain, appel client en 1 clic, suivi des statuts et raccourci WhatsApp.',
        amount: 80000,
        included: false,
      },
      {
        title: 'Espace Secrétaire / Superviseur',
        description:
          'Validation ou refus des dossiers, suivi des transmissions, alertes d’échéances et supervision de l’équipe.',
        amount: 75000,
        included: false,
      },
      {
        title: 'Espace Direction (Administration à distance)',
        description:
          'Vue temps réel des dossiers du jour, encaissements reçus, performance par agent, export rapport Excel et paramètres.',
        amount: 85000,
        included: false,
      },
      {
        title: 'Mise en ligne, domaine & prise en main',
        description:
          'Nom de domaine .com (1re année), hébergement SSL, branchement compte marchand FedaPay, aperçu privé testable, 2 séries d’ajustements et formation rapide de l’équipe.',
        amount: 0,
        included: true,
      },
    ],
    enableCash: true,
    enableAcces3: true,
    enableAcces6: true,
    enableMaintenance: true,
    maintenanceMonthly: 25000,
    maintenanceDetails: 'sauvegardes, suivi FedaPay, sécurité données, support',
    prerequisites: 'compte marchand FedaPay actif.',
  },
  {
    id: 'vierge',
    label: 'Devis vierge',
    deliveryDelay: '10 à 14 jours ouvrés',
    projectName: '',
    zoneActivity: '',
    shortObject: '',
    lines: [
      {
        title: 'Conception & développement',
        description: 'Détaillez ici le périmètre fonctionnel et les livrables convenus.',
        amount: 0,
        included: false,
      },
      {
        title: 'Mise en ligne, domaine .com & prise en main',
        description:
          'Nom de domaine .com (1re année), hébergement SSL, aperçu privé testable et 2 séries d’ajustements.',
        amount: 0,
        included: true,
      },
    ],
    enableCash: true,
    enableAcces3: true,
    enableAcces6: false,
    enableMaintenance: true,
    maintenanceMonthly: 25000,
    maintenanceDetails: 'sauvegardes, mises à jour, sécurité, support',
    prerequisites: '',
  },
];

let lineUidCounter = 1;
function createLineId(): string {
  lineUidCounter += 1;
  return `line-${Date.now()}-${lineUidCounter}`;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function generateAutoReference(increment = false): string {
  const year = new Date().getFullYear();
  const storageKey = `mideessi_devis_seq_${year}`;
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? parseInt(raw, 10) : NaN;
    const base = Number.isFinite(parsed) && parsed >= 1 ? parsed : 101;
    const next = increment ? base + 1 : base;
    window.localStorage.setItem(storageKey, String(next));
    return `DEV-${year}-${String(next).padStart(4, '0')}`;
  } catch {
    const fallback = Math.floor(1000 + Math.random() * 8999);
    return `DEV-${year}-${fallback}`;
  }
}

function formatNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return safe.toLocaleString('fr-FR');
}

function formatPlainNumber(amount: number): string {
  return formatNumber(amount).replace(/[\u202f\u00a0]/g, ' ');
}

function formatDateFr(dateIso: string): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateIso;
  }
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return dateIso;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

function computeCashSchedule(total: number): { start: number; delivery: number } {
  const safe = Math.max(0, Math.round(total));
  const start = Math.round(safe / 2);
  return { start, delivery: Math.max(0, safe - start) };
}

function computeAcces3Schedule(total: number): { upfront: number; monthly: number } {
  const safe = Math.max(0, Math.round(total));
  if (safe === 0) return { upfront: 0, monthly: 0 };
  if (safe === 125000) return { upfront: 50000, monthly: 37500 };
  if (safe === 150000) return { upfront: 50000, monthly: 50000 };
  if (safe === 250000) return { upfront: 100000, monthly: 75000 };
  if (safe === 350000) return { upfront: 150000, monthly: 100000 };

  if (safe % 15000 === 0 && safe <= 300000) {
    const part = safe / 3;
    return { upfront: part, monthly: part };
  }

  const unit = safe >= 150000 ? 5000 : safe >= 50000 ? 2500 : 1000;
  let monthly = Math.round((safe * 0.3) / unit) * unit;
  if (monthly * 2 >= safe) {
    monthly = Math.floor(safe / 3);
  }
  const upfront = Math.max(0, safe - monthly * 2);
  return { upfront, monthly };
}

function computeAcces6Schedule(total: number): { upfront: number; monthly: number } {
  const safe = Math.max(0, Math.round(total));
  if (safe === 0) return { upfront: 0, monthly: 0 };

  const unit = safe >= 100000 ? 5000 : safe >= 25000 ? 1000 : 100;
  let monthly = Math.floor((safe * 0.72) / 5 / unit) * unit;
  if (monthly <= 0 || monthly * 5 >= safe) {
    monthly = Math.floor((safe * 0.7) / 5);
  }
  const upfront = Math.max(0, safe - monthly * 5);
  return { upfront, monthly };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPresetState(preset: PresetDefinition, keepMeta?: { reference: string; dateIso: string; validity: string }): QuoteState {
  return {
    reference: keepMeta?.reference ?? generateAutoReference(false),
    dateIso: keepMeta?.dateIso ?? getTodayIso(),
    validity: keepMeta?.validity ?? '15 jours',
    deliveryDelay: preset.deliveryDelay,
    projectName: preset.projectName,
    zoneActivity: preset.zoneActivity,
    shortObject: preset.shortObject,
    lines: preset.lines.map((l) => ({
      id: createLineId(),
      title: l.title,
      description: l.description,
      amount: l.amount,
      included: l.included,
    })),
    enableCash: preset.enableCash,
    enableAcces3: preset.enableAcces3,
    enableAcces6: preset.enableAcces6,
    customCashStart: null,
    customCashDelivery: null,
    customAcces3Upfront: null,
    customAcces3Monthly: null,
    customAcces6Upfront: null,
    customAcces6Monthly: null,
    enableMaintenance: preset.enableMaintenance,
    maintenanceMonthly: preset.maintenanceMonthly,
    maintenanceDetails: preset.maintenanceDetails,
    prerequisites: preset.prerequisites,
  };
}

export default function AdminDevisGenerator() {
  const [activePreset, setActivePreset] = useState<PresetId>('sur-mesure');
  const [quote, setQuote] = useState<QuoteState>(() => buildPresetState(PRESETS[3]));
  const [mobilePanel, setMobilePanel] = useState<'edit' | 'preview'>('edit');
  const [copiedWa, setCopiedWa] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [showCustomSchedules, setShowCustomSchedules] = useState(false);
  const printIframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    return () => {
      if (printIframeRef.current && printIframeRef.current.parentNode) {
        printIframeRef.current.parentNode.removeChild(printIframeRef.current);
        printIframeRef.current = null;
      }
    };
  }, []);

  const totalAmount = useMemo(
    () =>
      quote.lines.reduce((sum, line) => {
        if (line.included) return sum;
        const val = Number.isFinite(line.amount) ? Math.max(0, Math.round(line.amount)) : 0;
        return sum + val;
      }, 0),
    [quote.lines],
  );

  const autoCash = useMemo(() => computeCashSchedule(totalAmount), [totalAmount]);
  const autoAcces3 = useMemo(() => computeAcces3Schedule(totalAmount), [totalAmount]);
  const autoAcces6 = useMemo(() => computeAcces6Schedule(totalAmount), [totalAmount]);

  const cashStart = quote.customCashStart ?? autoCash.start;
  const cashDelivery = quote.customCashDelivery ?? autoCash.delivery;
  const acces3Upfront = quote.customAcces3Upfront ?? autoAcces3.upfront;
  const acces3Monthly = quote.customAcces3Monthly ?? autoAcces3.monthly;
  const acces6Upfront = quote.customAcces6Upfront ?? autoAcces6.upfront;
  const acces6Monthly = quote.customAcces6Monthly ?? autoAcces6.monthly;

  const hasCustomSchedule =
    quote.customCashStart !== null ||
    quote.customCashDelivery !== null ||
    quote.customAcces3Upfront !== null ||
    quote.customAcces3Monthly !== null ||
    quote.customAcces6Upfront !== null ||
    quote.customAcces6Monthly !== null;

  const activeModalitiesLabels = useMemo(() => {
    const labels: string[] = [];
    if (quote.enableCash) labels.push('Comptant');
    if (quote.enableAcces3) labels.push('3 mois');
    if (quote.enableAcces6) labels.push('6 mois');
    return labels;
  }, [quote.enableCash, quote.enableAcces3, quote.enableAcces6]);

  const formattedDate = useMemo(() => formatDateFr(quote.dateIso), [quote.dateIso]);

  const signatureMention = useMemo(() => {
    if (activeModalitiesLabels.length > 1) {
      return `Mention « Lu et approuvé », formule (${activeModalitiesLabels.join(' / ')}) & signature :`;
    }
    return 'Mention « Lu et approuvé » & signature :';
  }, [activeModalitiesLabels]);

  const handleSelectPreset = (preset: PresetDefinition) => {
    setActivePreset(preset.id);
    setQuote((prev) =>
      buildPresetState(preset, {
        reference: prev.reference,
        dateIso: prev.dateIso,
        validity: prev.validity,
      }),
    );
    setShowCustomSchedules(false);
  };

  const handleResetSchedules = () => {
    setQuote((prev) => ({
      ...prev,
      customCashStart: null,
      customCashDelivery: null,
      customAcces3Upfront: null,
      customAcces3Monthly: null,
      customAcces6Upfront: null,
      customAcces6Monthly: null,
    }));
  };

  const handleAddLine = () => {
    setQuote((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          id: createLineId(),
          title: '',
          description: '',
          amount: 0,
          included: false,
        },
      ],
    }));
  };

  const handleUpdateLine = (id: string, patch: Partial<QuoteLine>) => {
    setQuote((prev) => ({
      ...prev,
      lines: prev.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    }));
  };

  const handleRemoveLine = (id: string) => {
    setQuote((prev) => ({
      ...prev,
      lines: prev.lines.length > 1 ? prev.lines.filter((l) => l.id !== id) : prev.lines,
    }));
  };

  const handleMoveLine = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setQuote((prev) => {
      if (target < 0 || target >= prev.lines.length) return prev;
      const next = [...prev.lines];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, lines: next };
    });
  };

  const buildWhatsAppSummary = (): string => {
    const projectLabel = quote.projectName.trim() || 'votre projet digital';
    const refLabel = quote.reference.trim() || 'DEV-2026';
    const lines: string[] = [
      `Voici le devis détaillé en pièce jointe (*Réf. ${refLabel}*) pour *${projectLabel}*.`,
      '',
      `• *Total net clé en main :* ${formatPlainNumber(totalAmount)} FCFA`,
    ];

    if (quote.deliveryDelay.trim()) {
      lines.push(`• *Délai estimé :* ${quote.deliveryDelay.trim()}`);
    }
    if (quote.validity.trim()) {
      lines.push(`• *Validité :* ${quote.validity.trim()}`);
    }

    if (activeModalitiesLabels.length > 0) {
      lines.push('');
      lines.push(
        activeModalitiesLabels.length > 1
          ? '*Modalités de paiement au choix (contrat écrit & reçus) :*'
          : '*Modalité de paiement (contrat écrit & reçu) :*',
      );
      if (quote.enableCash) {
        lines.push(
          `— *Comptant (50 / 50) :* ${formatPlainNumber(cashStart)} FCFA au démarrage + ${formatPlainNumber(cashDelivery)} FCFA à la livraison (aucune pièce d’identité)`,
        );
      }
      if (quote.enableAcces3) {
        lines.push(
          `— *MIDEESSI ACCÈS — 3 mois :* ${formatPlainNumber(acces3Upfront)} FCFA au démarrage + 2 × ${formatPlainNumber(acces3Monthly)} FCFA (à 30 et 60 jours)`,
        );
      }
      if (quote.enableAcces6) {
        lines.push(
          `— *MIDEESSI ACCÈS — 6 mois :* ${formatPlainNumber(acces6Upfront)} FCFA au démarrage + 5 × ${formatPlainNumber(acces6Monthly)} FCFA (sur 5 mois)`,
        );
      }
    }

    if (quote.enableMaintenance) {
      lines.push('');
      lines.push(
        `*Suivi technique :* 1er mois de maintenance offert à la mise en ligne, puis optionnel à ${formatPlainNumber(quote.maintenanceMonthly)} FCFA/mois.`,
      );
    }

    if (quote.prerequisites.trim()) {
      lines.push(`*Pré-requis :* ${quote.prerequisites.trim()}`);
    }

    lines.push('');
    lines.push('Dites-moi simplement la formule qui vous convient pour lancer le démarrage.');

    return lines.join('\n');
  };

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppSummary();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedWa(true);
    window.setTimeout(() => setCopiedWa(false), 2400);
  };

  const buildPrintDocumentHtml = (docTitle: string): string => {
    const origin = window.location.origin;
    const logoUrl = `${origin}/mideessi-light.webp`;

    const metaParts = [
      quote.validity.trim() ? `Valable ${escapeHtml(quote.validity.trim())}` : '',
      quote.deliveryDelay.trim() ? `Délai ${escapeHtml(quote.deliveryDelay.trim())}` : '',
    ].filter(Boolean);

    const rowsHtml = quote.lines
      .map((line) => {
        const title = escapeHtml(line.title.trim() || 'Prestation');
        const desc = line.description.trim()
          ? `<div class="line-desc">${escapeHtml(line.description.trim())}</div>`
          : '';
        const amountCell = line.included
          ? `<span class="included-label">Inclus</span>`
          : `<span class="amount-value">${escapeHtml(formatNumber(line.amount))}</span>`;
        return `
          <tr>
            <td class="col-desc">
              <div class="line-title">${title}</div>
              ${desc}
            </td>
            <td class="col-amount">${amountCell}</td>
          </tr>`;
      })
      .join('');

    const modalityItems: string[] = [];
    if (quote.enableCash) {
      modalityItems.push(
        `<p><strong>Comptant (50 / 50) :</strong> ${escapeHtml(formatNumber(cashStart))} FCFA au démarrage, ${escapeHtml(formatNumber(cashDelivery))} FCFA à la livraison (aucune pièce d’identité).</p>`,
      );
    }
    if (quote.enableAcces3) {
      modalityItems.push(
        `<p><strong>MIDEESSI ACCÈS — 3 mois :</strong> ${escapeHtml(formatNumber(acces3Upfront))} FCFA au démarrage + 2 &times; ${escapeHtml(formatNumber(acces3Monthly))} FCFA (à 30 et 60 jours, par contrat écrit).</p>`,
      );
    }
    if (quote.enableAcces6) {
      modalityItems.push(
        `<p><strong>MIDEESSI ACCÈS — 6 mois :</strong> ${escapeHtml(formatNumber(acces6Upfront))} FCFA au démarrage + 5 &times; ${escapeHtml(formatNumber(acces6Monthly))} FCFA (sur 5 mois, par contrat écrit).</p>`,
      );
    }

    const modalityHeading =
      activeModalitiesLabels.length > 1
        ? 'Modalités de paiement au choix (contrat écrit & reçus)'
        : 'Modalité de paiement (contrat écrit & reçu)';

    const hasMaintenance = quote.enableMaintenance;
    const hasPrereq = Boolean(quote.prerequisites.trim());
    const rightHeading =
      hasMaintenance && hasPrereq
        ? 'Suivi technique & pré-requis'
        : hasMaintenance
          ? 'Suivi technique'
          : 'Pré-requis';

    const maintenanceHtml = hasMaintenance
      ? `<p><strong>1er mois de maintenance offert</strong> à la mise en ligne, puis optionnel à ${escapeHtml(formatNumber(quote.maintenanceMonthly))} FCFA/mois${quote.maintenanceDetails.trim() ? ` (${escapeHtml(quote.maintenanceDetails.trim())})` : ''}.</p>`
      : '';

    const prereqHtml = hasPrereq
      ? `<p>Pré-requis : ${escapeHtml(quote.prerequisites.trim())}</p>`
      : '';

    const showConditions = modalityItems.length > 0 || hasMaintenance || hasPrereq;

    return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: 18mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    html, body {
      width: 100%;
      background: #FFFFFF;
      color: #111111;
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .sheet {
      width: 100%;
      min-height: 254mm;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      padding-bottom: 18px;
      border-bottom: 1px solid #E5E7EB;
    }
    .logo {
      height: 46px;
      width: auto;
      display: block;
      object-fit: contain;
    }
    .header-right {
      text-align: right;
    }
    .doc-title {
      font-size: 25px;
      font-weight: 700;
      color: #191970;
      letter-spacing: -0.02em;
      line-height: 1.08;
    }
    .doc-ref {
      margin-top: 5px;
      font-size: 10.5px;
      color: #4B5563;
      line-height: 1.4;
    }
    .doc-meta {
      margin-top: 2px;
      font-size: 10px;
      color: #6B7280;
      line-height: 1.4;
    }
    .parties {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 28px;
      margin-top: 22px;
    }
    .micro-label {
      font-size: 8.5px;
      font-weight: 500;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: #6B7280;
    }
    .party-name {
      margin-top: 5px;
      font-size: 11.5px;
      font-weight: 700;
      color: #111111;
      line-height: 1.35;
    }
    .party-line {
      margin-top: 2px;
      font-size: 10px;
      color: #4B5563;
      line-height: 1.45;
    }
    table.items {
      width: 100%;
      border-collapse: collapse;
      margin-top: 26px;
    }
    table.items thead th {
      font-size: 10.5px;
      font-weight: 700;
      color: #191970;
      padding: 0 0 8px 0;
      border-bottom: 1.5px solid #191970;
      text-align: left;
    }
    table.items thead th.col-amount {
      text-align: right;
      white-space: nowrap;
    }
    table.items tbody td {
      padding: 11px 0;
      border-bottom: 1px solid #ECEEF2;
      vertical-align: top;
    }
    table.items tbody td.col-desc {
      padding-right: 22px;
    }
    table.items tbody td.col-amount {
      text-align: right;
      white-space: nowrap;
      width: 115px;
    }
    .line-title {
      font-size: 11px;
      font-weight: 600;
      color: #111111;
      line-height: 1.38;
    }
    .line-desc {
      margin-top: 3px;
      font-size: 9.6px;
      color: #4B5563;
      line-height: 1.5;
    }
    .amount-value {
      font-size: 11px;
      font-weight: 700;
      color: #111111;
      font-variant-numeric: tabular-nums;
    }
    .included-label {
      font-size: 10.5px;
      font-weight: 600;
      color: #374151;
    }
    .total-row {
      display: flex;
      justify-content: flex-end;
      align-items: baseline;
      gap: 28px;
      margin-top: 16px;
    }
    .total-label {
      font-size: 10.5px;
      color: #4B5563;
    }
    .total-amount {
      font-size: 18px;
      font-weight: 700;
      color: #191970;
      letter-spacing: -0.015em;
      font-variant-numeric: tabular-nums;
    }
    .conditions {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 28px;
      margin-top: 34px;
    }
    .cond-heading {
      font-size: 10px;
      font-weight: 700;
      color: #191970;
      margin-bottom: 6px;
    }
    .cond-col p {
      font-size: 9.4px;
      color: #4B5563;
      line-height: 1.52;
      margin-bottom: 4px;
    }
    .cond-col p strong {
      color: #111111;
      font-weight: 600;
    }
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 28px;
      margin-top: 34px;
    }
    .sig-title {
      font-size: 10px;
      font-weight: 700;
      color: #111111;
    }
    .sig-sub {
      margin-top: 3px;
      font-size: 9.4px;
      color: #4B5563;
      line-height: 1.48;
    }
    .footer {
      margin-top: auto;
      padding-top: 26px;
    }
    .footer-inner {
      border-top: 1px solid #E5E7EB;
      padding-top: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      font-size: 8.2px;
      color: #6B7280;
    }
    .footer-right {
      white-space: nowrap;
      flex-shrink: 0;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <header class="header">
      <img src="${logoUrl}" alt="MIDEESSI" class="logo" />
      <div class="header-right">
        <div class="doc-title">Devis</div>
        <div class="doc-ref">Réf. ${escapeHtml(quote.reference.trim() || 'DEV-2026')} &middot; ${escapeHtml(formattedDate)}</div>
        ${metaParts.length > 0 ? `<div class="doc-meta">${metaParts.join(' &middot; ')}</div>` : ''}
      </div>
    </header>

    <section class="parties">
      <div>
        <div class="micro-label">ÉMETTEUR</div>
        <div class="party-name">MIDEESSI TECH S.A.R.L.</div>
        <div class="party-line">Îlot 1953, Parcelle O, Zogbo, Cotonou, Bénin</div>
        <div class="party-line">contact@mideessi.com &middot; +229 90 11 84 43</div>
      </div>
      <div>
        <div class="micro-label">PROJET</div>
        <div class="party-name">${escapeHtml(quote.projectName.trim() || 'Nom du projet / Destinataire')}</div>
        ${quote.zoneActivity.trim() ? `<div class="party-line">${escapeHtml(quote.zoneActivity.trim())}</div>` : ''}
        ${quote.shortObject.trim() ? `<div class="party-line">${escapeHtml(quote.shortObject.trim())}</div>` : ''}
      </div>
    </section>

    <table class="items">
      <thead>
        <tr>
          <th>Prestation</th>
          <th class="col-amount">Montant (FCFA)</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="total-row">
      <span class="total-label">Total net à payer (clé en main)</span>
      <span class="total-amount">${escapeHtml(formatNumber(totalAmount))} FCFA</span>
    </div>

    ${
      showConditions
        ? `<section class="conditions">
            <div class="cond-col">
              ${modalityItems.length > 0 ? `<div class="cond-heading">${escapeHtml(modalityHeading)}</div>${modalityItems.join('')}` : ''}
            </div>
            <div class="cond-col">
              ${hasMaintenance || hasPrereq ? `<div class="cond-heading">${escapeHtml(rightHeading)}</div>${maintenanceHtml}${prereqHtml}` : ''}
            </div>
          </section>`
        : ''
    }

    <section class="signatures">
      <div>
        <div class="sig-title">MIDEESSI TECH S.A.R.L.</div>
        <div class="sig-sub">Vivotin Medessi COOVI, Gérant</div>
      </div>
      <div>
        <div class="sig-title">Bon pour accord — Le Client</div>
        <div class="sig-sub">${escapeHtml(signatureMention)}</div>
      </div>
    </section>

    <footer class="footer">
      <div class="footer-inner">
        <span>MIDEESSI TECH S.A.R.L. &middot; Capital 3 000 000 FCFA &middot; RCCM RB/COT/26 B 43411 &middot; IFU 3202688549855 &middot; Zogbo, Cotonou, Bénin</span>
        <span class="footer-right">mideessi.com &middot; +229 90 11 84 43</span>
      </div>
    </footer>
  </div>
</body>
</html>`;
  };

  const handleExportPdf = () => {
    setExportingPdf(true);
    const safeRef = (quote.reference.trim() || 'DEV-2026').replace(/[^a-zA-Z0-9_-]/g, '_');
    const docTitle = `Devis_MIDEESSI_${safeRef}`;
    const html = buildPrintDocumentHtml(docTitle);

    let iframe = printIframeRef.current;
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '210mm';
      iframe.style.height = '297mm';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      iframe.style.zIndex = '-1';
      document.body.appendChild(iframe);
      printIframeRef.current = iframe;
    }

    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    const iframeWin = iframe.contentWindow;
    if (!iframeDoc || !iframeWin) {
      setExportingPdf(false);
      return;
    }

    iframeDoc.open();
    iframeDoc.write(html);
    iframeDoc.close();

    const triggerPrint = () => {
      const prevTitle = document.title;
      document.title = docTitle;

      const restoreTitle = () => {
        document.title = prevTitle;
        setExportingPdf(false);
        window.removeEventListener('afterprint', restoreTitle);
      };

      window.addEventListener('afterprint', restoreTitle);
      iframeWin.onafterprint = restoreTitle;

      try {
        iframeWin.focus();
        iframeWin.print();
      } finally {
        window.setTimeout(() => {
          document.title = prevTitle;
          setExportingPdf(false);
        }, 1200);
      }
    };

    const waitAssetsAndPrint = async () => {
      try {
        const imgs = Array.from(iframeDoc.images);
        await Promise.all(
          imgs.map(
            (img) =>
              new Promise<void>((resolve) => {
                if (img.complete) {
                  resolve();
                  return;
                }
                img.onload = () => resolve();
                img.onerror = () => resolve();
                window.setTimeout(resolve, 1500);
              }),
          ),
        );
        if ('fonts' in iframeDoc && iframeDoc.fonts?.ready) {
          await Promise.race([
            iframeDoc.fonts.ready,
            new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
          ]);
        }
      } catch {
        // Fallback immédiat en cas de restriction navigateur
      }
      triggerPrint();
    };

    window.setTimeout(() => {
      void waitAssetsAndPrint();
    }, 80);
  };

  const cashSumMismatch = quote.enableCash && cashStart + cashDelivery !== totalAmount;
  const acces3SumMismatch = quote.enableAcces3 && acces3Upfront + acces3Monthly * 2 !== totalAmount;
  const acces6SumMismatch = quote.enableAcces6 && acces6Upfront + acces6Monthly * 5 !== totalAmount;

  return (
    <div className="space-y-6">
      {/* En-tête de section + Actions 1 clic sur une seule ligne (y compris mobile) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#111111]">
            Générateur de Devis PDF
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563]">
            Style éditorial MIDEESSI sans cadre — aperçu A4 temps réel, export PDF vectoriel et résumé WhatsApp en 1 clic.
          </p>
        </div>

        <div className="flex flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#191970] bg-white hover:bg-[#F3F4F6] text-[#191970] px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {copiedWa ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                <span>Texte copié</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Copier <span className="hidden sm:inline">texte </span>WhatsApp
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#191970] hover:bg-[#141560] disabled:opacity-60 text-white px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>
              Exporter <span className="hidden sm:inline">en </span>PDF
              <span className="hidden sm:inline"> / Imprimer</span>
            </span>
          </button>
        </div>
      </div>

      {/* Presets 1 clic */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Modèles 1 clic
          </span>
          <span className="text-xs font-medium text-[#191970] tabular-nums">
            Total actuel : {formatNumber(totalAmount)} FCFA
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`rounded-full px-3.5 py-2 text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap border ${
                  isActive
                    ? 'bg-[#191970] text-white border-[#191970]'
                    : 'bg-[#FAFAFA] text-[#111111] border-[#E5E7EB] hover:border-[#191970] hover:bg-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bascule Mobile / Tablette entre Éditeur et Aperçu A4 */}
      <div className="flex xl:hidden items-center bg-white border border-[#E5E7EB] rounded-full p-1 w-fit">
        <button
          type="button"
          onClick={() => setMobilePanel('edit')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            mobilePanel === 'edit' ? 'bg-[#191970] text-white' : 'text-[#4B5563] hover:text-[#111111]'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Formulaire</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel('preview')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            mobilePanel === 'preview' ? 'bg-[#191970] text-white' : 'text-[#4B5563] hover:text-[#111111]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Aperçu A4</span>
        </button>
      </div>

      {/* Grille principale : Formulaire rapide à gauche · Aperçu A4 temps réel à droite */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* COLONNE FORMULAIRE */}
        <div
          className={`xl:col-span-5 space-y-5 ${mobilePanel === 'preview' ? 'hidden xl:block' : 'block'}`}
        >
          {/* Bloc 1 : En-tête & Métadonnées */}
          <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#111111]">Référence & délais</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">
                  Référence devis
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={quote.reference}
                    onChange={(e) => setQuote((prev) => ({ ...prev, reference: e.target.value }))}
                    placeholder="DEV-2026-0101"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-2 text-sm text-[#111111] outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setQuote((prev) => ({ ...prev, reference: generateAutoReference(true) }))
                    }
                    title="Générer une nouvelle référence"
                    className="p-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#191970] transition-colors shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">Date du devis</label>
                <input
                  type="date"
                  value={quote.dateIso}
                  onChange={(e) => setQuote((prev) => ({ ...prev, dateIso: e.target.value }))}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-2 text-sm text-[#111111] outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">Validité</label>
                <input
                  type="text"
                  value={quote.validity}
                  onChange={(e) => setQuote((prev) => ({ ...prev, validity: e.target.value }))}
                  placeholder="15 jours"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-2 text-sm text-[#111111] outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">Délai de livraison</label>
                <input
                  type="text"
                  value={quote.deliveryDelay}
                  onChange={(e) => setQuote((prev) => ({ ...prev, deliveryDelay: e.target.value }))}
                  placeholder="10 à 14 jours ouvrés"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-2 text-sm text-[#111111] outline-none transition-colors"
                />
              </div>
            </div>
          </section>

          {/* Bloc 2 : Projet / Destinataire */}
          <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-3.5">
            <h3 className="text-sm font-semibold text-[#111111]">Projet & destinataire</h3>
            <div>
              <label className="block text-xs font-medium text-[#4B5563] mb-1">
                Nom du projet / Destinataire
              </label>
              <input
                type="text"
                value={quote.projectName}
                onChange={(e) => setQuote((prev) => ({ ...prev, projectName: e.target.value }))}
                placeholder="Ex. Boutique SINA & PRESTIGE"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-2 text-sm text-[#111111] outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B5563] mb-1">
                Zone / Activité
              </label>
              <input
                type="text"
                value={quote.zoneActivity}
                onChange={(e) => setQuote((prev) => ({ ...prev, zoneActivity: e.target.value }))}
                placeholder="Ex. Cotonou, Bénin · Commerce & mode"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-2 text-sm text-[#111111] outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B5563] mb-1">Objet court</label>
              <input
                type="text"
                value={quote.shortObject}
                onChange={(e) => setQuote((prev) => ({ ...prev, shortObject: e.target.value }))}
                placeholder="Ex. Boutique e-commerce Mobile Money & suivi commandes"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-2 text-sm text-[#111111] outline-none transition-colors"
              />
            </div>
          </section>

          {/* Bloc 3 : Lignes de prestation dynamiques */}
          <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#111111]">
                Lignes de prestation ({quote.lines.length})
              </h3>
              <span className="text-sm font-bold text-[#191970] tabular-nums">
                {formatNumber(totalAmount)} FCFA
              </span>
            </div>

            <div className="space-y-3">
              {quote.lines.map((line, index) => (
                <div
                  key={line.id}
                  className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                      Ligne {index + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveLine(index, -1)}
                        disabled={index === 0}
                        title="Monter"
                        className="p-1 rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] hover:text-[#191970] disabled:opacity-35 transition-colors"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveLine(index, 1)}
                        disabled={index === quote.lines.length - 1}
                        title="Descendre"
                        className="p-1 rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] hover:text-[#191970] disabled:opacity-35 transition-colors"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(line.id)}
                        disabled={quote.lines.length <= 1}
                        title="Supprimer cette ligne"
                        className="p-1 rounded-lg border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#B91C1C] hover:border-[#FECACA] hover:bg-[#FEF2F2] disabled:opacity-35 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={line.title}
                    onChange={(e) => handleUpdateLine(line.id, { title: e.target.value })}
                    placeholder="Titre de la prestation"
                    className="w-full rounded-lg border border-[#E5E7EB] bg-white focus:border-[#191970] px-3 py-1.5 text-sm font-medium text-[#111111] outline-none"
                  />

                  <textarea
                    rows={2}
                    value={line.description}
                    onChange={(e) => handleUpdateLine(line.id, { description: e.target.value })}
                    placeholder="Description courte des livrables inclus sur cette ligne"
                    className="w-full rounded-lg border border-[#E5E7EB] bg-white focus:border-[#191970] px-3 py-1.5 text-xs text-[#4B5563] outline-none resize-none leading-relaxed"
                  />

                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        disabled={line.included}
                        value={line.included ? '' : line.amount}
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          handleUpdateLine(line.id, {
                            amount: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                          });
                        }}
                        placeholder={line.included ? 'Inclus' : 'Montant FCFA'}
                        className="w-full max-w-[160px] rounded-lg border border-[#E5E7EB] bg-white disabled:bg-[#F3F4F6] disabled:text-[#9CA3AF] focus:border-[#191970] px-3 py-1.5 text-sm font-semibold text-[#111111] tabular-nums outline-none"
                      />
                      <span className="text-xs text-[#6B7280]">FCFA</span>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#111111] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={line.included}
                        onChange={(e) =>
                          handleUpdateLine(line.id, {
                            included: e.target.checked,
                            amount: e.target.checked ? 0 : line.amount,
                          })
                        }
                        className="w-4 h-4 rounded border-[#D1D5DB] text-[#191970] focus:ring-[#191970]"
                      />
                      <span>Inclus</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleAddLine}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-dashed border-[#CBD5E1] hover:border-[#191970] hover:bg-[#FAFAFA] text-[#191970] py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter une ligne de prestation</span>
            </button>
          </section>

          {/* Bloc 4 : 3 Modalités de paiement */}
          <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#111111]">Modalités de paiement</h3>
              <div className="flex items-center gap-2">
                {hasCustomSchedule && (
                  <button
                    type="button"
                    onClick={handleResetSchedules}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#191970] hover:underline whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Recalcul auto</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowCustomSchedules((v) => !v)}
                  className="text-xs font-medium text-[#4B5563] hover:text-[#191970] transition-colors whitespace-nowrap"
                >
                  {showCustomSchedules ? 'Masquer montants' : 'Ajuster montants'}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {/* Comptant 50/50 */}
              <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5 space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quote.enableCash}
                    onChange={(e) => setQuote((prev) => ({ ...prev, enableCash: e.target.checked }))}
                    className="mt-0.5 w-4 h-4 rounded border-[#D1D5DB] text-[#191970] focus:ring-[#191970]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111]">
                      Comptant (50 / 50)
                    </p>
                    <p className="text-xs text-[#4B5563] mt-0.5">
                      {formatNumber(cashStart)} FCFA au démarrage, {formatNumber(cashDelivery)} FCFA à la livraison (aucune pièce d’identité).
                    </p>
                  </div>
                </label>

                {showCustomSchedules && quote.enableCash && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E5E7EB]">
                    <div>
                      <label className="block text-[11px] text-[#6B7280] mb-1">Démarrage</label>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={cashStart}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const clean = Number.isFinite(val) && val >= 0 ? val : 0;
                          setQuote((prev) => ({
                            ...prev,
                            customCashStart: clean,
                            customCashDelivery: Math.max(0, totalAmount - clean),
                          }));
                        }}
                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] tabular-nums outline-none focus:border-[#191970]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#6B7280] mb-1">Livraison</label>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={cashDelivery}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          setQuote((prev) => ({
                            ...prev,
                            customCashDelivery: Number.isFinite(val) && val >= 0 ? val : 0,
                          }));
                        }}
                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] tabular-nums outline-none focus:border-[#191970]"
                      />
                    </div>
                  </div>
                )}

                {cashSumMismatch && (
                  <p className="flex items-center gap-1 text-[11px] text-[#B45309]">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Somme {formatNumber(cashStart + cashDelivery)} FCFA différente du total ({formatNumber(totalAmount)} FCFA).
                    </span>
                  </p>
                )}
              </div>

              {/* ACCES 3 mois */}
              <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5 space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quote.enableAcces3}
                    onChange={(e) =>
                      setQuote((prev) => ({ ...prev, enableAcces3: e.target.checked }))
                    }
                    className="mt-0.5 w-4 h-4 rounded border-[#D1D5DB] text-[#191970] focus:ring-[#191970]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111]">
                      MIDEESSI ACCÈS — 3 mois
                    </p>
                    <p className="text-xs text-[#4B5563] mt-0.5">
                      {formatNumber(acces3Upfront)} FCFA au démarrage + 2 × {formatNumber(acces3Monthly)} FCFA (3 tranches par contrat écrit).
                    </p>
                  </div>
                </label>

                {showCustomSchedules && quote.enableAcces3 && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E5E7EB]">
                    <div>
                      <label className="block text-[11px] text-[#6B7280] mb-1">1er versement</label>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={acces3Upfront}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const clean = Number.isFinite(val) && val >= 0 ? val : 0;
                          setQuote((prev) => ({
                            ...prev,
                            customAcces3Upfront: clean,
                            customAcces3Monthly: Math.max(0, Math.round((totalAmount - clean) / 2)),
                          }));
                        }}
                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] tabular-nums outline-none focus:border-[#191970]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#6B7280] mb-1">Mensualité (×2)</label>
                      <input
                        type="number"
                        min={0}
                        step={2500}
                        value={acces3Monthly}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          setQuote((prev) => ({
                            ...prev,
                            customAcces3Monthly: Number.isFinite(val) && val >= 0 ? val : 0,
                          }));
                        }}
                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] tabular-nums outline-none focus:border-[#191970]"
                      />
                    </div>
                  </div>
                )}

                {acces3SumMismatch && (
                  <p className="flex items-center gap-1 text-[11px] text-[#B45309]">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Somme {formatNumber(acces3Upfront + acces3Monthly * 2)} FCFA différente du total ({formatNumber(totalAmount)} FCFA).
                    </span>
                  </p>
                )}
              </div>

              {/* ACCES 6 mois */}
              <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5 space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quote.enableAcces6}
                    onChange={(e) =>
                      setQuote((prev) => ({ ...prev, enableAcces6: e.target.checked }))
                    }
                    className="mt-0.5 w-4 h-4 rounded border-[#D1D5DB] text-[#191970] focus:ring-[#191970]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111]">
                      MIDEESSI ACCÈS — 6 mois
                    </p>
                    <p className="text-xs text-[#4B5563] mt-0.5">
                      {formatNumber(acces6Upfront)} FCFA au démarrage + 5 × {formatNumber(acces6Monthly)} FCFA (sur 5 mois, par contrat écrit).
                    </p>
                  </div>
                </label>

                {showCustomSchedules && quote.enableAcces6 && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E5E7EB]">
                    <div>
                      <label className="block text-[11px] text-[#6B7280] mb-1">1er versement</label>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={acces6Upfront}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const clean = Number.isFinite(val) && val >= 0 ? val : 0;
                          setQuote((prev) => ({
                            ...prev,
                            customAcces6Upfront: clean,
                            customAcces6Monthly: Math.max(0, Math.round((totalAmount - clean) / 5)),
                          }));
                        }}
                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] tabular-nums outline-none focus:border-[#191970]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#6B7280] mb-1">Mensualité (×5)</label>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={acces6Monthly}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          setQuote((prev) => ({
                            ...prev,
                            customAcces6Monthly: Number.isFinite(val) && val >= 0 ? val : 0,
                          }));
                        }}
                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] tabular-nums outline-none focus:border-[#191970]"
                      />
                    </div>
                  </div>
                )}

                {acces6SumMismatch && (
                  <p className="flex items-center gap-1 text-[11px] text-[#B45309]">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Somme {formatNumber(acces6Upfront + acces6Monthly * 5)} FCFA différente du total ({formatNumber(totalAmount)} FCFA).
                    </span>
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Bloc 5 : Maintenance optionnelle & Pré-requis */}
          <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#111111]">Suivi technique & pré-requis</h3>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={quote.enableMaintenance}
                onChange={(e) =>
                  setQuote((prev) => ({ ...prev, enableMaintenance: e.target.checked }))
                }
                className="w-4 h-4 rounded border-[#D1D5DB] text-[#191970] focus:ring-[#191970]"
              />
              <span className="text-xs sm:text-sm font-medium text-[#111111]">
                1er mois de maintenance offert + forfait mensuel optionnel
              </span>
            </label>

            {quote.enableMaintenance && (
              <div className="space-y-3 pl-6">
                <div className="flex flex-wrap items-center gap-2">
                  {MAINTENANCE_TIERS.map((tier) => {
                    const selected = quote.maintenanceMonthly === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() =>
                          setQuote((prev) => ({ ...prev, maintenanceMonthly: tier }))
                        }
                        className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors whitespace-nowrap ${
                          selected
                            ? 'bg-[#191970] text-white border-[#191970]'
                            : 'bg-[#FAFAFA] text-[#111111] border-[#E5E7EB] hover:border-[#191970]'
                        }`}
                      >
                        {formatNumber(tier)} FCFA/mois
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[#6B7280] mb-1">
                      Tarif mensuel (FCFA/mois)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={quote.maintenanceMonthly}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setQuote((prev) => ({
                          ...prev,
                          maintenanceMonthly: Number.isFinite(val) && val >= 0 ? val : 0,
                        }));
                      }}
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-1.5 text-sm font-medium text-[#111111] tabular-nums outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#6B7280] mb-1">
                      Contenu maintenance
                    </label>
                    <input
                      type="text"
                      value={quote.maintenanceDetails}
                      onChange={(e) =>
                        setQuote((prev) => ({ ...prev, maintenanceDetails: e.target.value }))
                      }
                      placeholder="sauvegardes, sécurité, support"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-1.5 text-xs text-[#111111] outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4B5563] mb-1">
                Pré-requis (optionnel)
              </label>
              <input
                type="text"
                value={quote.prerequisites}
                onChange={(e) => setQuote((prev) => ({ ...prev, prerequisites: e.target.value }))}
                placeholder="Ex. Compte marchand FedaPay actif."
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] focus:bg-white focus:border-[#191970] px-3 py-2 text-sm text-[#111111] outline-none transition-colors"
              />
            </div>
          </section>
        </div>

        {/* COLONNE APERÇU A4 TEMPS RÉEL — STYLE ÉDITORIAL MIDEESSI PUR (ZÉRO CADRE DANS LE DOCUMENT) */}
        <div
          className={`xl:col-span-7 xl:sticky xl:top-20 ${mobilePanel === 'edit' ? 'hidden xl:block' : 'block'}`}
        >
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Aperçu A4 temps réel · Style éditorial sans cadre
            </span>
            <span className="text-[11px] text-[#6B7280]">Format A4 (210 × 297 mm)</span>
          </div>

          <div className="bg-[#EFEFF2] rounded-2xl p-3 sm:p-5 overflow-x-auto">
            {/* Feuille A4 pure blanche — zéro cadre interne, uniquement des filets horizontaux fins */}
            <article
              aria-label="Aperçu du devis A4 MIDEESSI"
              className="mx-auto w-full max-w-[680px] min-w-[320px] bg-white shadow-[0_8px_30px_rgba(17,17,17,0.08)] px-6 py-7 sm:px-11 sm:py-10 flex flex-col justify-between text-[#111111]"
              style={{ aspectRatio: '210 / 297' }}
            >
              <div>
                {/* En-tête document */}
                <header className="flex items-start justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
                  <img
                    src="/mideessi-light.webp"
                    alt="MIDEESSI"
                    className="h-9 sm:h-11 w-auto object-contain shrink-0"
                  />
                  <div className="text-right">
                    <h1 className="text-xl sm:text-[26px] font-bold tracking-[-0.02em] leading-[1.08] text-[#191970]">
                      Devis
                    </h1>
                    <p className="mt-1 text-[10px] sm:text-[11px] text-[#4B5563]">
                      Réf. {quote.reference.trim() || 'DEV-2026'} · {formattedDate}
                    </p>
                    {(quote.validity.trim() || quote.deliveryDelay.trim()) && (
                      <p className="mt-0.5 text-[9.5px] sm:text-[10px] text-[#6B7280]">
                        {[
                          quote.validity.trim() ? `Valable ${quote.validity.trim()}` : '',
                          quote.deliveryDelay.trim() ? `Délai ${quote.deliveryDelay.trim()}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                </header>

                {/* ÉMETTEUR / PROJET */}
                <section className="grid grid-cols-2 gap-6 mt-5">
                  <div>
                    <p className="text-[8.5px] sm:text-[9px] font-medium uppercase tracking-[0.09em] text-[#6B7280]">
                      ÉMETTEUR
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs font-bold text-[#111111]">
                      MIDEESSI TECH S.A.R.L.
                    </p>
                    <p className="mt-0.5 text-[9.5px] sm:text-[10.5px] text-[#4B5563] leading-[1.45]">
                      Îlot 1953, Parcelle O, Zogbo, Cotonou, Bénin
                    </p>
                    <p className="mt-0.5 text-[9.5px] sm:text-[10.5px] text-[#4B5563] leading-[1.45]">
                      contact@mideessi.com · +229 90 11 84 43
                    </p>
                  </div>

                  <div>
                    <p className="text-[8.5px] sm:text-[9px] font-medium uppercase tracking-[0.09em] text-[#6B7280]">
                      PROJET
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs font-bold text-[#111111]">
                      {quote.projectName.trim() || 'Nom du projet / Destinataire'}
                    </p>
                    {quote.zoneActivity.trim() && (
                      <p className="mt-0.5 text-[9.5px] sm:text-[10.5px] text-[#4B5563] leading-[1.45]">
                        {quote.zoneActivity.trim()}
                      </p>
                    )}
                    {quote.shortObject.trim() && (
                      <p className="mt-0.5 text-[9.5px] sm:text-[10.5px] text-[#4B5563] leading-[1.45]">
                        {quote.shortObject.trim()}
                      </p>
                    )}
                  </div>
                </section>

                {/* Tableau des prestations — zéro cadre, filets horizontaux fins uniquement */}
                <div className="mt-6">
                  <div className="flex items-center justify-between pb-2 border-b-[1.5px] border-[#191970]">
                    <span className="text-[10px] sm:text-[11px] font-bold text-[#191970]">
                      Prestation
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-bold text-[#191970] whitespace-nowrap">
                      Montant (FCFA)
                    </span>
                  </div>

                  <div className="divide-y divide-[#ECEEF2]">
                    {quote.lines.map((line) => (
                      <div
                        key={line.id}
                        className="py-2.5 flex items-start justify-between gap-5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[10.5px] sm:text-[11.5px] font-semibold text-[#111111] leading-[1.35]">
                            {line.title.trim() || 'Prestation'}
                          </p>
                          {line.description.trim() && (
                            <p className="mt-0.5 text-[9px] sm:text-[10px] text-[#4B5563] leading-[1.48]">
                              {line.description.trim()}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                          {line.included ? (
                            <span className="text-[10px] sm:text-[11px] font-semibold text-[#374151]">
                              Inclus
                            </span>
                          ) : (
                            <span className="text-[10.5px] sm:text-[11.5px] font-bold text-[#111111]">
                              {formatNumber(line.amount)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Total net à payer — sans encadré */}
                  <div className="mt-4 flex items-baseline justify-end gap-5 sm:gap-7">
                    <span className="text-[10px] sm:text-[11px] text-[#4B5563]">
                      Total net à payer (clé en main)
                    </span>
                    <span className="text-base sm:text-[19px] font-bold tracking-[-0.015em] text-[#191970] tabular-nums whitespace-nowrap">
                      {formatNumber(totalAmount)} FCFA
                    </span>
                  </div>
                </div>

                {/* Modalités & Suivi technique — 2 colonnes sans cadre */}
                {(activeModalitiesLabels.length > 0 ||
                  quote.enableMaintenance ||
                  quote.prerequisites.trim()) && (
                  <section className="grid grid-cols-1 sm:grid-cols-12 gap-6 mt-7">
                    <div className="sm:col-span-7 space-y-1.5">
                      {activeModalitiesLabels.length > 0 && (
                        <>
                          <h2 className="text-[10px] sm:text-[10.5px] font-bold text-[#191970]">
                            {activeModalitiesLabels.length > 1
                              ? 'Modalités de paiement au choix (contrat écrit & reçus)'
                              : 'Modalité de paiement (contrat écrit & reçu)'}
                          </h2>
                          {quote.enableCash && (
                            <p className="text-[9px] sm:text-[9.8px] text-[#4B5563] leading-[1.5]">
                              <strong className="font-semibold text-[#111111]">
                                Comptant (50 / 50) :
                              </strong>{' '}
                              {formatNumber(cashStart)} FCFA au démarrage, {formatNumber(cashDelivery)}{' '}
                              FCFA à la livraison (aucune pièce d’identité).
                            </p>
                          )}
                          {quote.enableAcces3 && (
                            <p className="text-[9px] sm:text-[9.8px] text-[#4B5563] leading-[1.5]">
                              <strong className="font-semibold text-[#111111]">
                                MIDEESSI ACCÈS — 3 mois :
                              </strong>{' '}
                              {formatNumber(acces3Upfront)} FCFA au démarrage + 2 ×{' '}
                              {formatNumber(acces3Monthly)} FCFA (à 30 et 60 jours, par contrat écrit).
                            </p>
                          )}
                          {quote.enableAcces6 && (
                            <p className="text-[9px] sm:text-[9.8px] text-[#4B5563] leading-[1.5]">
                              <strong className="font-semibold text-[#111111]">
                                MIDEESSI ACCÈS — 6 mois :
                              </strong>{' '}
                              {formatNumber(acces6Upfront)} FCFA au démarrage + 5 ×{' '}
                              {formatNumber(acces6Monthly)} FCFA (sur 5 mois, par contrat écrit).
                            </p>
                          )}
                        </>
                      )}
                    </div>

                    <div className="sm:col-span-5 space-y-1.5">
                      {(quote.enableMaintenance || quote.prerequisites.trim()) && (
                        <>
                          <h2 className="text-[10px] sm:text-[10.5px] font-bold text-[#191970]">
                            {quote.enableMaintenance && quote.prerequisites.trim()
                              ? 'Suivi technique & pré-requis'
                              : quote.enableMaintenance
                                ? 'Suivi technique'
                                : 'Pré-requis'}
                          </h2>
                          {quote.enableMaintenance && (
                            <p className="text-[9px] sm:text-[9.8px] text-[#4B5563] leading-[1.5]">
                              <strong className="font-semibold text-[#111111]">
                                1er mois de maintenance offert
                              </strong>{' '}
                              à la mise en ligne, puis optionnel à{' '}
                              {formatNumber(quote.maintenanceMonthly)} FCFA/mois
                              {quote.maintenanceDetails.trim()
                                ? ` (${quote.maintenanceDetails.trim()})`
                                : ''}
                              .
                            </p>
                          )}
                          {quote.prerequisites.trim() && (
                            <p className="text-[9px] sm:text-[9.8px] text-[#4B5563] leading-[1.5]">
                              Pré-requis : {quote.prerequisites.trim()}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </section>
                )}

                {/* Signatures */}
                <section className="grid grid-cols-2 gap-6 mt-7">
                  <div>
                    <p className="text-[10px] sm:text-[10.5px] font-bold text-[#111111]">
                      MIDEESSI TECH S.A.R.L.
                    </p>
                    <p className="mt-0.5 text-[9px] sm:text-[9.8px] text-[#4B5563]">
                      Vivotin Medessi COOVI, Gérant
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] sm:text-[10.5px] font-bold text-[#111111]">
                      Bon pour accord — Le Client
                    </p>
                    <p className="mt-0.5 text-[9px] sm:text-[9.8px] text-[#4B5563] leading-[1.45]">
                      {signatureMention}
                    </p>
                  </div>
                </section>
              </div>

              {/* Footer légal exact MIDEESSI TECH S.A.R.L. */}
              <footer className="mt-8 pt-2.5 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-[7.8px] sm:text-[8.5px] text-[#6B7280]">
                <span>
                  MIDEESSI TECH S.A.R.L. · Capital 3 000 000 FCFA · RCCM RB/COT/26 B 43411 · IFU 3202688549855 · Zogbo, Cotonou, Bénin
                </span>
                <span className="whitespace-nowrap">mideessi.com · +229 90 11 84 43</span>
              </footer>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}
