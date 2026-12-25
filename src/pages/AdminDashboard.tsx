import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  LogOut,
  FileText,
  ExternalLink,
  BookOpen,
} from 'lucide-react';
import PageLoader from '../components/PageLoader';
import { supabase, BlogPost } from '../lib/supabase';
import HeroManager from '../components/admin/HeroManager';
import PopupManager from '../components/admin/PopupManager';
import PromoCodeManager from '../components/admin/PromoCodeManager';
import HeroSlidesManager from '../components/admin/HeroSlidesManager';
import AdminClientManagement from './AdminClientManagement';
import AdminQuoteRequests from './AdminQuoteRequests';
import AtelierManager from '../components/admin/AtelierManager';
import ContentManager from '../components/admin/ContentManager';
import LearningManager from '../components/admin/LearningManager';
import AdminAccesDossiers from '../components/admin/AdminAccesDossiers';
import AdminAnalytics from '../components/admin/AdminAnalytics';
import AdminFacebookBot from '../components/admin/AdminFacebookBot';
import AdminDevisGenerator from '../components/admin/AdminDevisGenerator';

type TabType =
  | 'blog'
  | 'analytics'
  | 'acces'
  | 'devis-pdf'
  | 'facebook'
  | 'clients'
  | 'quotes'
  | 'learn'
  | 'ateliers'
  | 'content'
  | 'hero'
  | 'slides'
  | 'popups'
  | 'promo';

const NAV_TABS: Array<{ id: TabType; label: string }> = [
  { id: 'blog', label: 'Blog' },
  { id: 'analytics', label: 'Visiteurs' },
  { id: 'acces', label: 'ACCÈS' },
  { id: 'devis-pdf', label: 'Devis PDF' },
  { id: 'facebook', label: 'FB & IG IA' },
  { id: 'clients', label: 'Clients' },
  { id: 'quotes', label: 'Devis' },
  { id: 'learn', label: 'Apprendre' },
  { id: 'ateliers', label: 'Ateliers' },
  { id: 'content', label: 'Contenus' },
  { id: 'hero', label: 'Hero' },
  { id: 'slides', label: 'Slides' },
  { id: 'popups', label: 'Popups' },
  { id: 'promo', label: 'Promo' },
];

