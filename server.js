// server.js (Version ES6 Modules) - Optimisé pour Render + Netlify Proxy
import 'dotenv/config';
import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import { getSecurityHeaders } from './server/securityHeaders.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const allowedOrigins = new Set([
  'https://mideessi.com',
  'https://www.mideessi.com',
  'http://localhost:5173',
  'http://localhost:3000',
]);

function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, 200);
}

function normalizeEmail(value) {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase();
}

function validateEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (Array.isArray(forwarded)) return forwarded[0];
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim();
  return req.ip || 'unknown';
}

function createRateLimiter(maxRequests, windowMs) {
  const requests = new Map();

  return (req, res, next) => {
    const key = getClientIp(req);
    const now = Date.now();
    const windowStart = now - windowMs;
    const recent = requests.get(key) || [];
    const filtered = recent.filter(timestamp => timestamp > windowStart);

    filtered.push(now);
    requests.set(key, filtered);

    if (filtered.length > maxRequests) {
      return res.status(429).json({ error: 'Trop de requêtes, veuillez réessayer plus tard.' });
    }

    next();
  };
}

const generalLimiter = createRateLimiter(100, 15 * 60 * 1000);
const sensitiveLimiter = createRateLimiter(20, 15 * 60 * 1000);

function createNoopSupabaseClient() {
  const noop = async () => ({ data: null, error: null });
  const handler = {
    get(_target, prop) {
      if (prop === 'then') return undefined;
      if (prop === 'auth') {
        return {
          getUser: async () => ({ data: { user: null }, error: null }),
          signOut: async () => ({ error: null }),
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } }, error: null }),
          admin: {
            createUser: async () => ({ data: null, error: null }),
          },
        };
      }
      if (prop === 'storage') {
        return {
          from: () => ({ upload: async () => ({ data: null, error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }) }),
        };
      }
      if (prop === 'rpc') return async () => ({ data: null, error: null });
      return new Proxy(noop, handler);
    },
    apply: () => Promise.resolve({ data: null, error: null }),
  };
  return new Proxy(noop, handler);
}

// Configuration Supabase avec fallback pour les variables d'environnement
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const SITE_URL = process.env.SITE_URL || 'https://mideessi.com';
const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || process.env.VITE_CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || process.env.VITE_CLOUDINARY_API_SECRET;
const disableSupabase = ['DISABLE_SUPABASE', 'SUPABASE_DISABLED', 'VITE_DISABLE_SUPABASE'].some((key) => String(process.env[key] || '').toLowerCase() === 'true');

// Vérifier que les variables sont chargées
console.log('🔍 Vérification des variables d\'environnement:');
console.log('SUPABASE_URL:', SUPABASE_URL ? '✅ Défini' : '❌ Manquant');
console.log('SUPABASE_KEY:', SUPABASE_KEY ? '✅ Défini' : '❌ Manquant');
console.log('SITE_URL:', SITE_URL);
console.log('CLOUDINARY_CLOUD_NAME:', CLOUDINARY_CLOUD_NAME ? '✅ Défini' : '❌ Manquant');
console.log('CLOUDINARY_API_KEY:', CLOUDINARY_API_KEY ? '✅ Défini' : '❌ Manquant');
console.log('CLOUDINARY_API_SECRET:', CLOUDINARY_API_SECRET ? '✅ Défini' : '❌ Manquant');

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.warn('\n⚠️  Supabase non configuré ou projet désactivé. Le site continuera en mode dégradé sans données Supabase.');
}

if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.warn('\n⚠️  Cloudinary non configuré — certaines routes d\'upload seront désactivées en local.');
  console.warn('Ajoutez CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET, ou leurs versions VITE_CLOUDINARY_* dans votre .env.\n');
}

const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_KEY);
const shouldUseSupabase = !disableSupabase && hasSupabaseConfig;
const supabase = shouldUseSupabase ? createClient(SUPABASE_URL, SUPABASE_KEY) : createNoopSupabaseClient();

// Create a server-side Supabase client using the service role key when available
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = shouldUseSupabase && SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  : supabase; // fallback to anon if service key not provided (less secure)

// Liste des User-Agents des crawlers de réseaux sociaux
const SOCIAL_CRAWLERS = [
  'facebookexternalhit',
  'Facebot',
  'Twitterbot',
  'LinkedInBot',
  'WhatsApp',
  'TelegramBot',
  'Slackbot',
  'Discordbot',
  'Pinterest',
  'Googlebot',
  'bingbot',
  'Slurp' // Yahoo
];

// Détecter si c'est un crawler
function isSocialCrawler(userAgent) {
  if (!userAgent) return false;
  return SOCIAL_CRAWLERS.some(bot => 
    userAgent.toLowerCase().includes(bot.toLowerCase())
  );
}

// Échapper les caractères HTML pour éviter les injections
function escapeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Générer le HTML avec les méta-tags Open Graph
function generateOGHtml(post, siteUrl) {
  const imageUrl = post.image_url?.startsWith('http') 
    ? post.image_url 
    : `${siteUrl}${post.image_url}`;
  
  const title = escapeHtml(post.title);
  const excerpt = escapeHtml(post.excerpt);
  const author = escapeHtml(post.author);
  const category = escapeHtml(post.category);
  
  const tags = post.tags?.map(tag => 
    `<meta property="article:tag" content="${escapeHtml(tag)}">`
  ).join('\n  ') || '';

  return `<!DOCTYPE html>
<html lang="fr" prefix="og: https://ogp.me/ns#">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | Blog MIDEESSI</title>
  <meta name="description" content="${excerpt}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="author" content="${author}">
  
  <!-- Open Graph / Facebook / WhatsApp / LinkedIn -->
  <meta property="og:type" content="article">
  <meta property="og:url" content="${siteUrl}/blog/${post.slug}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${excerpt}">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:image:secure_url" content="${imageUrl}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${title}">
  <meta property="og:site_name" content="MIDEESSI">
  <meta property="og:locale" content="fr_FR">
  
  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@mideessi">
  <meta name="twitter:creator" content="@mideessi">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${excerpt}">
  <meta name="twitter:image" content="${imageUrl}">
  <meta name="twitter:image:alt" content="${title}">
  
  <!-- Article Meta -->
  <meta property="article:published_time" content="${post.published_at}">
  <meta property="article:modified_time" content="${post.updated_at || post.published_at}">
  <meta property="article:author" content="${author}">
  <meta property="article:section" content="${category}">
  <meta property="article:publisher" content="https://facebook.com/mideessi">
  ${tags}
  
  <!-- Canonical -->
  <link rel="canonical" href="${siteUrl}/blog/${post.slug}">
  
  <!-- Favicon -->
  <link rel="icon" type="image/x-icon" href="${siteUrl}/favicon.ico">
  
  <!-- Structured Data JSON-LD -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": "${title}",
    "description": "${excerpt}",
    "image": {
      "@type": "ImageObject",
      "url": "${imageUrl}",
      "width": 1200,
      "height": 630
    },
    "author": {
      "@type": "Person",
      "name": "${author}"
    },
    "publisher": {
      "@type": "Organization",
      "name": "MIDEESSI",
      "url": "${siteUrl}",
      "logo": {
        "@type": "ImageObject",
        "url": "${siteUrl}/logo.png",
        "width": 200,
        "height": 200
      }
    },
    "datePublished": "${post.published_at}",
    "dateModified": "${post.updated_at || post.published_at}",
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": "${siteUrl}/blog/${post.slug}"
    }
  }
  </script>
  
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      max-width: 800px;
      margin: 50px auto;
      padding: 20px;
      line-height: 1.6;
      background: #f8f9fa;
    }
    .container {
      background: white;
      padding: 40px;
      border-radius: 12px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    img { 
      max-width: 100%; 
      height: auto; 
      border-radius: 8px;
      margin: 20px 0;
    }
    h1 { 
      color: #191970; 
      margin-bottom: 10px;
      font-size: 2.5em;
      line-height: 1.2;
    }
    .meta { 
      color: #666; 
      font-size: 14px; 
      margin-bottom: 20px;
      padding-bottom: 20px;
      border-bottom: 2px solid #f0f0f0;
    }
    .excerpt {
      font-size: 1.2em;
      color: #333;
      line-height: 1.6;
      margin: 20px 0;
    }
    .loading {
      text-align: center;
      color: #666;
      font-style: italic;
      margin-top: 30px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>${title}</h1>
    <div class="meta">Par ${author} • ${category} • ${new Date(post.published_at).toLocaleDateString('fr-FR')}</div>
    <img src="${imageUrl}" alt="${title}">
    <p class="excerpt">${excerpt}</p>
    <p class="loading">📱 Chargement de l'article complet...</p>
  </div>
</body>
</html>`;
}

