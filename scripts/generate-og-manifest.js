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

async function generateOgManifest() {
  let existing = { books: [], posts: [] };
  if (fs.existsSync(outPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(outPath, 'utf-8'));
    } catch {
      existing = { books: [], posts: [] };
    }
  }

  if (disableSupabase || !supabaseUrl || !supabaseAnonKey) {
    if (!fs.existsSync(outPath)) {
      fs.writeFileSync(outPath, JSON.stringify({ generatedAt: new Date().toISOString(), ...existing }, null, 2));
    }
    console.warn('⚠️ Supabase non configuré : manifeste OG conservé tel quel.');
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
      },
      null,
      2,
    ),
    'utf-8',
  );
  console.log(`✅ og-manifest.json généré : ${books.length} livre(s), ${posts.length} article(s)`);
}

generateOgManifest();
