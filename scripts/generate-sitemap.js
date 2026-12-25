// ============================================================
// SITEMAP MIDEESSI.COM - Version Corrigée Google Compliant
// ============================================================

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const disableSupabase = ['DISABLE_SUPABASE', 'SUPABASE_DISABLED', 'VITE_DISABLE_SUPABASE'].some((key) => String(process.env[key] || '').toLowerCase() === 'true');
const hasSupabaseConfig = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY);

const BASE_URL = 'https://mideessi.com';

// Pages principales & pages SEO locales Bénin
const SITE_PAGES = [
  {
    url: '/',
    priority: 1.0,
    changefreq: 'weekly',
    name: 'Page d\'accueil',
  },
  {
    url: '/acces',
    priority: 0.95,
    changefreq: 'weekly',
    name: 'Offre MIDEESSI ACCÈS',
  },
  {
    url: '/creation-site-web-cotonou',
    priority: 0.92,
    changefreq: 'weekly',
    name: 'Création de site web à Cotonou & au Bénin',
  },
  {
    url: '/site-ecommerce-mobile-money-benin',
    priority: 0.92,
    changefreq: 'weekly',
    name: 'Création de site E-Commerce Mobile Money au Bénin',
  },
  {
    url: '/application-web-benin',
    priority: 0.92,
    changefreq: 'weekly',
    name: 'Développement d\'application web au Bénin',
  },
  {
    url: '/prix-site-web-benin',
    priority: 0.94,
    changefreq: 'weekly',
    name: 'Prix d\'un site web au Bénin (Tarifs FCFA 2026)',
  },
  {
    url: '/formation-developpement-web-cotonou-benin',
    priority: 0.92,
    changefreq: 'weekly',
    name: 'Formation développement web & IA à Cotonou (MICODÉ)',
  },
  {
    url: '/agence-web-cotonou-benin',
    priority: 0.92,
    changefreq: 'weekly',
    name: 'Agence web Cotonou, Calavi, Porto-Novo & Parakou',
  },
  {
    url: '/acces/contrat',
    priority: 0.85,
    changefreq: 'monthly',
    name: 'Commander votre site web (Comptant ou MIDEESSI ACCÈS)',
  },
  {
    url: '/solutions',
    priority: 0.85,
    changefreq: 'weekly',
    name: 'Nos solutions digitales',
  },
  {
    url: '/micode/programme',
    priority: 0.85,
    changefreq: 'weekly',
    name: 'Programme MICODÉ',
  },
  {
    url: '/laboratoire/essor',
    priority: 0.85,
    changefreq: 'weekly',
    name: 'ESSOR — Billetterie Mobile Money Bénin',
  },
  {
    url: '/about',
    priority: 0.75,
    changefreq: 'monthly',
    name: 'À propos de MIDEESSI',
  },
  {
    url: '/article',
    priority: 0.7,
    changefreq: 'weekly',
    name: 'Articles',
  },
  {
    url: '/apprendre',
    priority: 0.7,
    changefreq: 'weekly',
    name: 'Apprendre',
  },
  {
    url: '/librairies',
    priority: 0.85,
    changefreq: 'weekly',
    name: 'Bibliothèque MIDEESSI Learn',
  },
  {
    url: '/projects',
    priority: 0.9,
    changefreq: 'weekly',
    name: 'Projets',
  },
  {
    url: '/contact',
    priority: 0.75,
    changefreq: 'monthly',
    name: 'Contact',
  },
];

function getArticlePriority(publishedAt, isFeatured = false, views = 0) {
  const daysOld = Math.floor((Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24));
  
  let priority = 0.8;
  
  if (daysOld < 7) priority = 0.9;
  else if (daysOld < 30) priority = 0.85;
  else if (daysOld < 90) priority = 0.8;
  else if (daysOld < 180) priority = 0.75;
  else priority = 0.7;
  
  if (isFeatured) priority = Math.min(priority + 0.05, 0.95);
  if (views > 1000) priority = Math.min(priority + 0.05, 0.95);
  else if (views > 500) priority = Math.min(priority + 0.03, 0.95);
  
  return priority;
}