// Trust proxy (important pour Netlify/Render)
app.disable('x-powered-by');
app.set('trust proxy', true);

// ══════════════════════════════════════════════════════════════
// FeexPay v2 Configuration & Webhook (DOIT être avant express.json())
// Aligné sur le contrat réel FeexPay v2 vérifié en prod sur Essor
// ══════════════════════════════════════════════════════════════
const MICODE_REGISTRATION_FEE = 5000;
const FEEXPAY_PRIVATE_KEY = (process.env.FEEXPAY_PRIVATE_KEY || process.env.FEEXPAY_API_KEY || '').trim();
const FEEXPAY_SHOP_ID = (process.env.FEEXPAY_SHOP_ID || '').trim();
const FEEXPAY_WEBHOOK_SECRET = (process.env.FEEXPAY_WEBHOOK_SECRET || '').trim();
const FEEXPAY_ENV = (() => {
  const raw = String(process.env.FEEXPAY_ENV || '').trim().toLowerCase();
  if (raw === 'sandbox' || (!raw && FEEXPAY_PRIVATE_KEY.startsWith('test_key_'))) return 'sandbox';
  return 'live';
})();
const FEEXPAY_API_BASE_URL = (
  process.env.FEEXPAY_API_URL ||
  (FEEXPAY_ENV === 'sandbox' ? 'https://sandbox-api.feexpay.me' : 'https://api-v2.feexpay.me')
).replace(/\/+$/, '');
const FEEXPAY_CHECKOUT_HOSTS =
  FEEXPAY_ENV === 'sandbox'
    ? ['sandbox-api.feexpay.me', 'checkout.feexpay.me', 'app-v2.feexpay.me']
    : ['checkout.feexpay.me', 'app-v2.feexpay.me', 'api-v2.feexpay.me'];
const hasMicodeDb = shouldUseSupabase && Boolean(SUPABASE_SERVICE_ROLE_KEY);

console.log('FEEXPAY_ENV:', FEEXPAY_ENV);
console.log('FEEXPAY_PRIVATE_KEY:', FEEXPAY_PRIVATE_KEY ? '✅ Défini' : '❌ Manquant');
console.log('FEEXPAY_SHOP_ID:', FEEXPAY_SHOP_ID ? '✅ Défini' : '❌ Manquant');
console.log('FEEXPAY_WEBHOOK_SECRET:', FEEXPAY_WEBHOOK_SECRET ? '✅ Défini' : '⚠️ Non défini (vérification serveur-à-serveur active)');

function safeTimingEqualHex(supplied, expectedHex) {
  const cleaned = String(supplied || '').replace(/^v1=/i, '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(cleaned) || !/^[a-f0-9]{64}$/.test(expectedHex)) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(cleaned, 'hex'), Buffer.from(expectedHex, 'hex'));
}

function safeTimingEqualString(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function splitFullName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: 'Etudiant', lastName: 'MICODE' };
  if (parts.length === 1) return { firstName: parts[0], lastName: 'MICODE' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

const BJ_MTN_PREFIXES = new Set([
  '42', '46', '50', '51', '52', '53', '54', '56', '57', '59',
  '61', '62', '66', '67', '69', '90', '91', '96', '97',
]);
const BJ_MOOV_PREFIXES = new Set([
  '45', '55', '58', '60', '63', '64', '65', '68', '94', '95', '98', '99',
]);
const BJ_CELTIIS_PREFIXES = new Set([
  '20', '21', '22', '23', '24', '25', '26', '27', '28', '29',
  '40', '41', '43', '44', '47', '48', '49',
]);
const SUPPORTED_MOBILE_NETWORKS = new Set([
  'mtn', 'moov', 'celtiis_bj', 'togocom_tg', 'moov_tg',
  'mtn_ci', 'moov_ci', 'orange_ci', 'free_sn', 'orange_sn',
  'moov_bf', 'mtn_cg',
]);
const REDIRECT_MOBILE_NETWORKS = new Set(['moov_ci', 'orange_ci', 'orange_sn']);
const TG_MOOV_PREFIXES = new Set(['96', '97', '98', '99', '79']);

function normalizeFeexPayPhone(input) {
  let digits = String(input || '').replace(/[\s.\-()/]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  else if (digits.startsWith('00')) digits = digits.slice(2);
  if (!/^\d+$/.test(digits)) return '';
  if (digits.length === 8) digits = `22901${digits}`;
  else if (digits.length === 10 && digits.startsWith('01')) digits = `229${digits}`;
  return digits;
}

function detectBeninNetwork(normalizedPhone) {
  if (/^22901\d{8}$/.test(normalizedPhone)) {
    const prefix = normalizedPhone.slice(5, 7);
    if (BJ_MTN_PREFIXES.has(prefix)) return 'mtn';
    if (BJ_MOOV_PREFIXES.has(prefix)) return 'moov';
    if (BJ_CELTIIS_PREFIXES.has(prefix)) return 'celtiis_bj';
    return null;
  }
  if (/^228\d{8}$/.test(normalizedPhone)) {
    return TG_MOOV_PREFIXES.has(normalizedPhone.slice(3, 5)) ? 'moov_tg' : 'togocom_tg';
  }
  if (/^225\d{10}$/.test(normalizedPhone)) {
    const p = normalizedPhone.slice(3, 5);
    if (p === '05') return 'mtn_ci';
    if (p === '01') return 'moov_ci';
    if (p === '07') return 'orange_ci';
  }
  if (/^221\d{9}$/.test(normalizedPhone)) {
    const p = normalizedPhone.slice(3, 5);
    if (p === '76') return 'free_sn';
    if (p === '77' || p === '78') return 'orange_sn';
  }
  if (/^226\d{8}$/.test(normalizedPhone)) return 'moov_bf';
  if (/^242\d{9}$/.test(normalizedPhone)) return 'mtn_cg';
  return null;
}

function sanitizeFeexPayDescription(text) {
  const cleaned = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s._-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || 'Inscription MICODE').slice(0, 40);
}

function extractSafeFeexPayUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return '';
    if (!FEEXPAY_CHECKOUT_HOSTS.includes(parsed.hostname)) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function normalizeFeexPayStatus(raw) {
  const val = String(raw || '').trim().toUpperCase();
  if (val === 'SUCCESSFUL' || val === 'SUCCESS') return 'SUCCESSFUL';
  if (val === 'FAILED' || val === 'CANCELLED' || val === 'INSUFFICIENT_FUNDS') return 'FAILED';
  return 'PENDING';
}

async function fetchFeexPayStatus(providerRef) {
  if (!FEEXPAY_PRIVATE_KEY || !providerRef) {
    return { ok: false, status: 'PENDING', amount: 0, shop: '', reason: 'missing_config_or_ref' };
  }
  const res = await fetch(
    `${FEEXPAY_API_BASE_URL}/api/transactions/public/single/status/${encodeURIComponent(providerRef)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${FEEXPAY_PRIVATE_KEY}` },
    }
  );
  const raw = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      status: 'PENDING',
      amount: 0,
      shop: '',
      reason: typeof raw.message === 'string' ? raw.message : `HTTP_${res.status}`,
    };
  }
  return {
    ok: true,
    status: normalizeFeexPayStatus(raw.status),
    amount: Number(raw.amount || 0),
    shop: typeof raw.shop === 'string' ? raw.shop : typeof raw.shop_id === 'string' ? raw.shop_id : '',
    network: sanitizeText(raw.reseau || raw.network || ''),
    reason: typeof raw.reason === 'string' ? sanitizeText(raw.reason) : '',
  };
}

