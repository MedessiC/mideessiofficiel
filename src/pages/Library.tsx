import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { supabase } from '../lib/supabase';
import PopupDisplay from '../components/PopupDisplay';
import SEO from '../components/SEO';
import Bookcase3DShelves from '../components/Bookcase3DShelves';
import { useAuth } from '../contexts/AuthContext';
import { type BookRecord } from '../utils/bookMeta';

let booksCache: BookRecord[] | null = null;

const Library = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';

  const [books, setBooks] = useState<BookRecord[]>(booksCache || []);
  const [loading, setLoading] = useState(booksCache === null);

  useEffect(() => {
    fetchBooks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchBooks = async () => {
    if (booksCache === null) {
      setLoading(true);
    }
    try {
      const { data, error } = await supabase
        .from('books')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erreur chargement livres:', error);
      } else {
        const nextBooks = (data || []) as BookRecord[];
        booksCache = nextBooks;
        setBooks(nextBooks);
      }
    } catch (err) {
      console.error('Erreur lors du chargement:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO
        title="Bibliothèque MIDEESSI Learn : Guides et livres numériques"
        description="Parcourez nos guides pratiques et livres PDF conçus depuis Cotonou pour maîtriser la cybersécurité, le développement et l'entrepreneuriat numérique."
      />

      <div className="min-h-screen bg-white pb-24 sm:pb-16 font-poppins">
        <h1 className="sr-only">Bibliothèque MIDEESSI Learn</h1>

        {/* Armoire bibliothèque blanche 3D directement en haut sans titre parasite */}
        <section className="pt-24 sm:pt-28 pb-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          {user && (
            <div className="flex justify-end">
              <Link
                to="/my-library"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] text-xs font-semibold text-[#191970] hover:border-[#191970] transition-colors"
              >
                <Bookmark className="w-3.5 h-3.5" />
                Mes livres
              </Link>
            </div>
          )}

          <Bookcase3DShelves
            books={books}
            loading={loading}
            initialCategory={initialCategory}
          />
        </section>

        <PopupDisplay currentPage="library" />
      </div>
    </>
  );
};

export default Library;
