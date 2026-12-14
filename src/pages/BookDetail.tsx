import { useParams, useNavigate, Link } from 'react-router-dom';
import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import {
  ArrowLeft, BookOpen, Award, Eye, ChevronRight,
  Zap, Loader2, X
} from 'lucide-react';
import SEO from '../components/SEO';
import BookLikesComments from '../components/BookLikesComments';
import BookDetailStickyStage from '../components/BookDetailStickyStage';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Avatar } from '../components/ui/Avatar';
import {
  type BookRecord,
  getBookSlug,
  isBookUuid,
  parseBookChapters,
  slugifyBookTitle,
} from '../utils/bookMeta';
import { getRoute } from '../utils/routes';

const LazyPdfReader = lazy(() => import('../components/PdfReader'));

const PdfReaderFallback = () => (
  <div className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center">
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/90 px-6 py-5 text-white shadow-2xl">
      <Loader2 className="w-7 h-7 animate-spin text-[var(--brand-gold)]" />
      <p className="text-sm font-semibold">Préparation du lecteur PDF…</p>
    </div>
  </div>
);

interface TopReader {
  username: string;
  avatar_url: string | null;
  score: number;
  total_questions: number;
}

type Book = BookRecord;

export default function BookDetail() {
  const { slug: routeParam } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, session } = useAuth();

  const [book, setBook] = useState<Book | null>(null);
  const [relatedBooks, setRelatedBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [topReaders, setTopReaders] = useState<TopReader[]>([]);
  const [showInlineReader, setShowInlineReader] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const readerRef = useRef<HTMLDivElement | null>(null);
  const downloadTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const viewedBookIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (book && routeParam && getBookSlug(book) === routeParam) {
      return;
    }
    setShowInlineReader(false);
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

  const handleReadClick = (_startPage?: number) => {
    if (!book?.pdf_url) return;
    setShowInlineReader(true);
    setTimeout(() => {
      readerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleFullscreenRead = () => {
    if (!book?.pdf_url) return;
    navigate(getRoute.libraryRead(getBookSlug(book)), {
      state: { bookTitle: book.title, pdfUrl: book.pdf_url },
    });
  };

  const handleBuyOrDownload = () => {
    if (!book) return;
    if (book.buy_url) {
      window.open(book.buy_url, '_blank', 'noopener,noreferrer');
      return;
    }
    if (book.pdf_url) {
      handleDownload();
      return;
    }
    navigate('/commander');
  };

  const handleDownload = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!book?.pdf_url) return;
    
    setIsDownloading(true);
    setDownloadProgress(0);
    setDownloadSuccess(false);
    
    try {
      // notify server to start background download and save to user's library
      if (user && session?.access_token) {
        fetch('/api/download', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ book_id: book.id }),
        }).catch(() => {});
      }
      // Pour Cloudinary, ajouter le paramètre fl_attachment pour forcer le téléchargement
      const isCloudinary = book.pdf_url.includes('cloudinary.com');
      const downloadUrl = isCloudinary ? `${book.pdf_url}?fl_attachment` : book.pdf_url;
      
      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/pdf',
        }
      });
      
      if (!response.ok) throw new Error('Erreur HTTP');
      
      // Récupérer la taille totale
      const contentLength = response.headers.get('content-length');
      const total = parseInt(contentLength || '0', 10);
      
      // Lire le contenu avec progression
      const reader = response.body?.getReader();
      if (!reader) throw new Error('Impossible de lire le fichier');
      
      const chunks: Uint8Array[] = [];
      let received = 0;
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        chunks.push(value);
        received += value.length;
        
        if (total > 0) {
          const progress = Math.round((received / total) * 100);
          setDownloadProgress(progress);
        }
      }
      
      // Créer le blob avec le type MIME explicite
      const arrayBuffer = new Uint8Array(received);
      let position = 0;
      for (const chunk of chunks) {
        arrayBuffer.set(chunk, position);
        position += chunk.length;
      }
      
      const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${book.title || 'book'}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setDownloadProgress(100);
      setDownloadSuccess(true);
      
      // Réinitialiser après 2 secondes
      if (downloadTimeoutRef.current) clearTimeout(downloadTimeoutRef.current);
      downloadTimeoutRef.current = setTimeout(() => {
        setDownloadSuccess(false);
        setDownloadProgress(0);
      }, 2000);
      // Incrémenter le compteur de téléchargements via RPC (fire-and-forget)
      try {
        await supabase.rpc('increment_book_download', {
          p_book_id: book.id,
          p_user_id: user?.id ?? null,
          p_ip: null,
        });
      } catch {
        // Ignore stat error
      }
    } catch (err) {
      console.error('Download error:', err);
      if (downloadTimeoutRef.current) clearTimeout(downloadTimeoutRef.current);
      downloadTimeoutRef.current = setTimeout(() => {
        setDownloadProgress(0);
      }, 3000);
    } finally {
      setIsDownloading(false);
    }
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center pt-20">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 border-4 border-[var(--brand-gold)] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-500 font-poppins">Chargement du livre…</p>
        </div>
      </div>
    );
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

  return (
    <>
      <SEO
        title={`${book.title} | MIDEESSI Learn`}
        description={book.description}
        image={book.cover_image}
        type="article"
        keywords={['ebook', 'PDF', book.category || '', book.level || '', 'MIDEESSI']}
      />

      <div className="min-h-screen bg-white dark:bg-slate-950 pb-16">
        {/* ── Scène sticky Verre glacé -> Crème dorée avec ouverture du Sommaire ── */}
        <BookDetailStickyStage
          book={book}
          chapters={chapters}
          isDownloading={isDownloading}
          downloadProgress={downloadProgress}
          downloadSuccess={downloadSuccess}
          onRead={handleReadClick}
          onBuyOrDownload={handleBuyOrDownload}
        />

        {/* ── Section 3 : Commentaires & Avis notés + Lecteur intégré au clic sur Lire ── */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className={`grid grid-cols-1 gap-8 ${hasSidebar ? 'lg:grid-cols-3' : ''}`}>

            {/* ── Colonne principale : Avis notés & Commentaires, puis Lecteur intégré uniquement après clic sur Lire ── */}
            <div className={hasSidebar ? 'lg:col-span-2 space-y-8' : 'max-w-4xl mx-auto w-full space-y-8'}>
              <div className="bg-white dark:bg-slate-800/70 rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100 dark:border-slate-700/50">
                <BookLikesComments bookId={book.id} bookTitle={book.title} />
              </div>

              {book.pdf_url && showInlineReader && (
                <div ref={readerRef} id="lecteur-integre" style={{ scrollMarginTop: 84 }}>
                  <div className="flex items-center justify-between mb-3">
                    <h2
                      className="font-bold text-gray-900 dark:text-white font-poppins flex items-center gap-2"
                      style={{ fontSize: 'clamp(20px, 2.5vw, 26px)', lineHeight: 1.2, letterSpacing: '-0.015em' }}
                    >
                      <Eye className="w-5 h-5 text-[var(--brand-gold)]" /> Lecteur intégré
                    </h2>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={handleFullscreenRead}
                        className="text-xs font-semibold text-[var(--brand-midnight)] dark:text-[var(--brand-gold)] hover:underline flex items-center gap-1"
                      >
                        Plein écran <Zap className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowInlineReader(false)}
                        className="text-xs font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white flex items-center gap-1"
                      >
                        Fermer <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <Suspense fallback={<PdfReaderFallback />}>
                    <LazyPdfReader pdfUrl={book.pdf_url} title={book.title} />
                  </Suspense>
                </div>
              )}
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
