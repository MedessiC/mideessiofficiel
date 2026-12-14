import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, Search, X } from 'lucide-react';
import {
  type BookRecord,
  getBookSlug,
  normalizeBookCategory,
  parseBookChapters,
} from '../utils/bookMeta';
import BookHoverPopover, { type BookHoverItem } from './BookHoverPopover';

type ShelfItem = BookHoverItem;

interface ShelfThemeGroup {
  slug: string;
  engravedTitle: string;
  matchCategories: string[];
  upcomingDefaults: ShelfItem[];
}

const SHELF_GROUPS: ShelfThemeGroup[] = [
  {
    slug: 'Cybersécurité',
    engravedTitle: 'CYBERSÉCURITÉ',
    matchCategories: ['Cybersécurité'],
    upcomingDefaults: [
      {
        id: 'upcoming-cyber-momo',
        title: 'Protéger son compte & Mobile Money',
        category: 'Cybersécurité',
        statusLabel: 'À paraître',
        description:
          'Phishing SMS, arnaques par appel, double authentification et bons réflexes Mobile Money.',
        available: false,
        colorA: '#141560',
        colorB: '#1F297D',
      },
      {
        id: 'upcoming-cyber-pme',
        title: 'Hygiène numérique des PME',
        category: 'Cybersécurité',
        statusLabel: 'À paraître',
        description:
          'Sauvegardes régulières, gestion des accès en équipe et protection des données clients.',
        available: false,
        colorA: '#1E293B',
        colorB: '#334155',
      },
      {
        id: 'upcoming-cyber-wifi',
        title: 'Mots de passe & réseaux Wi-Fi',
        category: 'Cybersécurité',
        statusLabel: 'À paraître',
        description:
          'Gestionnaires de mots de passe, risques sur réseaux publics et chiffrement simple.',
        available: false,
        colorA: '#191970',
        colorB: '#0F172A',
      },
    ],
  },
  {
    slug: 'Développement',
    engravedTitle: 'DÉVELOPPEMENT & WEB',
    matchCategories: ['Développement', 'Design', 'Mobile'],
    upcomingDefaults: [
      {
        id: 'upcoming-dev-app',
        title: 'Déployer sa première app web',
        category: 'Développement',
        statusLabel: 'À paraître',
        description:
          'Architecture front moderne, base de données relationnelle et mise en ligne propre.',
        available: false,
        colorA: '#141560',
        colorB: '#1E297A',
      },
      {
        id: 'upcoming-design-ui',
        title: 'Interfaces propres & lisibles',
        category: 'Design',
        statusLabel: 'À paraître',
        description:
          'Hiérarchie visuelle, contrastes et ergonomie mobile qui inspirent confiance.',
        available: false,
        colorA: '#191970',
        colorB: '#101645',
      },
      {
        id: 'upcoming-mobile-first',
        title: 'Pensée Mobile-First en Afrique',
        category: 'Mobile',
        statusLabel: 'À paraître',
        description:
          'Optimiser la vitesse sous réseau lent, alléger les médias et soigner les gestes tactiles.',
        available: false,
        colorA: '#0F172A',
        colorB: '#1E293B',
      },
      {
        id: 'upcoming-dev-offline',
        title: 'Applications fiables hors-ligne',
        category: 'Développement',
        statusLabel: 'À paraître',
        description:
          'Concevoir des outils de terrain résilients grâce au stockage local.',
        available: false,
        colorA: '#191970',
        colorB: '#252D80',
      },
    ],
  },
  {
    slug: 'Entrepreneuriat',
    engravedTitle: 'ENTREPRENEURIAT & IA',
    matchCategories: ['Entrepreneuriat', 'Data & IA'],
    upcomingDefaults: [
      {
        id: 'upcoming-biz-momo',
        title: 'Lancer un service avec Mobile Money',
        category: 'Entrepreneuriat',
        statusLabel: 'À paraître',
        description:
          'Validation terrain, tarification claire et parcours d’encaissement adapté au marché béninois.',
        available: false,
        colorA: '#191970',
        colorB: '#29348E',
      },
      {
        id: 'upcoming-ia-daily',
        title: 'Automatiser avec l’IA au quotidien',
        category: 'Data & IA',
        statusLabel: 'À paraître',
        description:
          'Gagner du temps sur la rédaction, le support client et l’analyse sans perdre la main.',
        available: false,
        colorA: '#1E293B',
        colorB: '#334155',
      },
      {
        id: 'upcoming-biz-whatsapp',
        title: 'Vendre en ligne sans friction',
        category: 'Entrepreneuriat',
        statusLabel: 'À paraître',
        description:
          'Transformer les visites WhatsApp et réseaux sociaux en commandes régulières.',
        available: false,
        colorA: '#141560',
        colorB: '#191970',
      },
    ],
  },
];

interface Bookcase3DShelvesProps {
  books: BookRecord[];
  loading?: boolean;
  externalSearchQuery?: string;
  initialCategory?: string;
}

/**
 * Armoire de bibliothèque blanche 3D organisée par rangées thématiques :
 * - Thématiques gravées sur le bord supérieur en relief de chaque compartiment
 * - Barre recherche + filtre thématique intégré centrée juste après "RAYONS"
 * - Livres seuls posés sur le socle blanc (64px) inclinés à 8° vers le fond + reflet 3D
 * - Clic direct sur un guide publié vers sa fiche / lecteur, sans texte parasite dessous
 */