async function finalizeMicodePaid({ internalRef, providerRef, network, verifiedAmount }) {
  if (!Number.isFinite(verifiedAmount) || verifiedAmount < MICODE_REGISTRATION_FEE) {
    console.warn('[feexpay] Montant insuffisant:', internalRef, verifiedAmount);
    return { ok: false, reason: 'amount_mismatch' };
  }

  let query = supabaseAdmin
    .from('micode_inscriptions')
    .update({
      status: 'paid',
      provider_ref: providerRef || null,
      provider_network: network || null,
      paid_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('status', 'pending_payment');

  query = internalRef ? query.eq('reference', internalRef) : query.eq('provider_ref', providerRef);

  const { data: updated, error: updateErr } = await query
    .select('reference, cohorte, full_name, email, amount')
    .maybeSingle();

  if (updateErr) {
    console.error('[feexpay] update error:', updateErr.message);
    return { ok: false, reason: 'db_error' };
  }

  if (updated && emailTransporter) {
    const cohorteLabel = updated.cohorte === 'ordi' ? 'MICODE Ordi' : 'MICODE Mobile';
    emailTransporter
      .sendMail({
        from: EMAIL_FROM,
        to: updated.email,
        subject: `Confirmation d'inscription ${cohorteLabel} (${updated.reference})`,
        html: `
          <div style="font-family:Poppins,Arial,sans-serif;max-width:520px;margin:0 auto;color:#0F172A">
            <h2 style="color:#191970;margin-bottom:8px;">Inscription confirmée</h2>
            <p>Bonjour ${escapeHtml(updated.full_name)},</p>
            <p>Nous avons bien reçu ton paiement de <strong>${MICODE_REGISTRATION_FEE.toLocaleString('fr-FR')} FCFA</strong> pour <strong>${cohorteLabel}</strong>.</p>
            <p style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:12px 14px;">
              <strong>Référence :</strong> ${escapeHtml(updated.reference)}<br />
              <strong>Cohorte :</strong> ${cohorteLabel}<br />
              <strong>Statut :</strong> Payé
            </p>
            <p>Notre équipe te contactera sur WhatsApp pour l’accès au groupe et la suite du programme.</p>
            <p style="color:#64748B;font-size:12px;margin-top:24px;">MIDEESSI · Cotonou, Bénin · contact@mideessi.com</p>
          </div>
        `,
      })
      .catch((mailErr) => {
        console.error('[feexpay] email error:', mailErr && mailErr.message ? mailErr.message : mailErr);
      });
  }

  return { ok: true, updated };
}

app.post('/api/webhooks/feexpay', express.raw({ type: 'application/json', limit: '256kb' }), async (req, res) => {
  try {
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    if (!rawBody.length) {
      return res.status(400).json({ error: 'Empty webhook body' });
    }

    if (!FEEXPAY_PRIVATE_KEY || !FEEXPAY_SHOP_ID) {
      return res.status(503).json({ error: 'FeexPay not configured' });
    }

    if (FEEXPAY_WEBHOOK_SECRET) {
      const timestamp = String(req.headers['x-feexpay-timestamp'] || '').trim();
      const deliveryId = String(req.headers['x-feexpay-delivery-id'] || '').trim();
      const signature = String(req.headers['x-feexpay-signature'] || '').trim();

      if (timestamp && deliveryId && signature) {
        const tsNum = Number.parseInt(timestamp, 10);
        const nowSec = Math.floor(Date.now() / 1000);
        if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > 300) {
          return res.status(400).json({ error: 'Webhook timestamp expired' });
        }

        const signedPayload = `${timestamp}.${deliveryId}.${rawBody.toString('utf8')}`;
        const expectedSig = crypto
          .createHmac('sha256', FEEXPAY_WEBHOOK_SECRET)
          .update(signedPayload)
          .digest('hex');

        if (!safeTimingEqualHex(signature, expectedSig)) {
          return res.status(401).json({ error: 'Invalid webhook signature' });
        }
      } else {
        const authHeader = String(req.headers.authorization || '').trim();
        if (!authHeader || !safeTimingEqualString(authHeader, `Bearer ${FEEXPAY_WEBHOOK_SECRET}`)) {
          return res.status(401).json({ error: 'Missing or invalid webhook authentication' });
        }
      }
    } else if (process.env.NODE_ENV === 'production') {
      console.error('[feexpay-webhook] FEEXPAY_WEBHOOK_SECRET manquant en production');
      return res.status(503).json({ error: 'Webhook secret not configured' });
    }

    let event;
    try {
      event = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'Invalid JSON payload' });
    }

    const eventEnv = typeof event.env === 'string' ? event.env.toLowerCase() : '';
    if (eventEnv && eventEnv !== FEEXPAY_ENV) {
      return res.status(200).json({ received: true, ignored: 'other_environment' });
    }

    const providerRef = sanitizeText(event.reference || '');
    const candidateInternal = String(event.order_id || event.callback_info || '').trim().toUpperCase();
    const internalRef = /^MIC-[A-Z0-9]{8}$/.test(candidateInternal) ? candidateInternal : '';

    if (!providerRef && !internalRef) {
      return res.status(200).json({ received: true, ignored: true });
    }
    if (!hasMicodeDb) {
      return res.status(503).json({ error: 'Database not configured' });
    }

    // Re-vérification systématique serveur-à-serveur auprès de l'API FeexPay v2
    const check = await fetchFeexPayStatus(providerRef);
    if (!check.ok) {
      return res.status(503).json({ error: 'verification_unavailable' });
    }
    if (check.shop && check.shop !== FEEXPAY_SHOP_ID) {
      return res.status(400).json({ error: 'shop_mismatch' });
    }
    if (check.status === 'PENDING') {
      return res.status(503).json({ error: 'still_pending' });
    }

    if (check.status === 'SUCCESSFUL') {
      const result = await finalizeMicodePaid({
        internalRef,
        providerRef,
        network: check.network || sanitizeText(event.reseau || ''),
        verifiedAmount: check.amount > 0 ? check.amount : Number(event.amount || 0),
      });
      if (!result.ok && result.reason === 'db_error') {
        return res.status(500).json({ error: 'Database update failed' });
      }
      return res.status(200).json({ received: true, status: 'SUCCESSFUL' });
    }

    let failQuery = supabaseAdmin
      .from('micode_inscriptions')
      .update({
        status: 'failed',
        provider_ref: providerRef || null,
        failure_reason: check.reason || sanitizeText(event.reason || 'FAILED'),
        updated_at: new Date().toISOString(),
      })
      .eq('status', 'pending_payment');
    failQuery = internalRef ? failQuery.eq('reference', internalRef) : failQuery.eq('provider_ref', providerRef);
    await failQuery;

    return res.status(200).json({ received: true, status: 'FAILED' });
  } catch (err) {
    console.error('[feexpay-webhook] error:', err && err.message ? err.message : err);
    return res.status(500).json({ error: 'Webhook processing error' });
  }
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.has(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  } else if (!origin) {
    res.header('Access-Control-Allow-Origin', 'https://mideessi.com');
  }

  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Vary', 'Origin');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

app.use((req, res, next) => {
  const headers = getSecurityHeaders();
  res.set(headers);
  next();
});

app.use('/api', generalLimiter);

// Background download starter
app.post('/api/download', sensitiveLimiter, async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) return res.status(401).json({ error: 'Missing token' });

    // verify user from token
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userData?.user) return res.status(401).json({ error: 'Invalid token' });
    const user = userData.user;

    const { book_id } = req.body || {};
    if (!book_id) return res.status(400).json({ error: 'Missing book_id' });

    // fetch book metadata
    const { data: bookData, error: bookError } = await supabaseAdmin
      .from('books')
      .select('*')
      .eq('id', book_id)
      .maybeSingle();

    if (bookError || !bookData) {
      return res.status(404).json({ error: 'Book not found' });
    }

    // Record download (will increment downloads via trigger)
    await supabaseAdmin.from('book_downloads').insert({ book_id, user_id: user.id, ip: getClientIp(req) });

    // Ensure the book is saved in user's library (so it appears in My Library)
    try {
      await supabaseAdmin.from('book_saves').upsert({ book_id, user_id: user.id, created_at: new Date().toISOString() }, { onConflict: 'book_id,user_id' });
    } catch (e) {
      console.warn('Could not upsert book_saves:', e.message || e);
    }

    // Start background fetch/upload (fire-and-forget)
    (async () => {
      try {
        if (!bookData.pdf_url) return;
        const fetchRes = await fetch(bookData.pdf_url);
        if (!fetchRes.ok) throw new Error('Failed fetching remote PDF');
        const arrayBuffer = await fetchRes.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Upload to Cloudinary (preferred) or fallback to Supabase storage
        if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
          try {
            const timestamp = Math.floor(Date.now() / 1000);
            const publicId = `${user.id}/${book_id}`;
            const toSign = `timestamp=${timestamp}`;
            const signature = crypto.createHash('sha1').update(toSign + CLOUDINARY_API_SECRET).digest('hex');

            const form = new FormData();
            form.append('file', `data:application/pdf;base64,${buffer.toString('base64')}`);
            form.append('api_key', CLOUDINARY_API_KEY);
            form.append('timestamp', String(timestamp));
            form.append('signature', signature);
            form.append('public_id', publicId);

            const cloudUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;
            const cloudRes = await fetch(cloudUrl, { method: 'POST', body: form });
            const cloudJson = await cloudRes.json().catch(() => ({}));
            if (!cloudRes.ok) {
              console.error('Cloudinary upload failed', cloudRes.status, cloudJson);
            }
          } catch (e) {
            console.error('Cloudinary upload error:', e?.message || e);
          }
        } else {
          // Fallback to Supabase storage if Cloudinary not configured
          const path = `${user.id}/${book_id}.pdf`;
          const { error: uploadError } = await supabaseAdmin.storage.from('user-library').upload(path, buffer, { contentType: 'application/pdf', upsert: true });
          if (uploadError) console.error('Upload error:', uploadError.message || uploadError);
        }
      } catch (err) {
        console.error('Background download error:', err?.message || err);
      }
    })();

    return res.status(202).json({ status: 'accepted' });
  } catch (err) {
    console.error('Download API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================================
// STATIC FILES - Simple serving
// ============================================================
app.use(express.static(path.join(__dirname, 'dist')));
app.use(express.static(path.join(__dirname, 'public')));

// Cache headers - simple
app.use((req, res, next) => {
  // Assets with hash - cache 1 year
  if (/\/assets\/.+\.[0-9a-f]{8}\./.test(req.path)) {
    res.set('Cache-Control', 'public, max-age=31536000');
  }
  // Everything else - no cache
  else {
    res.set('Cache-Control', 'no-cache');
  }
  next();
});

// Middleware pour logger les requêtes
app.use((req, res, next) => {
  const userAgent = req.headers['user-agent'] || 'Unknown';
  const forwarded = req.headers['x-forwarded-for'] || req.ip;
  console.log(`\n${new Date().toISOString()}`);
  console.log(`📍 ${req.method} ${req.path}`);
  console.log(`🌍 IP: ${forwarded}`);
  console.log(`🤖 User-Agent: ${userAgent.substring(0, 80)}...`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'MIDEESSI SEO Server',
    supabase: SUPABASE_URL ? 'connected' : 'disconnected'
  });
});

// Debug endpoint to verify database setup
app.get('/api/debug/db-status', async (req, res) => {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEBUG_ENDPOINT !== 'true') {
    return res.status(404).json({ error: 'Endpoint indisponible' });
  }

  try {
    console.log('🔍 Checking database status...');
    
    // Check if sequences table exists
    const { data: seqData, error: seqError } = await supabaseAdmin
      .from('sequences')
      .select('*')
      .limit(1);
    
    if (seqError) {
      console.error('Sequences table check failed:', seqError);
      return res.status(400).json({ 
        error: 'Sequences table not found or accessible',
        details: seqError.message,
        hint: 'Run migration: 20260604_add_sequences_and_ids.sql'
      });
    }

    // Check if clients table exists
    const { data: clientsData, error: clientsError } = await supabaseAdmin
      .from('clients')
      .select('*')
      .limit(1);
    
    if (clientsError) {
      console.error('Clients table check failed:', clientsError);
      return res.status(400).json({ 
        error: 'Clients table not found or accessible',
        details: clientsError.message,
        hint: 'Run migration: 20260414_create_clients_system.sql'
      });
    }

    // Test RPC function
    const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc('next_client_id', { pole_input: 'presence_digitale' });
    if (rpcError) {
      console.error('RPC function test failed:', rpcError);
      return res.status(400).json({ 
        error: 'next_client_id RPC function failed',
        details: rpcError.message,
        hint: 'Check migration: 20260604_add_sequences_and_ids.sql'
      });
    }

    res.json({ 
      status: 'ok',
      message: 'All database tables and functions are properly configured',
      checks: {
        sequences_table: 'accessible',
        clients_table: 'accessible', 
        client_infos_table: 'accessible',
        next_client_id_rpc: 'working',
        last_generated_id: rpcData
      }
    });
  } catch (err) {
    console.error('DB status check error:', err);
    res.status(500).json({ error: 'Error checking database', details: err.message });
  }
});

