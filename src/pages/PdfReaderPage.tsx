import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import PdfReader from '../components/PdfReader';
import { supabase } from '../lib/supabase';

export default function PdfReaderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();

  const state = location.state as { pdfUrl?: string; bookTitle?: string } | undefined;
  const [pdfUrl, setPdfUrl] = useState<string | undefined>(state?.pdfUrl);
  const [title, setTitle] = useState<string>(state?.bookTitle || 'Lecture du PDF');
  const [resolving, setResolving] = useState<boolean>(!state?.pdfUrl);

  useEffect(() => {
    if (pdfUrl || !id) {
      setResolving(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('books')
          .select('title, pdf_url')
          .eq('id', id)
          .maybeSingle();

        if (cancelled) return;
        if (error || !data?.pdf_url) {
          navigate(`/library/${id}`, { replace: true });
          return;
        }
        setTitle(data.title || 'Lecture du PDF');
        setPdfUrl(data.pdf_url);
      } catch {
        if (!cancelled) navigate(`/library/${id}`, { replace: true });
      } finally {
        if (!cancelled) setResolving(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, navigate, pdfUrl]);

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
      <PdfReader pdfUrl={pdfUrl} title={title} modal={false} onClose={() => navigate(`/library/${id || ''}`)} />
    </div>
  );
}