export default function Bookcase3DShelves({
  books,
  loading = false,
  externalSearchQuery = '',
  initialCategory = 'all',
}: Bookcase3DShelvesProps) {
  const [selectedTheme, setSelectedTheme] = useState<string>(initialCategory || 'all');
  const [localSearch, setLocalSearch] = useState('');
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [expandedThemes, setExpandedThemes] = useState<Record<string, boolean>>({});
  const [animKey, setAnimKey] = useState(0);
  const [hoverPreview, setHoverPreview] = useState<{
    item: BookHoverItem;
    anchorRect: DOMRect;
    seq: number;
  } | null>(null);
  const hoverSeqRef = useRef(0);
  const hoverTimerRef = useRef<number | null>(null);
  const closeGraceTimerRef = useRef<number | null>(null);
  const activeHoverIdRef = useRef<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    activeHoverIdRef.current = hoverPreview?.item.id ?? null;
  }, [hoverPreview]);

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const clearCloseGraceTimer = useCallback(() => {
    if (closeGraceTimerRef.current !== null) {
      window.clearTimeout(closeGraceTimerRef.current);
      closeGraceTimerRef.current = null;
    }
  }, []);

  const dismissHover = useCallback(() => {
    clearHoverTimer();
    clearCloseGraceTimer();
    activeHoverIdRef.current = null;
    setHoverPreview(null);
  }, [clearHoverTimer, clearCloseGraceTimer]);

  const scheduleCloseGrace = useCallback(() => {
    clearCloseGraceTimer();
    closeGraceTimerRef.current = window.setTimeout(() => {
      closeGraceTimerRef.current = null;
      activeHoverIdRef.current = null;
      setHoverPreview(null);
    }, 280);
  }, [clearCloseGraceTimer]);

  useEffect(() => {
    if (initialCategory) {
      setSelectedTheme(initialCategory);
    }
  }, [initialCategory]);

  // Préchargement silencieux des 4e de couverture pour une rotation fluide dès le 1er survol
  useEffect(() => {
    if (typeof window === 'undefined') return;
    books.forEach((b) => {
      if (b.back_cover_image) {
        const img = new window.Image();
        img.src = b.back_cover_image;
      }
    });
  }, [books]);

  useEffect(() => {
    window.addEventListener('scroll', dismissHover, { passive: true, capture: true });
    return () => {
      window.removeEventListener('scroll', dismissHover, { capture: true });
      clearHoverTimer();
      clearCloseGraceTimer();
    };
  }, [dismissHover, clearHoverTimer, clearCloseGraceTimer]);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [themeMenuOpen]);

  const combinedQuery = (localSearch || externalSearchQuery).trim().toLowerCase();

  const resolvedShelves = useMemo(() => {
    const mapBook = (book: BookRecord): ShelfItem => {
      const bookChapters = parseBookChapters(book.chapters);
      return {
        id: book.id,
        slug: getBookSlug(book),
        title: book.title,
        category: normalizeBookCategory(book.category),
        statusLabel:
          typeof book.price === 'number' && book.price > 0
            ? `${book.price.toLocaleString('fr-FR')} FCFA`
            : 'Gratuit',
        description: book.description || '',
        coverImage: book.cover_image,
        backCoverImage: book.back_cover_image,
        chapters: bookChapters,
        available: true,
        isNew: Boolean(book.is_new),
        pages: typeof book.pages === 'number' ? book.pages : undefined,
        chaptersCount: bookChapters.length || undefined,
        level: book.level,
        author: book.author || 'MIDEESSI Learn',
        colorA: '#191970',
        colorB: '#252D80',
      };
    };

    const mappedBooks = books.map(mapBook);
    const assignedIds = new Set<string>();

    const groups = SHELF_GROUPS.map((group) => {
      const realItems = mappedBooks.filter((item) => {
        if (group.matchCategories.includes(item.category)) {
          assignedIds.add(item.id);
          return true;
        }
        return false;
      });

      return {
        slug: group.slug,
        engravedTitle: group.engravedTitle,
        items: [...realItems, ...group.upcomingDefaults],
      };
    });

    const extraBooks = mappedBooks.filter((item) => !assignedIds.has(item.id));
    if (extraBooks.length > 0) {
      groups.push({
        slug: 'Autres',
        engravedTitle: 'AUTRES GUIDES',
        items: extraBooks,
      });
    }

    return groups;
  }, [books]);

  const filteredShelves = useMemo(() => {
    const base =
      selectedTheme === 'all'
        ? resolvedShelves
        : resolvedShelves.filter(
            (s) => s.slug.toLowerCase() === selectedTheme.toLowerCase()
          );

    return base
      .map((shelf) => ({
        ...shelf,
        items: combinedQuery
          ? shelf.items.filter(
              (item) =>
                item.title.toLowerCase().includes(combinedQuery) ||
                item.category.toLowerCase().includes(combinedQuery) ||
                item.description.toLowerCase().includes(combinedQuery)
            )
          : shelf.items,
      }))
      .filter((shelf) => shelf.items.length > 0);
  }, [resolvedShelves, selectedTheme, combinedQuery]);

  const handleThemeChange = (nextTheme: string) => {
    setSelectedTheme(nextTheme);
    setThemeMenuOpen(false);
    dismissHover();
    setAnimKey((k) => k + 1);
  };

  const handleBookPointerEnter = (
    e: PointerEvent<HTMLElement>,
    item: BookHoverItem
  ) => {
    if (e.pointerType === 'touch') return;
    clearCloseGraceTimer();
    if (activeHoverIdRef.current === item.id) {
      return;
    }
    dismissHover();
    const targetEl = e.currentTarget;
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = null;
      if (!targetEl.isConnected) return;
      const rect = targetEl.getBoundingClientRect();
      hoverSeqRef.current += 1;
      activeHoverIdRef.current = item.id;
      setHoverPreview({
        item,
        anchorRect: rect,
        seq: hoverSeqRef.current,
      });
    }, 2000);
  };

  const handleBookPointerLeave = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    clearHoverTimer();
    if (activeHoverIdRef.current !== null) {
      scheduleCloseGrace();
    }
  };

  const handleExploreMore = (slug: string, totalCount: number) => {
    if (expandedThemes[slug]) {
      setExpandedThemes((prev) => ({ ...prev, [slug]: false }));
      return;
    }
    if (totalCount > 3) {
      setExpandedThemes((prev) => ({ ...prev, [slug]: true }));
      return;
    }
    if (selectedTheme === slug) {
      setSelectedTheme('all');
      setAnimKey((k) => k + 1);
      return;
    }
    setSelectedTheme(slug);
    setAnimKey((k) => k + 1);
  };

  const selectedThemeLabel =
    selectedTheme === 'all'
      ? 'Tous les rayons'
      : resolvedShelves.find((s) => s.slug.toLowerCase() === selectedTheme.toLowerCase())?.slug ||
        selectedTheme;

  const bookWidth = 128;
  const bookHeight = 200;
  const bookDepth = 18;
  const halfDepth = bookDepth / 2;

  return (
    <div>
      <style>{`
        .bc-cabinet {
          position: relative;
          background-color: #F4F6FA;
          border: 1px solid #D5DCE8;
          border-radius: 16px;
          padding: 10px;
          box-shadow:
            inset 0 2px 0 #FFFFFF,
            0 28px 60px -28px rgba(15, 23, 42, 0.14),
            0 4px 12px rgba(15, 23, 42, 0.05);
        }

        @media (min-width: 640px) {
          .bc-cabinet {
            padding: 14px;
          }
        }

        .bc-crown-lintel {
          position: relative;
          z-index: 30;
          border-radius: 10px 10px 8px 8px;
          background: linear-gradient(180deg, #FFFFFF 0%, #F5F7FB 60%, #E7ECF4 100%);
          border: 1px solid #D8E0EC;
          box-shadow:
            inset 0 1.5px 0 #FFFFFF,
            0 8px 18px -8px rgba(15, 23, 42, 0.14);
          margin-bottom: 14px;
        }

        .bc-crown-bevel {
          height: 7px;
          width: 100%;
          border-radius: 9px 9px 0 0;
          background: linear-gradient(180deg, #E8EDF5 0%, #FFFFFF 100%);
          border-bottom: 1px solid rgba(255, 255, 255, 0.92);
        }

        .bc-crown-centered {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 10px 10px 12px;
        }

        @media (min-width: 640px) {
          .bc-crown-centered {
            flex-direction: row;
            gap: 14px;
            padding: 12px 18px 14px;
          }
        }

        .bc-search-combo {
          position: relative;
          display: flex;
          align-items: center;
          width: 100%;
          max-width: 540px;
          height: 40px;
          border-radius: 10px;
          background: linear-gradient(180deg, #E7ECF5 0%, #F3F6FB 45%, #FAFCFF 100%);
          border: 1px solid rgba(25, 25, 112, 0.15);
          box-shadow:
            inset 0 2px 5px rgba(15, 23, 42, 0.16),
            inset 0 1px 1px rgba(15, 23, 42, 0.1),
            0 1.5px 0 rgba(255, 255, 255, 0.98);
          transition: box-shadow 200ms ease, border-color 200ms ease, background 200ms ease;
        }

        .bc-search-combo:focus-within {
          border-color: rgba(25, 25, 112, 0.45);
          background: linear-gradient(180deg, #EDF1F8 0%, #FFFFFF 100%);
          box-shadow:
            inset 0 2px 4px rgba(25, 25, 112, 0.14),
            0 0 0 2px rgba(25, 25, 112, 0.14),
            0 1.5px 0 rgba(255, 255, 255, 0.98);
        }

        .bc-filter-wrap {
          position: relative;
          display: flex;
          align-items: center;
          height: 100%;
          border-right: 1px solid rgba(25, 25, 112, 0.12);
          box-shadow: 1px 0 0 rgba(255, 255, 255, 0.85);
          flex-shrink: 0;
        }

        .bc-filter-trigger {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          height: 100%;
          padding: 0 9px;
          font-size: 11.5px;
          font-weight: 700;
          line-height: 1;
          color: #191970;
          white-space: nowrap;
        }

        @media (min-width: 640px) {
          .bc-filter-trigger {
            gap: 6px;
            padding: 0 12px;
            font-size: 12px;
          }
        }

        .bc-filter-label {
          display: inline-block;
          max-width: 96px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        @media (min-width: 640px) {
          .bc-filter-label {
            max-width: none;
          }
        }

        .bc-search-input-wrap {
          display: flex;
          align-items: center;
          gap: 6px;
          flex: 1;
          min-width: 0;
          padding: 0 8px;
        }

        @media (min-width: 640px) {
          .bc-search-input-wrap {
            gap: 8px;
            padding: 0 12px;
          }
        }

        .bc-search-input {
          flex: 1;
          min-width: 0;
          background: transparent;
          border: none;
          outline: 2px solid transparent;
          font-size: 11.5px;
          font-weight: 600;
          color: #191970;
        }

        @media (min-width: 640px) {
          .bc-search-input {
            font-size: 12.5px;
          }
        }

        .bc-search-input::placeholder {
          color: rgba(71, 85, 105, 0.72);
          font-weight: 500;
        }

        .bc-bay-shell {
          position: relative;
          border-radius: 10px;
          background-color: #FFFFFF;
          border: 1px solid #DCE3EF;
          box-shadow:
            0 2px 6px rgba(15, 23, 42, 0.04),
            inset 0 1px 0 #FFFFFF;
          overflow: hidden;
        }

        .bc-upper-lintel {
          position: relative;
          z-index: 12;
          background: linear-gradient(180deg, #FFFFFF 0%, #F5F7FB 58%, #E7ECF4 100%);
          border-bottom: 1px solid #CFD7E5;
          box-shadow:
            inset 0 1.5px 0 #FFFFFF,
            0 8px 16px -6px rgba(15, 23, 42, 0.16);
        }

        .bc-upper-bevel {
          height: 6px;
          width: 100%;
          background: linear-gradient(180deg, #E8EDF5 0%, #FFFFFF 100%);
          border-bottom: 1px solid rgba(255, 255, 255, 0.9);
        }

        .bc-upper-face {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 9px 14px 10px;
        }

        @media (min-width: 640px) {
          .bc-upper-face {
            gap: 16px;
            padding: 9px 24px 10px;
          }
        }

        .bc-engraved-groove {
          width: 14px;
          height: 2px;
          border-radius: 999px;
          background-color: rgba(25, 25, 112, 0.24);
          box-shadow:
            inset 0 1px 1px rgba(15, 23, 42, 0.28),
            0 1px 0 rgba(255, 255, 255, 0.95);
          flex-shrink: 0;
        }

        @media (min-width: 640px) {
          .bc-engraved-groove {
            width: 22px;
          }
        }

        .bc-engraved-theme {
          font-size: 11.5px;
          font-weight: 800;
          letter-spacing: 0.05em;
          color: rgba(25, 25, 112, 0.58);
          text-shadow:
            0 -1px 0 rgba(15, 23, 42, 0.28),
            0 1.5px 0 rgba(255, 255, 255, 0.98);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        @media (min-width: 640px) {
          .bc-engraved-theme {
            font-size: 13.5px;
            letter-spacing: 0.08em;
          }
        }

        .bc-engraved-count {
          font-size: 11px;
          font-weight: 600;
          color: rgba(71, 85, 105, 0.72);
          text-shadow:
            0 -0.8px 0 rgba(15, 23, 42, 0.16),
            0 1px 0 rgba(255, 255, 255, 0.95);
        }

        @media (min-width: 640px) {
          .bc-engraved-count {
            font-size: 12px;
          }
        }

        .bc-bay {
          position: relative;
          overflow: hidden;
          padding: 8px 18px 20px;
          background: radial-gradient(92% 64% at 50% 4%, #FFFFFF 0%, #F7F9FC 62%, #EAEFF7 100%);
          box-shadow:
            inset 0 18px 26px -12px rgba(15, 23, 42, 0.13),
            inset 22px 0 26px -16px rgba(15, 23, 42, 0.09),
            inset -22px 0 26px -16px rgba(15, 23, 42, 0.09);
        }

        @media (min-width: 640px) {
          .bc-bay {
            padding-left: 36px;
            padding-right: 36px;
          }
        }

        .bc-row-books {
          position: relative;
          z-index: 10;
          display: flex;
          align-items: flex-end;
          justify-content: flex-start;
          gap: 24px;
          padding: 44px 8px 10px;
          overflow-x: auto;
          overflow-y: visible;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }

        .bc-row-books::-webkit-scrollbar {
          display: none;
        }

        @media (min-width: 640px) {
          .bc-row-books {
            justify-content: space-around;
            gap: 36px;
          }
        }

        .bc-ceiling {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 18px;
          background: linear-gradient(180deg, #DDE4F0 0%, #F4F7FB 100%);
          clip-path: polygon(0 0, 100% 0, 97.4% 100%, 2.6% 100%);
          pointer-events: none;
          z-index: 2;
        }

        .bc-led-strip {
          position: absolute;
          top: 15px;
          left: 4%;
          right: 4%;
          height: 3px;
          border-radius: 999px;
          background: linear-gradient(90deg, rgba(255,255,255,0) 0%, #FFFFFF 20%, #FFFFFF 80%, rgba(255,255,255,0) 100%);
          box-shadow: 0 6px 20px 5px rgba(255, 255, 255, 0.95);
          pointer-events: none;
          z-index: 3;
        }

        .bc-wall-left {
          position: absolute;
          top: 0;
          bottom: 14px;
          left: 0;
          width: 24px;
          background: linear-gradient(90deg, #DCE3EE 0%, #EEF2F8 74%, #F7F9FC 100%);
          clip-path: polygon(0 0, 100% 18px, 100% calc(100% - 74px), 0 100%);
          pointer-events: none;
          z-index: 2;
        }

        .bc-wall-right {
          position: absolute;
          top: 0;
          bottom: 14px;
          right: 0;
          width: 24px;
          background: linear-gradient(270deg, #DCE3EE 0%, #EEF2F8 74%, #F7F9FC 100%);
          clip-path: polygon(0 18px, 100% 0, 100% 100%, 0 calc(100% - 74px));
          pointer-events: none;
          z-index: 2;
        }

        .bc-socle-top {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 14px;
          height: 74px;
          clip-path: polygon(2.4% 0%, 97.6% 0%, 100% 100%, 0% 100%);
          background: linear-gradient(180deg, #E5ECF5 0%, #F7F9FC 24%, #FFFFFF 72%, #FFFFFF 100%);
          box-shadow:
            inset 0 6px 10px -4px rgba(15, 23, 42, 0.08),
            inset 0 1px 0 rgba(15, 23, 42, 0.06);
          z-index: 3;
          pointer-events: none;
        }

        .bc-rear-crease {
          position: absolute;
          left: 2.4%;
          right: 2.4%;
          bottom: 87px;
          height: 2px;
          background: linear-gradient(90deg, rgba(15,23,42,0.04) 0%, rgba(15,23,42,0.11) 50%, rgba(15,23,42,0.04) 100%);
          z-index: 4;
          pointer-events: none;
        }

        .bc-socle-lip {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 14px;
          background: linear-gradient(180deg, #FFFFFF 0%, #EEF2F8 62%, #D7DFEC 100%);
          border-top: 1px solid #FFFFFF;
          border-bottom: 1px solid #CFD7E5;
          z-index: 8;
          pointer-events: none;
        }

        .bc-lower-apron {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          padding: 8px 24px 9px;
          background: linear-gradient(180deg, #F8FAFD 0%, #EEF2F8 100%);
          border-top: 1px solid #FFFFFF;
        }

        .bc-engraved-more {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.05em;
          color: rgba(25, 25, 112, 0.62);
          text-shadow:
            0 -0.9px 0 rgba(15, 23, 42, 0.24),
            0 1.2px 0 rgba(255, 255, 255, 0.96);
          padding: 2px 6px;
          border-radius: 4px;
          transition: color 180ms ease;
        }

        .bc-engraved-more:hover {
          color: #191970;
          text-decoration: underline;
          text-underline-offset: 4px;
        }

        /* Trajectoire par le haut sans traverser le butoir : arrive au-dessus de la lèvre puis descend se caler derrière */
        @keyframes bcDropBehindLip {
          0% {
            opacity: 0;
            transform: translate3d(48px, -38px, 0px) rotateY(18deg) rotateX(0deg) scale(0.98);
          }
          56% {
            opacity: 1;
            transform: translate3d(0px, -24px, 0px) rotateY(14deg) rotateX(3deg) scale(1);
          }
          86% {
            opacity: 1;
            transform: translate3d(0px, 1px, 0px) rotateY(14deg) rotateX(8deg) scale(1);
          }
          100% {
            opacity: 1;
            transform: translate3d(0px, 0px, 0px) rotateY(14deg) rotateX(8deg) scale(1);
          }
        }

        @keyframes bcGoldSweep {
          0% { transform: translateX(-140%) skewX(-22deg); opacity: 0; }
          20% { opacity: 0.78; }
          52% { transform: translateX(220%) skewX(-22deg); opacity: 0; }
          100% { transform: translateX(220%) skewX(-22deg); opacity: 0; }
        }

        .bc-book-unit {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .bc-book-slot-stage {
          position: relative;
          z-index: 20;
          perspective: 1800px;
        }

        .bc-book-wrap {
          position: relative;
          transform-style: preserve-3d;
          transform-origin: center bottom;
          opacity: 0;
          animation: bcDropBehindLip 860ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .bc-book-body {
          position: relative;
          transform-style: preserve-3d;
          transform-origin: center bottom;
          transition: transform 340ms cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        .bc-book-unit-interactive:hover .bc-book-body,
        .bc-book-unit-interactive:focus-visible .bc-book-body {
          transform: translate3d(0, -16px, 0) rotateY(-10deg) rotateX(-6deg);
        }

        .bc-book-face {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }

        .bc-wall-cast {
          position: absolute;
          top: 6px;
          bottom: 0;
          left: 8px;
          right: -14px;
          border-radius: 4px;
          background: linear-gradient(120deg, rgba(15, 23, 42, 0.17) 0%, rgba(15, 23, 42, 0.05) 55%, transparent 100%);
          filter: blur(6px);
          transform: translateZ(-26px);
          pointer-events: none;
        }

        /* Berceau Avant Large sans traversée (Option 1) + Or brillant EN VEDETTE */
        .bc-cradle-pocket-back {
          position: relative;
          z-index: 10;
          width: 140px;
          height: 12px;
          margin-top: -11px;
          clip-path: polygon(8% 0%, 92% 0%, 100% 100%, 0% 100%);
          pointer-events: none;
        }

        .bc-cradle-pocket-back.is-gold {
          background: linear-gradient(180deg, #9A6E08 0%, #D4A11E 100%);
        }

        .bc-cradle-pocket-back.is-std {
          background: linear-gradient(180deg, #CBD5E1 0%, #E8EDF5 100%);
        }

        .bc-cradle-front {
          position: relative;
          z-index: 30;
          width: 140px;
          margin-top: -11px;
          pointer-events: none;
        }

        .bc-cradle-top {
          height: 5px;
          width: 100%;
          clip-path: polygon(3% 0%, 97% 0%, 100% 100%, 0% 100%);
        }

        .bc-cradle-top.is-gold { background: #FFF2A6; }
        .bc-cradle-top.is-std  { background: #FFFFFF; }

        .bc-cradle-face {
          height: 21px;
          width: 100%;
          border-radius: 3px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 0.14em;
        }

        .bc-gold-metal-face {
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #B8860B 0%, #E7BE3A 28%, #FFF0A0 50%, #D9A726 74%, #9A6E08 100%);
          border-top: 1px solid #FFF7C2;
          border-bottom: 1.5px solid #8A6104;
          color: #3E2800;
          text-shadow: 0 1px 0 rgba(255, 248, 198, 0.85), 0 -0.8px 0 rgba(105, 72, 0, 0.35);
          box-shadow: 0 8px 18px -4px rgba(184, 134, 11, 0.44), 0 3px 6px rgba(15, 23, 42, 0.18);
        }

        .bc-gold-metal-face::after {
          content: "";
          position: absolute;
          inset: -4px auto -4px 0;
          width: 48%;
          background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.75) 50%, rgba(255,255,255,0) 100%);
          animation: bcGoldSweep 3.4s ease-in-out infinite;
          pointer-events: none;
        }

        .bc-std-block-face {
          background: linear-gradient(180deg, #FFFFFF 0%, #EDF1F8 58%, #DDE4F0 100%);
          border-top: 1px solid #FFFFFF;
          border-bottom: 1.5px solid #C5CFE0;
          color: rgba(25, 25, 112, 0.55);
          box-shadow: 0 7px 14px -5px rgba(15, 23, 42, 0.22);
        }

        .bc-cradle-shadow {
          height: 8px;
          width: 92%;
          margin: -2px auto 0;
          border-radius: 999px;
          background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.3) 0%, rgba(15, 23, 42, 0) 80%);
          filter: blur(3px);
        }

        .bc-cradle-shadow-gold {
          height: 10px;
          width: 96%;
          margin: -2px auto 0;
          border-radius: 999px;
          background: radial-gradient(ellipse at center, rgba(180, 128, 8, 0.34) 0%, rgba(15, 23, 42, 0.16) 45%, rgba(15, 23, 42, 0) 82%);
          filter: blur(4px);
        }

        @media (prefers-reduced-motion: reduce) {
          .bc-book-wrap {
            opacity: 1 !important;
            animation: none !important;
          }
          .bc-gold-metal-face::after {
            animation: none !important;
          }
        }

        /* ── Vue mobile (< 768px) : Grille 2 colonnes épurée, sans armoire ── */
        .bcm-mobile {
          display: block;
        }
        .bc-cabinet {
          display: none;
        }

        @media (min-width: 768px) {
          .bcm-mobile {
            display: none;
          }
          .bc-cabinet {
            display: block;
          }
        }

        .bcm-search-box {
          display: flex;
          align-items: center;
          gap: 8px;
          height: 42px;
          padding: 0 14px;
          border-radius: 14px;
          background-color: #F4F6FA;
          border: 1px solid #E2E8F0;
          transition: border-color 180ms ease, background-color 180ms ease, box-shadow 180ms ease;
        }
        .bcm-search-box:focus-within {
          background-color: #FFFFFF;
          border-color: #191970;
          box-shadow: 0 0 0 2px rgba(25, 25, 112, 0.12);
        }
        .bcm-search-input {
          flex: 1;
          min-width: 0;
          background: transparent;
          border: none;
          outline: none;
          font-size: 13px;
          font-weight: 500;
          color: #191970;
        }
        .bcm-search-input::placeholder {
          color: #64748B;
        }

        .bcm-chips-row {
          display: flex;
          align-items: center;
          gap: 8px;
          overflow-x: auto;
          padding-bottom: 4px;
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .bcm-chips-row::-webkit-scrollbar {
          display: none;
        }

        .bcm-chip {
          flex-shrink: 0;
          padding: 7px 14px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 600;
          border: 1px solid #E2E8F0;
          background-color: #F4F6FA;
          color: #191970;
          transition: all 160ms ease;
        }
        .bcm-chip.is-active {
          background-color: #191970;
          border-color: #191970;
          color: #FFFFFF;
          box-shadow: 0 4px 10px rgba(25, 25, 112, 0.2);
        }

        .bcm-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .bcm-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 10px;
          padding: 14px 10px 12px;
          border-radius: 18px;
          background-color: #F8FAFC;
          border: 1px solid #E5E7EB;
          transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
        }
        .bcm-card.is-featured {
          background: linear-gradient(145deg, #FEF8E2 0%, #FFFFFF 58%, #F6F9FF 100%);
          border: 1.5px solid rgba(212, 161, 30, 0.58);
          box-shadow: 0 12px 26px -14px rgba(180, 130, 12, 0.35);
        }
        .bcm-card.is-interactive:active {
          transform: scale(0.985);
        }

        .bcm-book-3d {
          position: relative;
          width: 88px;
          height: 132px;
          border-radius: 3px 7px 7px 3px;
          border-left: 5px solid #191970;
          overflow: hidden;
          transform: perspective(600px) rotateY(-12deg) rotateX(3deg);
          box-shadow: -6px 12px 20px rgba(15, 23, 42, 0.22);
          flex-shrink: 0;
        }

        .bcm-card-title {
          font-size: 12px;
          font-weight: 700;
          line-height: 1.32;
          color: #191970;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>

      {/* Vue Mobile (< 768px) : Grille 2 colonnes fluide sans armoire */}
      <div className="bcm-mobile space-y-4">
        <div className="space-y-2.5">
          <div className="bcm-search-box" role="search">
            <Search className="w-4 h-4 text-[#191970] opacity-60 shrink-0" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Rechercher un guide, un thème..."
              aria-label="Rechercher un livre dans la bibliothèque"
              className="bcm-search-input"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch('')}
                aria-label="Effacer la recherche"
                className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#191970]/10 text-[#191970] shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="bcm-chips-row" role="tablist" aria-label="Filtrer par thématique">
            <button
              type="button"
              role="tab"
              aria-selected={selectedTheme === 'all'}
              onClick={() => handleThemeChange('all')}
              className={`bcm-chip ${selectedTheme === 'all' ? 'is-active' : ''}`}
            >
              Tous
            </button>
            {resolvedShelves.map((shelf) => {
              const active = selectedTheme.toLowerCase() === shelf.slug.toLowerCase();
              return (
                <button
                  key={shelf.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleThemeChange(shelf.slug)}
                  className={`bcm-chip ${active ? 'is-active' : ''}`}
                >
                  {shelf.slug}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 py-4" aria-label="Chargement des livres">
            <p className="text-xs font-semibold text-[#64748B] text-center">
              Chargement des guides MIDEESSI Learn...
            </p>
            <div className="bcm-grid">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-52 rounded-2xl bg-[#F4F6FA] border border-[#E5E7EB] animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : filteredShelves.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-2xl bg-[#F8FAFC] border border-dashed border-[#D5DCE8] space-y-3">
            <BookOpen className="w-7 h-7 text-[#191970] mx-auto" />
            <p className="text-xs font-bold text-[#191970]">
              Aucun guide trouvé pour cette recherche
            </p>
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                setSelectedTheme('all');
                setAnimKey((k) => k + 1);
              }}
              className="px-4 py-2 rounded-xl bg-[#191970] text-white text-xs font-semibold"
            >
              Afficher tous les guides
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredShelves.map((shelf) => {
              const isExpanded = Boolean(expandedThemes[shelf.slug]);
              const visibleMobileItems = isExpanded ? shelf.items : shelf.items.slice(0, 4);
              const hiddenMobileCount = Math.max(0, shelf.items.length - 4);

              return (
                <div key={`mob-${shelf.slug}`} className="space-y-3">
                  <div className="flex items-baseline justify-between px-0.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#191970]">
                      {shelf.engravedTitle}
                    </h3>
                    <span className="text-xs font-semibold text-[#64748B]">
                      {shelf.items.length} {shelf.items.length > 1 ? 'ouvrages' : 'ouvrage'}
                    </span>
                  </div>

                  <div className="bcm-grid">
                    {visibleMobileItems.map((item) => {
                      const isFeatured = Boolean(item.available && item.isNew);
                      const cardBody = (
                        <>
                          <div className="bcm-book-3d">
                            {item.coverImage ? (
                              <img
                                src={item.coverImage}
                                alt={item.title}
                                loading="eager"
                                decoding="sync"
                                className="block w-full h-full object-cover"
                              />
                            ) : (
                              <div
                                className="w-full h-full p-2.5 flex flex-col justify-between text-left text-[#FAFAFA]"
                                style={{
                                  background: `linear-gradient(145deg, ${item.colorA} 0%, ${item.colorB} 100%)`,
                                }}
                              >
                                <span
                                  className="font-bold uppercase tracking-wider text-[#FFD700] truncate"
                                  style={{ fontSize: '8px' }}
                                >
                                  {item.category}
                                </span>
                                <p
                                  className="font-bold leading-tight text-white"
                                  style={{ fontSize: '10.5px' }}
                                >
                                  {item.title}
                                </p>
                                <span style={{ fontSize: '8.5px', color: 'rgba(255,255,255,0.72)' }}>
                                  {item.statusLabel}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="w-full space-y-1">
                            <p className="bcm-card-title">{item.title}</p>
                            <span
                              className="block font-semibold text-[#64748B]"
                              style={{ fontSize: '10.5px' }}
                            >
                              {item.statusLabel}
                            </span>
                          </div>
                        </>
                      );

                      if (item.available) {
                        return (
                          <Link
                            key={item.id}
                            to={`/librairies/${item.slug || item.id}`}
                            className={`bcm-card is-interactive ${isFeatured ? 'is-featured' : ''}`}
                            aria-label={`Ouvrir ${item.title}`}
                          >
                            {cardBody}
                          </Link>
                        );
                      }

                      return (
                        <div key={item.id} className="bcm-card">
                          {cardBody}
                        </div>
                      );
                    })}
                  </div>

                  {hiddenMobileCount > 0 && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedThemes((prev) => ({
                            ...prev,
                            [shelf.slug]: !prev[shelf.slug],
                          }))
                        }
                        className="text-xs font-bold text-[#191970] px-3 py-1.5 rounded-full bg-[#F4F6FA] border border-[#E2E8F0]"
                      >
                        {isExpanded ? 'Réduire' : `Voir plus (+${hiddenMobileCount})`}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Armoire blanche 3D complète (Desktop uniquement >= 768px) */}
      <div className="bc-cabinet">
        {/* Traverse supérieure centrée : barre recherche + filtre intégrée */}
        <div className="bc-crown-lintel">
          <div className="bc-crown-bevel" aria-hidden="true" />
          <div className="bc-crown-centered">
            <div className="bc-search-combo" role="search">
              {/* Menu thématique intégré centré verticalement sans double chevron natif */}
              <div ref={menuContainerRef} className="bc-filter-wrap">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={themeMenuOpen}
                  aria-label="Filtrer par thématique"
                  onClick={() => setThemeMenuOpen((prev) => !prev)}
                  className="bc-filter-trigger"
                >
                  {selectedTheme === 'all' ? (
                    <>
                      <span className="sm:hidden">Rayons</span>
                      <span className="hidden sm:inline">Tous les rayons</span>
                    </>
                  ) : (
                    <span className="bc-filter-label">{selectedThemeLabel}</span>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#191970] transition-transform duration-150 ${
                      themeMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {themeMenuOpen && (
                  <div
                    role="listbox"
                    className="absolute left-0 top-full mt-2 rounded-xl bg-white border border-[#E5E7EB] shadow-lg py-1.5 z-50"
                    style={{ minWidth: '200px' }}
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedTheme === 'all'}
                      onClick={() => handleThemeChange('all')}
                      className={`w-full text-left px-3.5 py-2 text-xs font-semibold transition-colors ${
                        selectedTheme === 'all'
                          ? 'bg-[#191970] text-white'
                          : 'text-[#111111] hover:bg-[#F3F4F6]'
                      }`}
                    >
                      Tous les rayons
                    </button>
                    {resolvedShelves.map((shelf) => {
                      const active =
                        selectedTheme.toLowerCase() === shelf.slug.toLowerCase();
                      return (
                        <button
                          key={shelf.slug}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => handleThemeChange(shelf.slug)}
                          className={`w-full text-left px-3.5 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-[#191970] text-white'
                              : 'text-[#111111] hover:bg-[#F3F4F6]'
                          }`}
                        >
                          {shelf.slug}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bc-search-input-wrap">
                <Search className="w-4 h-4 text-[#191970] opacity-60 shrink-0" />
                <input
                  type="search"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Rechercher un livre..."
                  aria-label="Rechercher un livre dans la bibliothèque"
                  className="bc-search-input"
                />
                {localSearch && (
                  <button
                    type="button"
                    onClick={() => setLocalSearch('')}
                    aria-label="Effacer la recherche"
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#191970]/10 text-[#191970] hover:bg-[#141560] hover:text-white transition-colors shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Compartiments thématiques */}
        {loading ? (
          <div className="bc-bay-shell">
            <div className="bc-upper-lintel">
              <div className="bc-upper-bevel" aria-hidden="true" />
              <div className="bc-upper-face">
                <span className="bc-engraved-theme">CHARGEMENT DES RAYONS</span>
              </div>
            </div>
            <div className="bc-bay px-6 py-16 text-center relative">
              <div className="bc-ceiling" aria-hidden="true" />
              <div className="bc-led-strip" aria-hidden="true" />
              <p className="relative z-10 text-sm font-medium text-[#4B5563]">
                Ouverture de la bibliothèque MIDEESSI Learn...
              </p>
            </div>
          </div>
        ) : filteredShelves.length === 0 ? (
          <div className="bc-bay-shell">
            <div className="bc-upper-lintel">
              <div className="bc-upper-bevel" aria-hidden="true" />
              <div className="bc-upper-face">
                <span className="bc-engraved-theme">AUCUN OUVRAGE</span>
              </div>
            </div>
            <div className="bc-bay px-6 py-12 text-center relative">
              <div className="bc-ceiling" aria-hidden="true" />
              <div className="bc-led-strip" aria-hidden="true" />
              <div className="relative z-10 space-y-3">
                <BookOpen className="w-8 h-8 text-[#191970] mx-auto" />
                <p className="text-sm font-semibold text-[#191970]">
                  Aucun guide trouvé pour cette recherche
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setLocalSearch('');
                    setSelectedTheme('all');
                    setAnimKey((k) => k + 1);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#191970] text-white text-xs font-semibold hover:bg-[#141560] transition-colors"
                >
                  Afficher tous les rayons
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredShelves.map((shelf, rowIndex) => {
              const isExpanded = Boolean(expandedThemes[shelf.slug]);
              const visibleItems = isExpanded ? shelf.items : shelf.items.slice(0, 3);
              const hiddenCount = Math.max(0, shelf.items.length - 3);

              return (
                <div key={`${shelf.slug}-${animKey}`} className="bc-bay-shell">
                  {/* Bord supérieur 3D du compartiment avec thématique gravée */}
                  <div className="bc-upper-lintel">
                    <div className="bc-upper-bevel" aria-hidden="true" />
                    <div className="bc-upper-face">
                      <div className="inline-flex items-center gap-2.5 min-w-0">
                        <span className="bc-engraved-groove" aria-hidden="true" />
                        <span className="bc-engraved-theme">{shelf.engravedTitle}</span>
                        <span className="bc-engraved-groove hidden sm:inline-block" aria-hidden="true" />
                      </div>
                      <span className="bc-engraved-count shrink-0">
                        {shelf.items.length} {shelf.items.length > 1 ? 'ouvrages' : 'ouvrage'}
                      </span>
                    </div>
                  </div>

                  {/* Caisson intérieur blanc avec lumière LED + socle de soutien 64px */}
                  <div className="bc-bay">
                    <div className="bc-ceiling" aria-hidden="true" />
                    <div className="bc-led-strip" aria-hidden="true" />
                    <div className="bc-wall-left" aria-hidden="true" />
                    <div className="bc-wall-right" aria-hidden="true" />
                    <div className="bc-rear-crease" aria-hidden="true" />
                    <div className="bc-socle-top" aria-hidden="true" />
                    <div className="bc-socle-lip" aria-hidden="true" />

                    <div className="bc-row-books">
                      {visibleItems.map((item, idx) => {
                        const delayMs = rowIndex * 150 + idx * 100;
                        const spineTitle =
                          item.title.length > 22 ? `${item.title.slice(0, 20)}…` : item.title;
                        const isNew = Boolean(item.isNew);
                        const stateCls = isNew ? 'is-gold' : 'is-std';

                        const unitContent = (
                          <>
                            <div className="bc-book-slot-stage">
                              <div
                                className="bc-book-wrap"
                                style={{
                                  width: bookWidth,
                                  height: bookHeight,
                                  animationDelay: `${delayMs}ms`,
                                }}
                              >
                                <div
                                  className="bc-book-body"
                                  style={{ width: bookWidth, height: bookHeight }}
                                >
                                  <div className="bc-wall-cast" aria-hidden="true" />

                                  {/* 1. Couverture */}
                                  <div
                                    className="bc-book-face overflow-hidden rounded-r-md"
                                    style={{
                                      transform: `translateZ(${halfDepth}px)`,
                                      boxShadow:
                                        'inset 3px 0 6px rgba(0,0,0,0.16), 3px 4px 12px rgba(15,23,42,0.14)',
                                    }}
                                  >
                                    {item.coverImage ? (
                                      <img
                                        src={item.coverImage}
                                        alt={item.title}
                                        loading="eager"
                                        decoding="sync"
                                        className="relative z-[1] block w-full h-full object-cover"
                                        style={{
                                          backfaceVisibility: 'hidden',
                                          WebkitBackfaceVisibility: 'hidden',
                                        }}
                                      />
                                    ) : (
                                      <div
                                        className="w-full h-full p-3.5 flex flex-col justify-between text-left text-[#FAFAFA]"
                                        style={{
                                          background: `linear-gradient(145deg, ${item.colorA} 0%, ${item.colorB} 100%)`,
                                        }}
                                      >
                                        <span className="text-xs font-semibold text-[#FFD700]">
                                          {item.category}
                                        </span>
                                        <div>
                                          <div className="w-6 h-0.5 bg-[#FFD700] mb-2" />
                                          <p className="text-sm font-bold leading-snug">{item.title}</p>
                                        </div>
                                        <span className="text-xs text-[#E2E8F0]">{item.statusLabel}</span>
                                      </div>
                                    )}
                                    <div
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-y-0 left-0 z-[2] w-2.5"
                                      style={{
                                        background:
                                          'linear-gradient(90deg, rgba(0,0,0,0.2) 0%, rgba(255,255,255,0.16) 45%, transparent 100%)',
                                      }}
                                    />
                                  </div>

                                  {/* 2. Dos relié (#191970 + or) */}
                                  <div
                                    className="bc-book-face flex items-center justify-center bg-[#191970]"
                                    style={{
                                      width: bookDepth,
                                      left: -halfDepth,
                                      right: 'auto',
                                      transform: 'rotateY(-90deg)',
                                      boxShadow: 'inset -2px 0 4px rgba(0,0,0,0.22)',
                                    }}
                                  >
                                    <span
                                      className="font-bold text-[#FFD700] whitespace-nowrap"
                                      style={{
                                        writingMode: 'vertical-rl',
                                        transform: 'rotate(180deg)',
                                        fontSize: '10px',
                                        letterSpacing: '0.06em',
                                      }}
                                    >
                                      {spineTitle}
                                    </span>
                                  </div>

                                  {/* 3. Tranche papier droite */}
                                  <div
                                    className="bc-book-face"
                                    style={{
                                      width: bookDepth - 2,
                                      top: 3,
                                      bottom: 3,
                                      left: 'auto',
                                      right: -(halfDepth - 1),
                                      transform: 'rotateY(90deg)',
                                      backgroundColor: '#F4F1EA',
                                      borderTop: '1px solid #D6D1C4',
                                      borderBottom: '1px solid #D6D1C4',
                                    }}
                                  />

                                  {/* 4. Tranche haute */}
                                  <div
                                    className="bc-book-face"
                                    style={{
                                      height: bookDepth - 2,
                                      left: 2,
                                      right: 2,
                                      top: -(halfDepth - 1),
                                      bottom: 'auto',
                                      transform: 'rotateX(90deg)',
                                      backgroundColor: '#EFECE3',
                                      border: '1px solid #D6D1C4',
                                    }}
                                  />

                                  {/* 5. Tranche basse calée dans le berceau */}
                                  <div
                                    className="bc-book-face"
                                    style={{
                                      height: bookDepth - 2,
                                      left: 2,
                                      right: 2,
                                      top: 'auto',
                                      bottom: -(halfDepth - 1),
                                      transform: 'rotateX(-90deg)',
                                      backgroundColor: '#E6E1D5',
                                      border: '1px solid #D6D1C4',
                                    }}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Berceau carré 3D (Option 1) : arrière z:10, livre z:20, lèvre avant z:30 */}
                            <div className={`bc-cradle-pocket-back ${stateCls}`} aria-hidden="true" />
                            <div className="bc-cradle-front" aria-hidden="true">
                              <div className={`bc-cradle-top ${stateCls}`} />
                              <div
                                className={`bc-cradle-face ${
                                  isNew ? 'bc-gold-metal-face' : 'bc-std-block-face'
                                }`}
                              >
                                {isNew ? 'EN VEDETTE' : ''}
                              </div>
                              <div className={isNew ? 'bc-cradle-shadow-gold' : 'bc-cradle-shadow'} />
                            </div>
                          </>
                        );

                        if (item.available) {
                          return (
                            <Link
                              key={item.id}
                              to={`/librairies/${item.slug || item.id}`}
                              onPointerEnter={(e) => handleBookPointerEnter(e, item)}
                              onPointerLeave={handleBookPointerLeave}
                              onClick={dismissHover}
                              className="bc-book-unit bc-book-unit-lip bc-book-unit-interactive shrink-0 focus-visible:outline-none"
                              style={{ width: bookWidth + 26 }}
                              aria-label={`Ouvrir ${item.title}${isNew ? ' (En vedette)' : ''}`}
                            >
                              {unitContent}
                            </Link>
                          );
                        }

                        return (
                          <div
                            key={item.id}
                            onPointerEnter={(e) => handleBookPointerEnter(e, item)}
                            onPointerLeave={handleBookPointerLeave}
                            className="bc-book-unit bc-book-unit-lip shrink-0 cursor-default"
                            style={{ width: bookWidth + 26 }}
                          >
                            {unitContent}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Petit texte gravé "Voir plus ..." sous chaque rangée */}
                  <div className="bc-lower-apron">
                    <button
                      type="button"
                      onClick={() => handleExploreMore(shelf.slug, shelf.items.length)}
                      className="bc-engraved-more"
                    >
                      <span>
                        {isExpanded && hiddenCount > 0
                          ? 'Réduire le rayon'
                          : selectedTheme.toLowerCase() === shelf.slug.toLowerCase() && hiddenCount === 0
                          ? 'Tous les rayons'
                          : 'Voir plus ...'}
                      </span>
                      {!isExpanded && hiddenCount > 0 && (
                        <span className="text-xs opacity-75">(+{hiddenCount})</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Fenêtre contextuelle au survol d'un livre (≥ 2 s, persistante au survol de la fenêtre) */}
      <BookHoverPopover
        item={hoverPreview?.item ?? null}
        anchorRect={hoverPreview?.anchorRect ?? null}
        seq={hoverPreview?.seq ?? 0}
        onPopoverMouseEnter={clearCloseGraceTimer}
        onPopoverMouseLeave={scheduleCloseGrace}
        onActionNavigate={dismissHover}
      />
    </div>
  );
}