// Signature Cloudinary sécurisée pour l'upload client-side
app.get('/api/cloudinary-signature', (req, res) => {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return res.status(500).json({
      error: 'Cloudinary non configuré',
      details: 'Ajoutez CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET (ou leurs variantes VITE_CLOUDINARY_*) dans votre environnement.'
    });
  }

  const folder = typeof req.query.folder === 'string' ? sanitizeText(req.query.folder) : 'mideessi';
  if (!/^[a-zA-Z0-9/_-]{1,100}$/.test(folder)) {
    return res.status(400).json({ error: 'Nom de dossier invalide' });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signatureBase = `folder=${folder}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`;
  const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

  console.debug('[Server] Cloudinary signature issued', { folder, timestamp, cloudName: CLOUDINARY_CLOUD_NAME });

  res.json({
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    timestamp,
    signature,
    folder,
  });
});

// Proxy PDF endpoint — sert un PDF distant (ex: Cloudinary) depuis notre domaine
app.get('/api/proxy-pdf', async (req, res) => {
  const url = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!url) return res.status(400).json({ error: 'Paramètre url requis' });

  let parsed;
  try {
    parsed = new URL(url);
  } catch (err) {
    return res.status(400).json({ error: 'URL invalide' });
  }

  // Whitelist simple pour éviter SSRF — autorise Cloudinary et, si configuré, R2 public base
  const allowedHostPatterns = ['cloudinary.com'];
  if (process.env.R2_PUBLIC_BASE_URL) {
    try {
      const u = new URL(process.env.R2_PUBLIC_BASE_URL);
      allowedHostPatterns.push(u.host);
    } catch (e) {
      // ignore
    }
  }

  const isAllowed = allowedHostPatterns.some(p => parsed.hostname.endsWith(p) || parsed.host === p);
  if (!isAllowed) {
    return res.status(403).json({ error: 'Hôte non autorisé pour le proxy' });
  }

  try {
    // Forward Range header when present (for partial content / streaming)
    const fetchHeaders = {};
    if (req.headers.range) fetchHeaders.Range = req.headers.range;
    // Mirror a browser User-Agent + Accept to avoid upstream returning HTML/landing pages
    fetchHeaders['User-Agent'] = req.headers['user-agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';
    fetchHeaders['Accept'] = 'application/pdf,application/octet-stream;q=0.9,*/*;q=0.8';

    const upstream = await fetch(url, { redirect: 'follow', headers: fetchHeaders });
    const status = upstream.status;

    if (!upstream.ok) {
      const text = await upstream.text().catch(() => '');
      console.error('[proxy-pdf] upstream error', { url, status, bodySnippet: typeof text === 'string' ? text.slice(0, 300) : '' });
      // Mirror upstream status when possible
      return res.status(status === 0 ? 502 : status).json({ error: 'Erreur fetching upstream PDF', details: text.slice ? text.slice(0, 300) : String(text) });
    }

    // Determine content-type and other headers
    const contentType = (upstream.headers.get('content-type') || '').toLowerCase() || 'application/octet-stream';
    const contentLength = upstream.headers.get('content-length');
    const cacheControl = upstream.headers.get('cache-control') || 'public, max-age=31536000, immutable';
    const disposition = upstream.headers.get('content-disposition') || 'inline';
    const contentRange = upstream.headers.get('content-range');
    const acceptRanges = upstream.headers.get('accept-ranges');
    const etag = upstream.headers.get('etag');

    // If upstream returns HTML (landing/error page), bail out with a clear error for debugging
    if (!/pdf|octet-stream|x-pdf/.test(contentType)) {
      const bodyText = await upstream.text().catch(() => '');
      console.error('[proxy-pdf] upstream returned non-PDF content-type', { url, status, contentType, snippet: bodyText.slice(0, 800) });
      return res.status(502).json({ error: 'Upstream did not return a PDF', status, contentType, snippet: bodyText.slice(0, 800) });
    }

    res.status(status);
    res.set('Content-Type', contentType);
    if (contentLength) res.set('Content-Length', contentLength);
    if (contentRange) res.set('Content-Range', contentRange);
    if (acceptRanges) res.set('Accept-Ranges', acceptRanges);
    if (etag) res.set('ETag', etag);
    res.set('Cache-Control', cacheControl);
    res.set('Content-Disposition', disposition);

    // Read arrayBuffer and send as Buffer to avoid stream compatibility issues
    const ab = await upstream.arrayBuffer();
    const buf = Buffer.from(ab);
    res.send(buf);
  } catch (err) {
    console.error('[proxy-pdf] error', err && err.stack ? err.stack : String(err));
    res.status(500).json({ error: 'Erreur interne du proxy' });
  }
});

