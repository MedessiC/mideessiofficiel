import { useState, useEffect } from 'react';
import { fetchBooksWithFallback } from '../lib/supabase';
import SEO from '../components/SEO';
import MicodeHeroSection from '../components/MicodeHeroSection';
import LibraryBannerSection from '../components/LibraryBannerSection';
import { type BookRecord } from '../utils/bookMeta';

/* ============================================================
   LEARN PAGE — MICODE + Bibliothèque
   ============================================================ */
const Learn = () => {
  const [featuredBook, setFeaturedBook] = useState<BookRecord | null>(null);

  useEffect(() => {
    document.title = 'MICODE — MIDEESSI Learn';

    const loadFeaturedBook = async () => {
      try {
        const { data, error } = await fetchBooksWithFallback<BookRecord>();
        if (error) {
          console.error('Erreur Supabase books:', error);
          return;
        }
        setFeaturedBook(data && data.length > 0 ? data[0] : null);
      } catch (err) {
        console.error('Erreur chargement books:', err);
      }
    };

    void loadFeaturedBook();
  }, []);

  /* Scroll-reveal (same as NewHome) */
  useEffect(() => {
    const revealItems = document.querySelectorAll('[data-scroll-reveal]');
    if (!revealItems.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('is-visible');
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -10px 0px' },
    );
    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <style>{`
        [data-scroll-reveal] {
          opacity: 0;
          transform: translate3d(0, 22px, 0);
          transition: opacity 700ms cubic-bezier(0.2,0,0.2,1),
                      transform 700ms cubic-bezier(0.2,0,0.2,1);
          will-change: opacity, transform;
        }
        [data-scroll-reveal].is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
        }
        @media (prefers-reduced-motion: reduce) {
          [data-scroll-reveal] { opacity: 1; transform: none; transition: none; }
        }
      `}</style>

      <SEO
        title="MICODE — MIDEESSI Learn | Coder avec l'IA"
        description="Apprends à coder avec l'IA, même avec juste un smartphone. 3 mois de formation pratique en télétravail suivis de 3 mois de stage chez MIDEESSI. 45 000 FCFA (15 000 FCFA / mois). Inscription : 5 000 FCFA."
      />

      <div style={{ backgroundColor: '#FFFFFF' }}>
        <MicodeHeroSection programHref="/apprendre/formations/developpement-web" />
        <LibraryBannerSection featuredBook={featuredBook} />
      </div>
    </>
  );
};

export default Learn;
