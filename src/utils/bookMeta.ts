export interface BookChapter {
  num: number;
  title: string;
  page?: number;
}

export interface BookRecord {
  id: string;
  slug?: string | null;
  title: string;
  description: string;
  category?: string;
  price?: string | number;
  author?: string;
  rating?: number;
  views?: number;
  students?: number;
  pages?: number;
  downloads?: number;
  level?: string;
  is_new?: boolean;
  is_bestseller?: boolean;
  cover_image?: string;
  back_cover_image?: string;
  cover_color?: string;
  article_url?: string;
  buy_url?: string;
  pdf_url?: string;
  week_added?: string;
  chapters?: BookChapter[] | string | null;
  created_at?: string;
  updated_at?: string;
}

export const LIBRARY_CATEGORIES = [
  'Tous',
  'Cybersécurité',
  'Développement',
  'Design',
  'Entrepreneuriat',
  'Data & IA',
  'Mobile',
] as const;

const CATEGORY_ALIASES: Record<string, string> = {
  cybersec: 'Cybersécurité',
  cybersécurité: 'Cybersécurité',
  cybersecurite: 'Cybersécurité',
  webdev: 'Développement',
  'web dev': 'Développement',
  developpement: 'Développement',
  développement: 'Développement',
  design: 'Design',
  business: 'Entrepreneuriat',
  entrepreneuriat: 'Entrepreneuriat',
  data: 'Data & IA',
  'data & ia': 'Data & IA',
  mobile: 'Mobile',
};

/**
 * Normalizes legacy admin category slugs (e.g. "cybersec", "webdev")
 * into consistent French display labels used in Library and Learn filters.
 */
export function normalizeBookCategory(raw?: string | null): string {
  const cleaned = (raw || '').trim();
  if (!cleaned) return 'Guide';
  return CATEGORY_ALIASES[cleaned.toLowerCase()] || cleaned;
}

/**
 * Parses `chapters` whether Supabase returns a JSON array or a serialized string.
 */
export function parseBookChapters(raw?: BookRecord['chapters']): BookChapter[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter((c): c is BookChapter => Boolean(c && typeof c.title === 'string'));
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((c): c is BookChapter => Boolean(c && typeof c.title === 'string'))
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

export const DEFAULT_BOOK_PRICE = 2000;

/**
 * Formats book price consistently (no free books in the library).
 */
export function formatBookPrice(price?: string | number | null): string {
  const numeric = typeof price === 'string' ? Number(price) : price;
  const effective =
    typeof numeric === 'number' && !Number.isNaN(numeric) && numeric > 0
      ? numeric
      : DEFAULT_BOOK_PRICE;
  return `${effective.toLocaleString('fr-FR')} FCFA`;
}

const BOOK_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isBookUuid(value?: string | null): boolean {
  return Boolean(value && BOOK_UUID_REGEX.test(value.trim()));
}

/**
 * Generates a clean, accent-free SEO URL slug from a book title.
 */
export function slugifyBookTitle(value?: string | null): string {
  const cleaned = (value || '')
    .replace(/[œŒ]/g, 'oe')
    .replace(/[æÆ]/g, 'ae')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'livre';
}

/**
 * Returns the canonical URL slug for a book, falling back to title slugification or ID.
 */
export function getBookSlug(book: Pick<BookRecord, 'id' | 'title'> & { slug?: string | null }): string {
  const explicit = (book.slug || '').trim();
  if (explicit) return explicit;
  if ((book.title || '').trim()) return slugifyBookTitle(book.title);
  return book.id;
}

export interface BookNarrative {
  exploreText: string;
  afterReadingText: string;
  sommaireSummary: string;
}

/**
 * Extracts crisp grammatical Hero ("Ce livre explore...", "Après lecture...")
 * and Sommaire descriptions dynamically from any BookRecord & its chapters.
 */
export function buildBookNarrative(
  book: Pick<BookRecord, 'title' | 'description' | 'category'>,
  chapters: BookChapter[]
): BookNarrative {
  const raw = (book.description || '').replace(/\s+/g, ' ').trim();
  const category = normalizeBookCategory(book.category);

  let exploreText = raw || `les notions fondamentales de ${category}.`;
  let afterReadingText = '';

  const colonIdx = raw.indexOf(':');
  if (colonIdx !== -1 && colonIdx < raw.length - 12) {
    const afterColon = raw.slice(colonIdx + 1).trim();
    const parts = afterColon
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (parts.length >= 4) {
      const splitPoint = Math.ceil(parts.length / 2);
      const firstHalf = parts.slice(0, splitPoint).join(', ').replace(/\.+$/, '');
      const secondHalf = parts.slice(splitPoint).join(', ').replace(/\.+$/, '');
      exploreText = `${firstHalf}.`;
      afterReadingText = `maîtriser ${secondHalf}.`;
    } else {
      exploreText = afterColon.replace(/\.+$/, '') + '.';
    }
  } else {
    const sentences = raw
      .split(/(?<=[.!?…])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length >= 2) {
      exploreText = sentences[0].replace(/^Ce guide\s+/i, '');
      afterReadingText = `appliquer concrètement les acquis du livre : ${sentences.slice(1).join(' ')}`;
    }
  }

  if (!afterReadingText) {
    if (chapters.length >= 2) {
      afterReadingText = `passer de « ${chapters[0].title} » à « ${chapters[chapters.length - 1].title} » avec des repères concrets.`;
    } else {
      afterReadingText = `appliquer immédiatement les méthodes présentées dans « ${book.title} ».`;
    }
  }

  const sommaireSummary =
    chapters.length >= 2
      ? `Ce guide progresse en ${chapters.length} chapitres structurés, depuis « ${chapters[0].title} » jusqu’à « ${chapters[chapters.length - 1].title} ».`
      : `Découvre les points essentiels abordés dans « ${book.title} » avant de lancer la lecture.`;

  return { exploreText, afterReadingText, sommaireSummary };
}

export function getBookLevelBadgeClass(level?: string, onDark = false): string {
  if (onDark) {
    switch (level) {
      case 'Débutant':
        return 'bg-[#22c55e]/20 text-[#bbf7d0] border border-[#22c55e]/40';
      case 'Intermédiaire':
        return 'bg-sky-400/20 text-sky-100 border border-sky-300/40';
      case 'Avancé':
        return 'bg-amber-400/20 text-amber-100 border border-amber-300/40';
      default:
        return 'bg-white/15 text-white border border-white/25';
    }
  }
  switch (level) {
    case 'Débutant':
      return 'bg-[#22c55e]/10 text-[#15803d] border border-[#22c55e]/25 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700/40';
    case 'Intermédiaire':
      return 'bg-sky-50 text-sky-800 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-700/40';
    case 'Avancé':
      return 'bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700/40';
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
}