const EMAIL_HOST = process.env.EMAIL_HOST;
const EMAIL_PORT = process.env.EMAIL_PORT;
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASSWORD = process.env.EMAIL_PASSWORD;
const EMAIL_FROM = process.env.EMAIL_FROM || 'MIDEESSI <no-reply@mideessi.com>';

const emailTransporter = EMAIL_HOST && EMAIL_PORT && EMAIL_USER && EMAIL_PASSWORD
  ? nodemailer.createTransport({
      host: EMAIL_HOST,
      port: Number(EMAIL_PORT),
      secure: Number(EMAIL_PORT) === 465,
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASSWORD,
      },
    })
  : null;

app.use('/api/send-client-invite', sensitiveLimiter);

app.post('/api/send-client-invite', async (req, res) => {
  if (!emailTransporter) {
    return res.status(500).json({ error: 'Serveur email non configuré' });
  }

  const { clientName, email, clientId, tempPassword, contractNumber, contractUrl } = req.body || {};

  const safeEmail = normalizeEmail(email);
  const safeClientName = sanitizeText(clientName);
  const safeClientId = sanitizeText(clientId);
  const safeTempPassword = sanitizeText(tempPassword);
  const safeContractNumber = sanitizeText(contractNumber);
  const safeContractUrl = typeof contractUrl === 'string' && /^https?:\/\//.test(contractUrl.trim())
    ? contractUrl.trim()
    : '';

  if (!safeEmail || !validateEmail(safeEmail) || !safeClientId || !safeTempPassword || !safeContractNumber) {
    return res.status(400).json({ error: 'Payload invalide pour email d\'invitation' });
  }

  const loginUrl = `${SITE_URL}/clients`;
  const emailHtml = `
    <p>Bonjour ${safeClientName || 'client'},</p>
    <p>Votre espace client MIDEESSI a été créé.</p>
    <ul>
      <li><strong>ID client :</strong> ${safeClientId}</li>
      <li><strong>Mot de passe temporaire :</strong> ${safeTempPassword}</li>
      <li><strong>Numéro de contrat :</strong> ${safeContractNumber}</li>
    </ul>
    ${safeContractUrl ? `<p>Votre contrat est disponible ici : <a href="${safeContractUrl}">${safeContractUrl}</a></p>` : ''}
    <p>Connectez-vous ici : <a href="${loginUrl}">${loginUrl}</a></p>
    <p>Pour des raisons de sécurité, changez votre mot de passe après votre première connexion.</p>
    <p>À bientôt,</p>
    <p>L'équipe MIDEESSI</p>
  `;

  try {
    await emailTransporter.sendMail({
      from: EMAIL_FROM,
      to: email,
      subject: `Bienvenue chez MIDEESSI — accès client ${safeClientId}`,
      text: `Bonjour ${safeClientName || 'client'},\n\nVotre espace client MIDEESSI a été créé.\nID client : ${safeClientId}\nMot de passe temporaire : ${safeTempPassword}\nNuméro de contrat : ${safeContractNumber}\n${safeContractUrl ? `Contrat : ${safeContractUrl}\n` : ''}\nConnectez-vous ici : ${loginUrl}\n\nMerci,\nL'équipe MIDEESSI`,
      html: emailHtml,
    });

    return res.status(200).json({ status: 'sent' });
  } catch (error) {
    console.error('Email send error:', error);
    return res.status(500).json({ error: 'Échec de l\'envoi de l\'email' });
  }
});