function getChangeFreq(publishedAt) {
  const daysOld = Math.floor((Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysOld < 7) return 'daily';
  if (daysOld < 30) return 'weekly';
  if (daysOld < 180) return 'monthly';
  return 'yearly';
}

async function generateSitemap() {
  console.log('🗺️  Génération du sitemap MIDEESSI.com\n');

  let books = [];
  const slugifyBook = (val = '') =>
    String(val)
      .replace(/[œŒ]/g, 'oe')
      .replace(/[æÆ]/g, 'ae')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'livre';

  try {
    if (disableSupabase || !hasSupabaseConfig) {
      console.warn('⚠️ Supabase non configuré: génération du sitemap ignorée.');
      return;
    }

    const supabaseUrl = new URL('/rest/v1/blog_posts', process.env.VITE_SUPABASE_URL);
    supabaseUrl.search = new URLSearchParams({
      select: 'slug,updated_at,published_at,is_featured,views,title',
      is_published: 'eq.true',
      order: 'published_at.desc',
    }).toString();
    const response = await fetch(supabaseUrl, {
      headers: {
        apikey: process.env.VITE_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${process.env.VITE_SUPABASE_ANON_KEY}`,
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Supabase request failed with status ${response.status}`);
    }

    const posts = await response.json();
    if (!Array.isArray(posts)) {
      throw new Error('Supabase returned an invalid posts response');
    }

    try {
      const booksUrl = new URL('/rest/v1/books', process.env.VITE_SUPABASE_URL);
      booksUrl.search = new URLSearchParams({
        select: 'id,slug,title,updated_at,created_at',
        order: 'created_at.desc',
      }).toString();
      const booksRes = await fetch(booksUrl, {
        headers: {
          apikey: process.env.VITE_SUPABASE_ANON_KEY,
          Authorization: `Bearer ${process.env.VITE_SUPABASE_ANON_KEY}`,
        },
        signal: AbortSignal.timeout(10000),
      });
      if (booksRes.ok) {
        const parsedBooks = await booksRes.json();
        if (Array.isArray(parsedBooks)) books = parsedBooks;
      }
    } catch {
      // Fallback safely if books query fails
    }

    console.log(`✅ ${posts?.length || 0} articles et ${books.length} livre(s) récupérés\n`);

    const now = new Date().toISOString();
    
    // XML simplifié (sans namespaces inutiles)
    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

    // Pages principales
    SITE_PAGES.forEach(page => {
      sitemap += `  <url>
    <loc>${BASE_URL}${page.url}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority.toFixed(2)}</priority>
  </url>
`;
    });

    // Articles de blog
    if (posts && posts.length > 0) {
      posts.forEach((post) => {
        const lastMod = new Date(post.updated_at || post.published_at).toISOString();
        const priority = getArticlePriority(post.published_at, post.is_featured, post.views || 0);
        const changefreq = getChangeFreq(post.published_at);
        
        sitemap += `  <url>
    <loc>${BASE_URL}/article/${post.slug}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority.toFixed(2)}</priority>
  </url>
`;
      });
    }

    // Livres MIDEESSI Learn
    if (books.length > 0) {
      books.forEach((book) => {
        const bookSlug = (book.slug || '').trim() || slugifyBook(book.title) || book.id;
        const lastMod = new Date(book.updated_at || book.created_at || now).toISOString();
        sitemap += `  <url>
    <loc>${BASE_URL}/librairies/${bookSlug}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.80</priority>
  </url>
`;
      });
    }

    sitemap += `</urlset>`;

    // Sauvegarder sitemap.xml
    const publicDir = path.join(__dirname, '../public');
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }
    
    const xmlPath = path.join(publicDir, 'sitemap.xml');
    fs.writeFileSync(xmlPath, sitemap, 'utf-8');
    console.log('✅ sitemap.xml créé !\n');
    
    // Vérifier si robots.txt existe déjà
    const robotsPath = path.join(publicDir, 'robots.txt');
    if (!fs.existsSync(robotsPath)) {
      console.log('⚠️  robots.txt n\'existe pas, création d\'une version basique...\n');
      const robotsTxt = `# mideessi.com robots.txt
User-agent: *
Allow: /

# Sitemaps
Sitemap: ${BASE_URL}/sitemap.xml
Sitemap: ${BASE_URL}/sitemap.txt

# Règles spécifiques
Disallow: /api/
Disallow: /admin/
`;
      fs.writeFileSync(robotsPath, robotsTxt, 'utf-8');
      console.log('✅ robots.txt créé !\n');
    } else {
      console.log('✅ robots.txt existe déjà (non modifié)\n');
    }
    
    // Générer sitemap.txt
    const sitemapTxt = [
      ...SITE_PAGES.map(p => `${BASE_URL}${p.url}`),
      ...(posts?.map(p => `${BASE_URL}/article/${p.slug}`) || []),
      ...(books.map(b => `${BASE_URL}/librairies/${(b.slug || '').trim() || slugifyBook(b.title) || b.id}`)),
    ].join('\n');
    
    const txtPath = path.join(publicDir, 'sitemap.txt');
    fs.writeFileSync(txtPath, sitemapTxt, 'utf-8');
    console.log('✅ sitemap.txt créé !\n');

    // Rapport
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📦 TOTAL URLS: ${SITE_PAGES.length + (posts?.length || 0) + books.length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    console.log('📍 FICHIERS CRÉÉS:');
    console.log(`   ✓ ${xmlPath}`);
    console.log(`   ✓ ${robotsPath}`);
    console.log(`   ✓ ${txtPath}\n`);
    
    console.log('🎯 PROCHAINES ÉTAPES:');
    console.log('   1. Vérifiez: http://localhost:5173/sitemap.xml');
    console.log('   2. Vérifiez: http://localhost:5173/robots.txt');
    console.log('   3. Déployez sur Vercel/Netlify');
    console.log('   4. Testez: https://www.xml-sitemaps.com/validate-xml-sitemap.html');
    console.log('   5. Soumettez à Google Search Console\n');
    
    console.log('🔍 VALIDATION:');
    console.log('   Test XML: https://www.xml-sitemaps.com/validate-xml-sitemap.html?url=' + encodeURIComponent(BASE_URL + '/sitemap.xml'));
    console.log('   Google Test: https://search.google.com/search-console\n');
    
  } catch (error) {
    console.warn('⚠️ Impossible de récupérer les articles depuis Supabase. Le sitemap sera généré sans données dynamiques.', error.message || error);
    const publicDir = path.join(__dirname, '../public');
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }

    const now = new Date().toISOString();
    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

    SITE_PAGES.forEach(page => {
      sitemap += `  <url>
    <loc>${BASE_URL}${page.url}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority.toFixed(2)}</priority>
  </url>
`;
    });

    // Livres MIDEESSI Learn
    if (books.length > 0) {
      books.forEach((book) => {
        const bookSlug = (book.slug || '').trim() || slugifyBook(book.title) || book.id;
        const lastMod = new Date(book.updated_at || book.created_at || now).toISOString();
        sitemap += `  <url>
    <loc>${BASE_URL}/librairies/${bookSlug}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.80</priority>
  </url>
`;
      });
    }

    sitemap += `</urlset>`;
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemap, 'utf-8');
    fs.writeFileSync(path.join(publicDir, 'sitemap.txt'), SITE_PAGES.map(page => `${BASE_URL}${page.url}`).join('\n'), 'utf-8');
    console.log('✅ sitemap de secours généré sans Supabase\n');
  }
}

generateSitemap();

export { generateSitemap, getArticlePriority, getChangeFreq, SITE_PAGES, BASE_URL };