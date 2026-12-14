import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import PdfReader from '../components/PdfReader';
import { supabase } from '../lib/supabase';
import { getBookSlug, isBookUuid, slugifyBookTitle } from '../utils/bookMeta';
import { getRoute } from '../utils/routes';

export default function PdfReaderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { slug: routeParam } = useParams<{ slug: string }>();

  const state = location.state as { pdfUrl?: string; bookTitle?: string } | undefined;
  const [pdfUrl, setPdfUrl] = useState<string | undefined>(state?.pdfUrl);
  const [title, setTitle] = useState<string>(state?.bookTitle || 'Lecture du PDF');
  const [canonicalSlug, setCanonicalSlug] = useState<string>(routeParam || '');
  const [resolving, setResolving] = useState<boolean>(!state?.pdfUrl);

  useEffect(() => {
    if (pdfUrl || !routeParam) {
      setResolving(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        let data: { id: string; slug?: string | null; title: string; pdf_url?: string | null } | null = null;

        if (isBookUuid(routeParam)) {
          const res = await supabase
            .from('books')
            .select('id, slug, title, pdf_url')
            .eq('id', routeParam)
            .maybeSingle();
          data = res.data;
        } else {
          const res = await supabase
            .from('books')
            .select('id, slug, title, pdf_url')
            .eq('slug', routeParam)
            .maybeSingle();
          data = res.data;

          if (!data) {
            const target = slugifyBookTitle(routeParam);
            const { data: candidates } = await supabase
              .from('books')
              .select('id, slug, title, pdf_url');
            data =
              (candidates || []).find(
                (row) =>
                  row.slug === routeParam ||
                  row.slug === target ||
                  slugifyBookTitle(row.title) === target
              ) || null;
          }
        }

        if (cancelled) return;
        if (!data?.pdf_url) {
          navigate(getRoute.libraryDetail(data ? getBookSlug(data) : routeParam), { replace: true });
          return;
        }

        const resolvedSlug = getBookSlug(data);
        setCanonicalSlug(resolvedSlug);
        setTitle(data.title || 'Lecture du PDF');
        setPdfUrl(data.pdf_url);

        if (resolvedSlug && routeParam !== resolvedSlug) {
          navigate(getRoute.libraryRead(resolvedSlug), {
            replace: true,
            state: { pdfUrl: data.pdf_url, bookTitle: data.title },
          });
        }
      } catch {
        if (!cancelled) navigate(getRoute.libraryDetail(routeParam), { replace: true });
      } finally {
        if (!cancelled) setResolving(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [routeParam, navigate, pdfUrl]);

  if (resolving) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#FFD700]" />
        <p className="text-sm font-medium text-slate-300">Chargement du livre...</p>
      </div>
    );
  }

  if (!pdfUrl) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <PdfReader
        pdfUrl={pdfUrl}
        title={title}
        modal={false}
        onClose={() => navigate(getRoute.libraryDetail(canonicalSlug || routeParam || ''))}
      />
    </div>
  );
}