app.use('/api/send-quote-confirmation', sensitiveLimiter);

app.post('/api/send-quote-confirmation', async (req, res) => {
  if (!emailTransporter) {
    return res.status(500).json({ error: 'Serveur email non configuré' });
  }

  const { email, clientName, offerName, status, quoteUrl, comment } = req.body || {};
  const safeEmail = normalizeEmail(email);
  const safeClientName = sanitizeText(clientName);
  const safeOfferName = sanitizeText(offerName);
  const safeStatus = sanitizeText(status);
  const safeComment = sanitizeText(comment);
  const safeQuoteUrl = typeof quoteUrl === 'string' && /^https?:\/\//.test(quoteUrl.trim())
    ? quoteUrl.trim()
    : '';

  if (!safeEmail || !validateEmail(safeEmail) || !safeOfferName || !safeStatus) {
    return res.status(400).json({ error: 'Payload invalide pour notification de devis' });
  }

  const statusLabelMap = {
    quote_ready: 'Votre devis est prêt',
    confirmed: 'Votre dossier est confirmé',
  };

  const emailSubject = safeStatus === 'confirmed'
    ? `Devis confirmé – ${safeOfferName}`
    : `Devis disponible – ${safeOfferName}`;

  const emailHtml = `
    <p>Bonjour ${safeClientName || 'client'},</p>
    <p>${statusLabelMap[safeStatus] || 'Votre demande de devis a été mise à jour'} pour <strong>${safeOfferName}</strong>.</p>
    ${safeQuoteUrl ? `<p>Vous pouvez télécharger votre devis ici : <a href="${safeQuoteUrl}">${safeQuoteUrl}</a></p>` : ''}
    ${safeComment ? `<p>Message : ${safeComment}</p>` : ''}
    <p>Nous restons à votre disposition si vous souhaitez échanger sur cette proposition.</p>
    <p>Cordialement,</p>
    <p>L'équipe MIDEESSI</p>
  `;

  try {
    await emailTransporter.sendMail({
      from: EMAIL_FROM,
      to: email,
      subject: emailSubject,
      text: `Bonjour ${safeClientName || 'client'},\n\n${statusLabelMap[safeStatus] || 'Votre demande de devis a été mise à jour'} pour ${safeOfferName}.\n${safeQuoteUrl ? `Téléchargez le devis ici : ${safeQuoteUrl}\n` : ''}${safeComment ? `Message : ${safeComment}\n` : ''}\nCordialement,\nL'équipe MIDEESSI`,
      html: emailHtml,
    });

    return res.status(200).json({ status: 'sent' });
  } catch (error) {
    console.error('Quote confirmation email error:', error);
    return res.status(500).json({ error: 'Échec de l\'envoi de l\'email de devis' });
  }
});

app.use('/api/next-client-id', sensitiveLimiter);