const VALID_TABS = new Set<TabType>(NAV_TABS.map((t) => t.id));

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') as TabType | null;
  const [activeTab, setActiveTab] = useState<TabType>(
    initialTab && VALID_TABS.has(initialTab) ? initialTab : 'blog',
  );
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0, views: 0 });
  const [page, setPage] = useState(0);
  const pageSize = 10;
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    checkAuth();
    fetchPosts(true);
  }, []);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'blog') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const checkAuth = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      navigate('/admin/login');
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, is_active, is_banned')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile || profile.role !== 'admin' || !profile.is_active || profile.is_banned) {
      await supabase.auth.signOut();
      navigate('/admin/login');
      return;
    }
    setAuthLoading(false);
  };

  const fetchPosts = async (reset = false) => {
    setPostsLoading(true);
    const currentPage = reset ? 0 : page;
    const start = currentPage * pageSize;
    const end = start + pageSize - 1;

    const { data, count, error } = await supabase
      .from('blog_posts')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(start, end);

    if (!error) {
      const fetched = (data ?? []) as BlogPost[];
      if (fetched.length > 0) {
        setPosts((prev) => (reset ? fetched : [...prev, ...fetched]));
        const totalCount =
          typeof count === 'number' ? count : reset ? fetched.length : posts.length + fetched.length;
        const combined: BlogPost[] = reset ? fetched : [...posts, ...fetched];
        setStats({
          total: totalCount,
          published: combined.filter((post: BlogPost) => post.is_published).length,
          draft: combined.filter((post: BlogPost) => !post.is_published).length,
          views: combined.reduce((sum: number, post: BlogPost) => sum + (post.views || 0), 0),
        });
        setHasMore(fetched.length === pageSize && (typeof count !== 'number' || start + fetched.length < count));
        if (reset) setPage(1);
        else setPage((p) => p + 1);
      } else {
        if (reset) {
          setPosts([]);
          setStats({ total: 0, published: 0, draft: 0, views: 0 });
        }
        setHasMore(false);
      }
    }
    setPostsLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer définitivement cet article ?')) return;
    const { error } = await supabase.from('blog_posts').delete().eq('id', id);
    if (!error) {
      fetchPosts(true);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin/login');
  };

  const togglePublish = async (post: BlogPost) => {
    const { error } = await supabase
      .from('blog_posts')
      .update({ is_published: !post.is_published })
      .eq('id', post.id);
    if (!error) {
      fetchPosts(true);
    }
  };

  if (authLoading || postsLoading) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111] pb-20">
      {/* Top Bar alignée sur la Navbar MIDEESSI */}
      <header className="sticky top-0 z-40 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <Link to="/" className="flex items-center shrink-0" aria-label="MIDEESSI — Accueil">
              <img
                src="/mideessi-light.webp"
                alt="MIDEESSI"
                className="h-7 sm:h-8 w-auto object-contain"
              />
            </Link>
            <span className="h-5 w-px bg-[#E5E7EB] shrink-0" aria-hidden="true" />
            <span className="text-sm font-medium text-[#4B5563] truncate">Administration</span>
          </div>

          <div className="flex flex-nowrap items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#4B5563] hover:text-[#191970] px-2.5 py-2 rounded-full transition-colors whitespace-nowrap"
            >
              <span className="hidden sm:inline">Voir le site</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#111111] px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 text-[#4B5563]" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* En-tête éditorial & navigation */}
      <div className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 pt-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between pb-7">
            <div className="space-y-1.5">
              <h1 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.12] text-[#111111]">
                Tableau de bord
              </h1>
              <p className="text-sm text-[#4B5563] max-w-xl leading-relaxed">
                Articles, dossiers MIDEESSI ACCÈS, réponses Facebook & Instagram IA, clients, devis et formations.
              </p>
            </div>

            <div className="flex flex-nowrap items-center gap-2.5 shrink-0">
              <Link
                to="/admin/pdfs"
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#191970] text-[#191970] bg-white hover:bg-[#F3F4F6] px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Livres PDF</span>
              </Link>
              <Link
                to="/admin/post/new"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#191970] hover:bg-[#141560] text-white px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Nouvel article</span>
              </Link>
            </div>
          </div>

          {/* Rail d'onglets éditorial MIDEESSI */}
          <nav
            aria-label="Sections d'administration"
            className="flex items-center gap-6 overflow-x-auto scrollbar-hide -mb-px"
          >
            {NAV_TABS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`pb-3.5 pt-1 text-sm whitespace-nowrap border-b-2 transition-colors ${
                    active
                      ? 'border-[#191970] text-[#191970] font-semibold'
                      : 'border-transparent text-[#6B7280] hover:text-[#111111] font-medium'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Espace de travail principal */}
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 pt-8">
        {activeTab === 'blog' && (
          <div className="space-y-8">
            {/* Bandeau chiffré unifié */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB]">
              {[
                { label: 'Articles au total', value: stats.total },
                { label: 'Publiés en ligne', value: stats.published },
                { label: 'Brouillons', value: stats.draft },
                { label: 'Lectures cumulées', value: stats.views },
              ].map((metric) => (
                <div key={metric.label} className="px-5 py-5 sm:px-6">
                  <p className="text-xs font-medium text-[#6B7280]">{metric.label}</p>
                  <p className="mt-1.5 text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#111111] tabular-nums">
                    {new Intl.NumberFormat('fr-FR').format(metric.value)}
                  </p>
                </div>
              ))}
            </div>

            {/* Liste des articles */}
            <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
              <div className="px-5 py-5 sm:px-6 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold tracking-[-0.015em] text-[#111111]">
                    Articles du blog
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
                    Publiez, modifiez ou retirez vos articles directement depuis cette liste.
                  </p>
                </div>
                <div className="flex flex-nowrap items-center gap-2">
                  <Link
                    to="/admin/solutions"
                    className="inline-flex items-center justify-center rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#111111] px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    Gérer les solutions
                  </Link>
                  <Link
                    to="/admin/post/new"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#191970] hover:bg-[#141560] text-white px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>Écrire</span>
                  </Link>
                </div>
              </div>

              {posts.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <FileText className="w-9 h-9 text-[#9CA3AF] mx-auto" />
                  <p className="text-sm font-medium text-[#111111]">Aucun article enregistré</p>
                  <p className="text-xs text-[#6B7280]">
                    Créez votre premier article pour alimenter la section Articles de MIDEESSI.
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#E5E7EB]">
                    {posts.map((post) => (
                      <article
                        key={post.id}
                        className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-[#FAFAFA] transition-colors"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap text-xs">
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                post.is_published ? 'text-[#15803D]' : 'text-[#B45309]'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  post.is_published ? 'bg-[#15803D]' : 'bg-[#D97706]'
                                }`}
                              />
                              {post.is_published ? 'Publié' : 'Brouillon'}
                            </span>
                            <span className="text-[#D1D5DB]">/</span>
                            <span className="text-[#4B5563] font-medium">
                              {post.category || 'Général'}
                            </span>
                            <span className="text-[#D1D5DB]">/</span>
                            <span className="text-[#6B7280]">
                              {new Date(post.created_at).toLocaleDateString('fr-FR')}
                            </span>
                          </div>
                          <h3 className="font-semibold text-sm sm:text-[15px] text-[#111111] line-clamp-1">
                            {post.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#6B7280] line-clamp-1">
                            {post.excerpt || 'Aucun résumé renseigné.'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => togglePublish(post)}
                            className="p-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111111] transition-colors"
                            title={post.is_published ? 'Passer en brouillon' : 'Publier'}
                          >
                            {post.is_published ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <Link
                            to={`/article/${post.slug}`}
                            target="_blank"
                            className="p-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#191970] transition-colors"
                            title="Ouvrir l'article"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`/admin/post/${post.id}`}
                            className="p-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#191970] transition-colors"
                            title="Modifier"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(post.id)}
                            className="p-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] text-[#6B7280] hover:text-[#B91C1C] transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>

                  {hasMore && (
                    <div className="px-6 py-4 border-t border-[#E5E7EB] bg-[#FAFAFA] text-center">
                      <button
                        type="button"
                        onClick={() => fetchPosts(false)}
                        className="rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] px-5 py-2 text-xs font-medium text-[#111111] transition-colors"
                      >
                        Charger plus d’articles
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {activeTab === 'analytics' && <AdminAnalytics />}
        {activeTab === 'acces' && <AdminAccesDossiers />}
        {activeTab === 'devis-pdf' && <AdminDevisGenerator />}
        {activeTab === 'facebook' && <AdminFacebookBot />}
        {activeTab === 'hero' && <HeroManager />}
        {activeTab === 'learn' && <LearningManager />}
        {activeTab === 'slides' && <HeroSlidesManager />}
        {activeTab === 'popups' && <PopupManager />}
        {activeTab === 'quotes' && <AdminQuoteRequests />}
        {activeTab === 'promo' && <PromoCodeManager />}
        {activeTab === 'ateliers' && <AtelierManager />}
        {activeTab === 'content' && <ContentManager />}
        {activeTab === 'clients' && <AdminClientManagement />}
      </div>
    </div>
  );
};

export default AdminDashboard;
