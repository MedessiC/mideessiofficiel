import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, '../public');
const outPath = path.join(publicDir, 'og-manifest.json');

const disableSupabase = ['DISABLE_SUPABASE', 'SUPABASE_DISABLED', 'VITE_DISABLE_SUPABASE'].some(
  (key) => String(process.env[key] || '').toLowerCase() === 'true',
);

const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const supabaseAnonKey = (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim();

const slugify = (val = '') =>
  String(val)
    .replace(/[œŒ]/g, 'oe')
    .replace(/[æÆ]/g, 'ae')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'livre';

async function fetchJson(endpoint) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${endpoint}`, {
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`Supabase HTTP ${res.status} on ${endpoint}`);
  }
  return res.json();
}

const SITE_URL = 'https://mideessi.com';

const LOCAL_SEO_PAGES = [
  {
    path: '/creation-site-web-cotonou',
    title: 'Création site web Cotonou dès 125 000 FCFA | MIDEESSI',
    description:
      'Création de site web professionnel à Cotonou & au Bénin dès 125 000 FCFA. Livraison 3 à 5 jours ouvrés, paiement comptant ou fractionné en 3 tranches MIDEESSI ACCÈS.',
    image: `${SITE_URL}/og/solutions.jpg`,
    type: 'website',
  },
  {
    path: '/site-ecommerce-mobile-money-benin',
    title: 'Site E-Commerce Mobile Money Bénin (MoMo, Wave) | MIDEESSI',
    description:
      'Création de site E-Commerce au Bénin avec MTN MoMo, Moov Money & Wave (FedaPay/Kkiapay), livraison par quartier et commande WhatsApp 1 clic. Dès 150 000 FCFA.',
    image: `${SITE_URL}/og/solutions.jpg`,
    type: 'website',
  },
  {
    path: '/application-web-benin',
    title: 'Application web & plateforme métier Bénin | MIDEESSI',
    description:
      'Développement d’application web et plateforme métier sur mesure au Bénin dès 250 000 FCFA : multi-utilisateurs, FedaPay, exports Excel et automatisations IA.',
    image: `${SITE_URL}/og/solutions.jpg`,
    type: 'website',
  },
];

async function generateOgManifest() {
  let existing = { books: [], posts: [], localSeoPages: LOCAL_SEO_PAGES };
  if (fs.existsSync(outPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(outPath, 'utf-8'));
    } catch {
      existing = { books: [], posts: [], localSeoPages: LOCAL_SEO_PAGES };
    }
  }

  if (disableSupabase || !supabaseUrl || !supabaseAnonKey) {
    fs.mkdirSync(publicDir, { recursive: true });
    fs.writeFileSync(
      outPath,
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          books: existing.books || [],
          posts: existing.posts || [],
          localSeoPages: LOCAL_SEO_PAGES,
        },
        null,
        2,
      ),
      'utf-8',
    );
    console.warn('⚠️ Supabase non configuré : manifeste OG mis à jour avec les pages locales SEO.');
    return;
  }

  let books = existing.books || [];
  let posts = existing.posts || [];

  try {
    const rawBooks = await fetchJson(
      'books?select=id,slug,title,description,cover_image,price,pages,category,level&order=created_at.desc',
    );
    if (Array.isArray(rawBooks)) {
      books = rawBooks.map((b) => ({
        id: b.id,
        slug: (b.slug || '').trim() || slugify(b.title),
        title: b.title || '',
        description: b.description || '',
        cover_image: b.cover_image || '',
        price: Number(b.price) || 2000,
        pages: b.pages || null,
        category: b.category || '',
        level: b.level || '',
      }));
    }
  } catch (err) {
    console.warn('⚠️ OG manifest books fetch fallback:', err.message || err);
  }

  try {
    const rawPosts = await fetchJson(
      'blog_posts?select=slug,title,excerpt,image_url,category,author,published_at,updated_at&is_published=eq.true&order=published_at.desc',
    );
    if (Array.isArray(rawPosts)) {
      posts = rawPosts.map((p) => ({
        slug: p.slug || '',
        title: p.title || '',
        excerpt: p.excerpt || '',
        image_url: p.image_url || '',
        category: p.category || '',
        author: p.author || 'Équipe MIDEESSI',
        published_at: p.published_at || '',
        updated_at: p.updated_at || '',
      }));
    }
  } catch (err) {
    console.warn('⚠️ OG manifest posts fetch fallback:', err.message || err);
  }

  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        books,
        posts,
        localSeoPages: LOCAL_SEO_PAGES,
      },
      null,
      2,
    ),
    'utf-8',
  );
  console.log(
    `✅ og-manifest.json généré : ${books.length} livre(s), ${posts.length} article(s), ${LOCAL_SEO_PAGES.length} page(s) SEO locales`,
  );
}

generateOgManifest();