// Endpoint to get next client id for a given pole (presence_digitale | dev_tech)
app.post('/api/next-client-id', async (req, res) => {
  try {
    const { pole } = req.body || {};
    if (!pole || (pole !== 'presence_digitale' && pole !== 'dev_tech')) {
      return res.status(400).json({ error: 'Pole invalide. Use presence_digitale or dev_tech' });
    }

    // Call Postgres function next_client_id via Supabase RPC using service role for reliability
    const { data, error } = await supabaseAdmin.rpc('next_client_id', { pole_input: pole });
    if (error) {
      console.error('Error generating next client id:', error);
      return res.status(500).json({ error: 'Erreur génération ID' });
    }

    // supabaseAdmin.rpc returns plain value in data
    return res.json({ client_id: data });
  } catch (err) {
    console.error('Unexpected error in /api/next-client-id:', err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.use('/api/create-client', sensitiveLimiter);

// Create client server-side: generate id, hash password, insert and send invite (best-effort)
app.post('/api/create-client', async (req, res) => {
  try {
    const { pole, nom_marque, nom_responsable, email, pack, numero_contrat, date_debut, duree_mois } = req.body || {};
    const safePole = typeof pole === 'string' ? pole.trim() : '';
    const safeNomMarque = sanitizeText(nom_marque);
    const safeNomResponsable = sanitizeText(nom_responsable);
    const normalizedEmail = normalizeEmail(email);
    const safePack = sanitizeText(pack) || 'kpevi';
    const safeDureeMois = Number.isInteger(Number(duree_mois)) ? Number(duree_mois) : 12;
    
    // Validate required fields
    if (!safePole || !normalizedEmail || !safeNomMarque) {
      return res.status(400).json({ error: 'Payload invalide: pole, email, nom_marque requis' });
    }
    if (!['presence_digitale','dev_tech'].includes(safePole)) {
      return res.status(400).json({ error: 'Pole invalide' });
    }
    if (!validateEmail(normalizedEmail)) {
      return res.status(400).json({ error: 'Email invalide' });
    }

    // Get client id atomically using admin client for reliability
    const { data: idData, error: idError } = await supabaseAdmin.rpc('next_client_id', { pole_input: safePole });
    if (idError) {
      console.error('next_client_id error:', idError);
      return res.status(500).json({ error: 'Échec génération ID', details: idError.message });
    }
    const client_id = idData;
    console.log(`✅ Generated client_id: ${client_id}`);

    // Generate temporary password server-side
    const tempPassword = generateTempPassword();

    // Hash with SHA256
    const hash = crypto.createHash('sha256').update(tempPassword).digest('hex');

    // Optionally create Supabase Auth user when service role key available
    let authUserId = null;
    try {
      if (supabaseAdmin.auth && supabaseAdmin.auth.admin && typeof supabaseAdmin.auth.admin.createUser === 'function') {
        console.log(`Creating auth user for ${email}...`);
        const createRes = await supabaseAdmin.auth.admin.createUser({ email: normalizedEmail, password: tempPassword, user_metadata: { client_id } });
        if (createRes && createRes.user) {
          authUserId = createRes.user.id;
          console.log(`✅ Auth user created: ${authUserId}`);
        }
      }
    } catch (uErr) {
      console.warn('Supabase auth create user failed (continuing):', uErr.message || uErr);
    }

    // Prepare client data with proper defaults
    const clientData = {
      client_id,
      nom_marque: safeNomMarque,
      nom_responsable: safeNomResponsable,
      email: normalizedEmail,
      password_hash: hash,
      password_temp: tempPassword,
      pack: safePack,
      numero_contrat: sanitizeText(numero_contrat) || `CONTRAT-${client_id}`,
      date_debut: sanitizeText(date_debut) || new Date().toISOString().slice(0, 10),
      duree_mois: safeDureeMois,
      statut: 'actif',
    };

    // Only add auth_user_id if it's set
    if (authUserId) {
      clientData.auth_user_id = authUserId;
    }

    console.log(`Inserting client data:`, JSON.stringify(clientData, null, 2));

    // Insert into clients table using admin client
    const { data: insertRes, error: insertError } = await supabaseAdmin.from('clients').insert([clientData]);

    if (insertError) {
      console.error('Insert client error:', insertError);
      return res.status(500).json({ error: 'Échec insertion client', details: insertError.message });
    }

    console.log(`✅ Client inserted successfully`);

    // create client_infos row
    const { error: infoError } = await supabaseAdmin.from('client_infos').insert([{ client_id }]);
    if (infoError) {
      console.warn('client_infos insert warning:', infoError.message);
    } else {
      console.log(`✅ client_infos record created`);
    }

    // send invite email best-effort
    fetch(`${SITE_URL}/api/send-client-invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientName: safeNomResponsable, email: normalizedEmail, clientId: client_id, tempPassword, contractNumber: sanitizeText(numero_contrat) || `CONTRAT-${client_id}`, contractUrl: '' })
    }).catch(e => console.warn('Invite send failed', e));

    return res.json({ client_id, tempPassword });
  } catch (err) {
    console.error('Unexpected /api/create-client error:', err);
    return res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
});

// Helper server-side generateTempPassword (12 chars)
function generateTempPassword() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let password = '';
  for (let i = 0; i < 12; i++) password += chars.charAt(Math.floor(Math.random() * chars.length));
  return password;
}

// ══════════════════════════════════════════════════════════════
// MICODE — Inscription simple + Paiement FeexPay
// ══════════════════════════════════════════════════════════════
app.post('/api/micode/register', sensitiveLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const cohorte = String(body.cohorte || '').trim().toLowerCase();
    const fullName = sanitizeText(body.fullName || '').slice(0, 120);
    const phone = sanitizeText(body.phone || '').slice(0, 32);
    const email = normalizeEmail(body.email || '');

    if (cohorte !== 'mobile' && cohorte !== 'ordi') {
      return res.status(400).json({ error: 'Choisis une cohorte valide (Mobile ou Ordi).' });
    }
    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Indique ton nom complet.' });
    }
    if (phone.replace(/\D/g, '').length < 8) {
      return res.status(400).json({ error: 'Indique un numéro WhatsApp valide.' });
    }
    if (!validateEmail(email)) {
      return res.status(400).json({ error: 'Indique une adresse email valide.' });
    }

    if (!FEEXPAY_PRIVATE_KEY || !FEEXPAY_SHOP_ID) {
      return res.status(503).json({
        code: 'FEEXPAY_NOT_CONFIGURED',
        error: 'FeexPay n’est pas encore configuré sur le serveur.',
      });
    }
    if (!hasMicodeDb) {
      return res.status(503).json({
        code: 'DB_NOT_CONFIGURED',
        error: 'Base de données non configurée.',
      });
    }

    const reference = `MIC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const cohorteLabel = cohorte === 'ordi' ? 'MICODE Ordi' : 'MICODE Mobile';
    const { firstName, lastName } = splitFullName(fullName);
    const rawPaymentPhone = sanitizeText(body.paymentPhone || phone).slice(0, 32);
    const normalizedPhone = normalizeFeexPayPhone(rawPaymentPhone);
    const requestedNetwork = String(body.network || '').trim().toLowerCase();
    const network = SUPPORTED_MOBILE_NETWORKS.has(requestedNetwork)
      ? requestedNetwork
      : detectBeninNetwork(normalizedPhone);

    if (!network || normalizedPhone.length < 10) {
      return res.status(400).json({ error: 'Indique un numéro Mobile Money valide et un opérateur actif.' });
    }

    const { error: insertErr } = await supabaseAdmin.from('micode_inscriptions').insert({
      reference,
      cohorte,
      full_name: fullName,
      phone,
      email,
      amount: MICODE_REGISTRATION_FEE,
      currency: 'XOF',
      status: 'pending_payment',
      provider: 'feexpay',
      provider_network: network,
    });

    if (insertErr) {
      console.error('[micode/register] insert error:', insertErr.message);
      return res.status(500).json({ error: 'Impossible d’enregistrer l’inscription.' });
    }

    const returnUrl = `${SITE_URL}/micode/confirmation?ref=${encodeURIComponent(reference)}`;
    const feexPayload = {
      shop: FEEXPAY_SHOP_ID,
      amount: String(MICODE_REGISTRATION_FEE),
      phoneNumber: normalizedPhone,
      description: sanitizeFeexPayDescription(`Inscription ${cohorteLabel} ${reference}`),
      callback_info: reference,
      first_name: firstName,
      last_name: lastName,
      email,
      ...(REDIRECT_MOBILE_NETWORKS.has(network)
        ? { return_url: returnUrl, cancel_url: `${SITE_URL}/micode/inscription` }
        : {}),
    };

    const feexRes = await fetch(`${FEEXPAY_API_BASE_URL}/api/transactions/public/requesttopay/${network}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${FEEXPAY_PRIVATE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(feexPayload),
    });

    const feexData = await feexRes.json().catch(() => ({}));
    const providerRef = typeof feexData.reference === 'string' ? feexData.reference.trim() : '';
    const payUrl = extractSafeFeexPayUrl(
      feexData.payment_url || feexData.paymentUrl || feexData.pay_url || feexData.url
    );

    if (!feexRes.ok || !providerRef) {
      const rawErr = sanitizeText(feexData.message || feexData.error || `HTTP_${feexRes.status}`);
      console.error('[micode/register] FeexPay error:', feexRes.status, rawErr);
      await supabaseAdmin
        .from('micode_inscriptions')
        .update({
          status: 'failed',
          provider_ref: providerRef || null,
          failure_reason: rawErr,
          updated_at: new Date().toISOString(),
        })
        .eq('reference', reference);

      return res.status(502).json({
        error: rawErr || 'FeexPay n’a pas pu démarrer le paiement. Réessaie dans un instant.',
      });
    }

    await supabaseAdmin
      .from('micode_inscriptions')
      .update({
        provider_ref: providerRef,
        provider_network: network,
        updated_at: new Date().toISOString(),
      })
      .eq('reference', reference);

    return res.status(200).json({
      ok: true,
      reference,
      amount: MICODE_REGISTRATION_FEE,
      status: normalizeFeexPayStatus(feexData.status) === 'SUCCESSFUL' ? 'paid' : 'pending_payment',
      flow: payUrl ? 'redirect' : 'push',
      network,
      payUrl: payUrl || null,
    });
  } catch (err) {
    console.error('[micode/register] error:', err && err.message ? err.message : err);
    return res.status(500).json({ error: 'Erreur interne lors de l’inscription.' });
  }
});

app.get('/api/micode/status/:ref', generalLimiter, async (req, res) => {
  try {
    const reference = String(req.params.ref || '').trim().toUpperCase();
    if (!/^MIC-[A-Z0-9]{8}$/.test(reference)) {
      return res.status(400).json({ error: 'Référence invalide.' });
    }
    if (!hasMicodeDb) {
      return res.status(503).json({ error: 'Base de données non configurée.' });
    }

    const { data, error } = await supabaseAdmin
      .from('micode_inscriptions')
      .select('reference, status, cohorte, full_name, amount, provider_ref')
      .eq('reference', reference)
      .maybeSingle();

    if (error || !data) {
      return res.status(404).json({ error: 'Inscription introuvable.' });
    }

    let currentStatus = data.status;

    // Fallback serveur-à-serveur si le webhook n'est pas encore arrivé
    if (
      currentStatus === 'pending_payment' &&
      data.provider_ref &&
      FEEXPAY_PRIVATE_KEY &&
      FEEXPAY_SHOP_ID
    ) {
      const check = await fetchFeexPayStatus(data.provider_ref).catch(() => ({ ok: false }));
      if (check.ok && (!check.shop || check.shop === FEEXPAY_SHOP_ID)) {
        if (check.status === 'SUCCESSFUL') {
          const result = await finalizeMicodePaid({
            internalRef: data.reference,
            providerRef: data.provider_ref,
            network: check.network,
            verifiedAmount: check.amount > 0 ? check.amount : Number(data.amount || 0),
          });
          if (result.ok) currentStatus = 'paid';
        } else if (check.status === 'FAILED') {
          await supabaseAdmin
            .from('micode_inscriptions')
            .update({
              status: 'failed',
              failure_reason: check.reason || 'FAILED',
              updated_at: new Date().toISOString(),
            })
            .eq('reference', data.reference)
            .eq('status', 'pending_payment');
          currentStatus = 'failed';
        }
      }
    }

    return res.status(200).json({
      reference: data.reference,
      status: currentStatus,
      cohorte: data.cohorte,
      fullName: data.full_name,
      amount: data.amount,
    });
  } catch (err) {
    console.error('[micode/status] error:', err && err.message ? err.message : err);
    return res.status(500).json({ error: 'Erreur interne.' });
  }
});

// Route racine
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>MIDEESSI SEO Server</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          max-width: 600px;
          margin: 100px auto;
          padding: 40px;
          text-align: center;
          background: #f8f9fa;
        }
        .box {
          background: white;
          padding: 40px;
          border-radius: 12px;
          box-shadow: 0 2px 20px rgba(0,0,0,0.1);
        }
        h1 { color: #191970; margin-bottom: 20px; }
        p { color: #666; line-height: 1.6; }
        .status { 
          display: inline-block;
          padding: 8px 16px;
          background: #28a745;
          color: white;
          border-radius: 20px;
          font-size: 14px;
          margin-top: 20px;
        }
      </style>
    </head>
    <body>
      <div class="box">
        <h1>🚀 MIDEESSI SEO Server</h1>
        <p>Serveur de génération de meta-tags Open Graph pour les articles de blog.</p>
        <p>Ce serveur est utilisé automatiquement par Netlify pour les crawlers de réseaux sociaux.</p>
        <div class="status">✅ Opérationnel</div>
      </div>
    </body>
    </html>
  `);
});

// Route spéciale pour les articles de blog
app.get('/blog/:slug', async (req, res) => {
  const userAgent = req.headers['user-agent'] || '';
  const { slug } = req.params;

  console.log(`\n📄 Article demandé: ${slug}`);
  
  // Si c'est un crawler de réseau social
  if (isSocialCrawler(userAgent)) {
    console.log(`🔍 Crawler détecté! Génération du HTML...`);
    
    try {
      // Récupérer l'article depuis Supabase
      const { data: post, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('slug', slug)
        .eq('is_published', true)
        .single();

      if (error) {
        console.error('❌ Erreur Supabase:', error.message);
        return res.status(404).send(`
          <!DOCTYPE html>
          <html><head><title>Article introuvable</title></head>
          <body><h1>❌ Article non trouvé</h1><p>Erreur: ${error.message}</p></body>
          </html>
        `);
      }

      if (post) {
        console.log(`✅ Article trouvé: "${post.title}"`);
        console.log(`🖼️  Image: ${post.image_url}`);
        console.log(`📅 Publié: ${post.published_at}`);
        
        const html = generateOGHtml(post, SITE_URL);
        
        res.set('Content-Type', 'text/html; charset=utf-8');
        res.set('Cache-Control', 'public, max-age=3600'); // Cache 1h
        return res.send(html);
      } else {
        console.log(`⚠️  Article non trouvé: ${slug}`);
        return res.status(404).send(`
          <!DOCTYPE html>
          <html><head><title>Article introuvable</title></head>
          <body><h1>❌ Article non trouvé</h1></body>
          </html>
        `);
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
      return res.status(500).send(`
        <!DOCTYPE html>
        <html><head><title>Erreur serveur</title></head>
        <body><h1>❌ Erreur serveur</h1><p>${error.message}</p></body>
        </html>
      `);
    }
  } else {
    // Visiteur normal : rediriger vers le site principal
    console.log(`👤 Visiteur normal → Redirection vers mideessi.com`);
    return res.redirect(301, `${SITE_URL}/blog/${slug}`);
  }
});

// Toutes les autres routes
app.use((req, res) => {
  console.log(`⚠️  Route inconnue: ${req.path}`);
  res.status(404).send(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>404 - Page non trouvée</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          max-width: 600px;
          margin: 100px auto;
          padding: 40px;
          text-align: center;
        }
        h1 { color: #191970; }
        a { color: #FFD700; text-decoration: none; }
      </style>
    </head>
    <body>
      <h1>🔍 Page non trouvée</h1>
      <p>Cette route n'existe pas sur le serveur SEO MIDEESSI.</p>
      <p><a href="${SITE_URL}">← Retour au site principal</a></p>
    </body>
    </html>
  `);
});

// Démarrer le serveur
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 ========================================`);
  console.log(`🚀 Serveur MIDEESSI SEO démarré!`);
  console.log(`🚀 ========================================`);
  console.log(`📍 Port: ${PORT}`);
  console.log(`🔗 Supabase: ${SUPABASE_URL ? '✅ Connecté' : '❌ Non configuré'}`);
  console.log(`🌍 Site principal: ${SITE_URL}`);
  console.log(`🚀 ========================================\n`);
});