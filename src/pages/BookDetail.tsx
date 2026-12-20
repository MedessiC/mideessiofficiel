import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft, BookOpen, Award, ChevronRight, Zap,
} from 'lucide-react';
import PageLoader from '../components/PageLoader';
import SEO from '../components/SEO';
import BookLikesComments from '../components/BookLikesComments';
import BookDetailStickyStage from '../components/BookDetailStickyStage';
import { supabase } from '../lib/supabase';
import { Avatar } from '../components/ui/Avatar';
import {
  type BookRecord,
  getBookSlug,
  isBookUuid,
  parseBookChapters,
  slugifyBookTitle,
} from '../utils/bookMeta';
import { getRoute } from '../utils/routes';
import { trackMetaViewContent } from '../utils/metaPixel';

interface TopReader {
  username: string;
  avatar_url: string | null;
  score: number;
  total_questions: number;
}

type Book = BookRecord;

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const PURCHASE_ENDPOINT = SUPABASE_URL
  ? `${SUPABASE_URL}/functions/v1/book-purchase`
  : '/api/books/purchase';

export default function BookDetail() {
  const { slug: routeParam } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [book, setBook] = useState<Book | null>(null);
  const [relatedBooks, setRelatedBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [promoStatus, setPromoStatus] = useState<{
    code: string;
    remaining: number;
    maxUses: number;
    isFree: boolean;
    exhausted: boolean;
  } | null>(null);

  const promoCodeHint = (searchParams.get('promo') || searchParams.get('code') || '')
    .trim()
    .toUpperCase();

  const [topReaders, setTopReaders] = useState<TopReader[]>([]);
  const viewedBookIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!book || !promoCodeHint) {
      setPromoStatus(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (SUPABASE_ANON_KEY) {
          headers.apikey = SUPABASE_ANON_KEY;
          headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
        }
        const res = await fetch(PURCHASE_ENDPOINT, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            action: 'check_promo',
            bookSlug: getBookSlug(book),
            promoCode: promoCodeHint,
          }),
        });
        const data = await res.json().catch(() => ({} as Record<string, unknown>));
        if (cancelled) return;
        if (res.ok && data.ok) {
          setPromoStatus({
            code: String(data.code || promoCodeHint),
            remaining: Number(data.remaining ?? 0),
            maxUses: Number(data.maxUses ?? 3),
            isFree: Number(data.finalAmount ?? 2000) === 0,
            exhausted: false,
          });
        } else if (data.promoExhausted === true || data.reason === 'EXHAUSTED') {
          setPromoStatus({
            code: promoCodeHint,
            remaining: 0,
            maxUses: Number(data.maxUses ?? 3),
            isFree: false,
            exhausted: true,
          });
        } else {
          setPromoStatus(null);
        }
      } catch {
        // Fallback cue remains visible if network check fails
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [book, promoCodeHint]);

  useEffect(() => {
    if (book && routeParam && getBookSlug(book) === routeParam) {
      return;
    }
    setError('');
    fetchBook();
    window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeParam]);

  // Increment views via secure RPC once real book UUID is loaded
  useEffect(() => {
    if (!book?.id || viewedBookIdRef.current === book.id) return;
    viewedBookIdRef.current = book.id;

    const incrementViews = async () => {
      try {
        await supabase.rpc('increment_book_views', { p_book_id: book.id });
      } catch (err) {
        console.error('Failed to increment book views:', err);
      }
    };

    incrementViews();
    const numericPrice = Number(book.price);
    trackMetaViewContent({
      contentId: getBookSlug(book),
      contentName: book.title || 'Guide MIDEESSI',
      value: !Number.isNaN(numericPrice) && numericPrice >= 2000 ? numericPrice : 2000,
      currency: 'XOF',
    });
  }, [book?.id]);

  const fetchBook = async () => {
    const param = (routeParam || '').trim();
    if (!param) return;
    try {
      setLoading(true);
      let data: Book | null = null;

      if (isBookUuid(param)) {
        const res = await supabase
          .from('books')
          .select('*')
          .eq('id', param)
          .maybeSingle();
        if (res.error) throw res.error;
        data = res.data as Book | null;
      } else {
        const res = await supabase
          .from('books')
          .select('*')
          .eq('slug', param)
          .maybeSingle();
        if (res.error && res.error.code !== '42703') {
          throw res.error;
        }
        data = (res.data as Book | null) || null;

        if (!data) {
          const normalizedTarget = slugifyBookTitle(param);
          const { data: candidates } = await supabase
            .from('books')
            .select('id, slug, title');
          const matched = (candidates || []).find(
            (row: any) =>
              row.slug === param ||
              row.slug === normalizedTarget ||
              slugifyBookTitle(row.title) === normalizedTarget
          );
          if (matched?.id) {
            const fullRes = await supabase
              .from('books')
              .select('*')
              .eq('id', matched.id)
              .maybeSingle();
            if (fullRes.error) throw fullRes.error;
            data = fullRes.data as Book | null;
          }
        }
      }

      if (!data) {
        throw new Error('Livre non trouvé');
      }

      setBook(data);

      const canonicalSlug = getBookSlug(data);
      if (canonicalSlug && param !== canonicalSlug) {
        navigate(getRoute.libraryDetail(canonicalSlug), { replace: true });
      }

      // Fetch related books
      if (data.category) {
        const { data: related } = await supabase
          .from('books')
          .select('id, slug, title, cover_image, cover_color, level, category, rating')
          .eq('category', data.category)
          .neq('id', data.id)
          .limit(3);
        setRelatedBooks((related || []) as Book[]);
      } else {
        setRelatedBooks([]);
      }

      // Try to fetch leaderboard from the public view `book_leaderboard`
      try {
        const { data: board } = await supabase
          .from('book_leaderboard')
          .select('user_id, username, avatar_url, total_score, total_questions')
          .eq('book_id', data.id)
          .order('total_score', { ascending: false })
          .limit(3);

        if (board && board.length > 0) {
          const mapped = board.map((b: any) => ({ username: b.username, avatar_url: b.avatar_url, score: Number(b.total_score || 0), total_questions: Number(b.total_questions || 0) }));
          setTopReaders(mapped);
        } else {
          setTopReaders([]);
        }
      } catch (err) {
        console.error('Error fetching public leaderboard view:', err);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const handleBuyOrDownload = () => {
    if (!book) return;
    const baseAchat = getRoute.libraryAchat(getBookSlug(book));
    navigate(promoCodeHint ? `${baseAchat}?promo=${encodeURIComponent(promoCodeHint)}` : baseAchat);
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return <PageLoader />;
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error || !book) {
    return (
      <div className="min-h-screen bg-[var(--bg-page)] pt-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 text-center">
          <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2 font-poppins">Livre non trouvé</h1>
          <p className="text-slate-500 mb-6">Ce livre n'existe pas ou a été supprimé.</p>
          <button
            onClick={() => navigate('/librairies')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--brand-midnight)] text-[var(--brand-gold)] rounded-xl font-bold"
          >
            <ArrowLeft size={18} /> Retour à la bibliothèque
          </button>
        </div>
      </div>
    );
  }

  const chapters = parseBookChapters(book.chapters);
  const hasSidebar = topReaders.length > 0 || relatedBooks.length > 0;
  const resolvedBookSlug = getBookSlug(book).toLowerCase();
  const bookOgImage =
    resolvedBookSlug === 'cybersecurite-les-bases-pour-comprendre'
      ? '/og/ebook-comprendre.jpg'
      : resolvedBookSlug === 'cybersecurite-les-bases-pour-pratiquer'
        ? '/og/ebook-pratiquer.jpg'
        : book.cover_image;

  return (
    <>
      <SEO
        title={`${book.title} | MIDEESSI Learn`}
        description={book.description}
        image={bookOgImage}
        type="article"
        keywords={['ebook', 'PDF', book.category || '', book.level || '', 'MIDEESSI']}
      />

      <div className="min-h-screen bg-white dark:bg-slate-950 pb-16">
        {/* ── Scène sticky Verre glacé -> Crème dorée avec ouverture du Sommaire ── */}
        <BookDetailStickyStage
          book={book}
          chapters={chapters}
          isDownloading={false}
          downloadProgress={0}
          downloadSuccess={false}
          promoCodeHint={promoCodeHint || undefined}
          promoStatus={promoStatus}
          onBuyOrDownload={handleBuyOrDownload}
        />

        {/* ── Section 3 : Commentaires & Avis notés ── */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className={`grid grid-cols-1 gap-8 ${hasSidebar ? 'lg:grid-cols-3' : ''}`}>

            {/* ── Colonne principale : Avis notés & Commentaires ── */}
            <div className={hasSidebar ? 'lg:col-span-2 space-y-8' : 'max-w-4xl mx-auto w-full space-y-8'}>
              <div className="bg-white dark:bg-slate-800/70 rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100 dark:border-slate-700/50">
                <BookLikesComments bookId={book.id} bookTitle={book.title} />
              </div>
            </div>

            {/* ── Sidebar conditionnelle (Top Lecteurs & Livres similaires uniquement) ── */}
            {hasSidebar && (
              <div className="space-y-6">
                {/* Leaderboard Top 3 Readers */}
                {topReaders.length > 0 && (
                  <div className="bg-gradient-to-br from-[var(--brand-midnight)] to-blue-950 rounded-2xl p-5 border border-gold/20 shadow-xl text-white">
                    <h3 className="font-bold text-sm mb-4 flex items-center gap-2 text-white">
                      <Award className="w-5 h-5 text-gold" /> Top Lecteurs
                    </h3>
                    <div className="space-y-3">
                      {topReaders.map((reader, index) => {
                        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉';
                        return (
                          <Link
                            key={reader.username}
                            to={`/profile/${reader.username}`}
                            className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/5 hover:border-gold/30 hover:bg-white/10 transition-all group"
                          >
                            <span className="text-base font-bold">{medal}</span>
                            <Avatar
                              src={reader.avatar_url || undefined}
                              name={reader.username}
                              className="w-8 h-8 rounded-full border border-white/10"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-white truncate group-hover:text-gold transition-colors">
                                @{reader.username}
                              </p>
                              <p className="text-[10px] text-gray-400 mt-0.5">
                                {reader.score} / {reader.total_questions} réponses
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Related books */}
                {relatedBooks.length > 0 && (
                  <div className="bg-white dark:bg-slate-800/70 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-700/50">
                    <h3 className="font-bold text-gray-900 dark:text-white mb-4 text-base flex items-center gap-2">
                      <Zap className="w-4 h-4 text-[var(--brand-gold)]" /> Livres similaires
                    </h3>
                    <div className="space-y-3">
                      {relatedBooks.map((rb) => (
                        <Link
                          key={rb.id}
                          to={getRoute.libraryDetail(getBookSlug(rb))}
                          className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors group"
                        >
                          <div className={`w-12 h-16 rounded-lg flex-shrink-0 overflow-hidden bg-gradient-to-br ${rb.cover_color || 'from-[var(--brand-midnight)] to-[#2d2daa]'}`}>
                            {rb.cover_image && (
                              <img src={rb.cover_image} alt={rb.title} loading="lazy" className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-gray-900 dark:text-white line-clamp-2 group-hover:text-[var(--brand-midnight)] dark:group-hover:text-[var(--brand-gold)] transition-colors">
                              {rb.title}
                            </p>
                            {rb.level && (
                              <p className="text-xs text-gray-400 mt-0.5">{rb.level}</p>
                            )}
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[var(--brand-gold)] flex-shrink-0 transition-colors" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Browse more CTA */}
          <div className="mt-12 text-center">
            <Link
              to="/librairies"
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-[var(--brand-midnight)] to-[#2d2daa] text-[var(--brand-gold)] rounded-2xl font-bold hover:shadow-xl transition-all text-sm sm:text-base"
            >
              <BookOpen className="w-5 h-5" /> Explorer la bibliothèque
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
