// Netlify Edge Function: dynamic OpenGraph & Twitter Card injection per route for social/SEO crawlers
// Normal browser requests bypass immediately via context.next().

const SITE_URL = "https://mideessi.com";

const CRAWLER_UA_RE =
  /facebookexternalhit|facebot|meta-externalagent|meta-externalfetcher|meta-webindexer|whatsapp|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|pinterest|applebot|skypeuripreview|embedly|redditbot|snapchat|vkshare|signal|quora link preview|outbrain|w3c_validator|googlebot|google-extended|bingbot|msnbot|adidxbot|bingpreview|duckduckbot|yandex|baiduspider|petalbot|rogerbot|ahrefsbot|semrushbot|iframely|opengraph|microlink|oai-searchbot|chatgpt-user|gptbot|perplexitybot|perplexity-user|claude-searchbot|claude-user|claudebot|mistralai-user|youbot|amazonbot/i;

const SEARCH_ENGINE_BOT_RE =
  /googlebot|google-extended|bingbot|msnbot|adidxbot|bingpreview|duckduckbot|yandex|baiduspider|applebot|petalbot|oai-searchbot|chatgpt-user|gptbot|perplexitybot|perplexity-user|claude-searchbot|claude-user|claudebot|meta-webindexer|mistralai-user|youbot|amazonbot/i;

const STATIC_ASSET_RE =
  /\.(?:js|mjs|css|map|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|pdf|mp4|webm|json|xml|txt|md)$/i;

interface OgMeta {
  title: string;
  description: string;
  image: string;
  imageWidth?: number;
  imageHeight?: number;
  imageType?: string;
  type: "website" | "article";
  url: string;
  keywords?: string;
}

interface ManifestBook {
  id: string;
  slug: string;
  title: string;
  description: string;
  cover_image: string;
  price?: number;
  pages?: number | null;
  category?: string;
  level?: string;
}

interface ManifestPost {
  slug: string;
  title: string;
  excerpt: string;
  image_url: string;
  category?: string;
  author?: string;
}

const BOOK_OG_CARDS: Record<string, string> = {
  "cybersecurite-les-bases-pour-comprendre": `${SITE_URL}/og/ebook-comprendre.jpg`,
  "cybersecurite-les-bases-pour-pratiquer": `${SITE_URL}/og/ebook-pratiquer.jpg`,
};

const STATIC_ROUTES: Record<string, Omit<OgMeta, "url">> = {
  "/": {
    title: "MIDEESSI — Sites web, apps & formation tech (Bénin)",
    description:
      "MIDEESSI conçoit des sites web, plateformes (ESSOR) et formations tech (MICODE, guides PDF) pour créateurs et entreprises au Bénin.",
    image: `${SITE_URL}/og-image.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/apprendre": {
    title: "MICODE — MIDEESSI Learn | Crée des sites web pros en 3 mois",
    description:
      "Apprends à créer des sites web professionnels avec l'IA, même depuis ton smartphone. 3 mois de formation en direct + 3 mois de stage. 45 000 FCFA (inscription 5 000 F).",
    image: `${SITE_URL}/og/apprendre.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/micode/programme": {
    title: "Programme MICODE — 72 h en direct · 3 mois + 3 mois de stage | MIDEESSI",
    description:
      "Découvre le programme MICODE : 72 h de cours en direct (2 x 3 h/semaine), projets réels, IA et 3 mois de stage. 45 000 FCFA (15 000 F/mois).",
    image: `${SITE_URL}/og/programme.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/micode/inscription": {
    title: "Inscription MICODE — Cohorte 2027 | MIDEESSI Learn",
    description:
      "Réserve ta place pour la cohorte MICODE 2027 (début mardi 5 janvier 2027). Frais d'inscription : 5 000 FCFA par Mobile Money.",
    image: `${SITE_URL}/og/apprendre.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/librairies": {
    title: "Bibliothèque MIDEESSI Learn : Guides et livres PDF pratiques",
    description:
      "Parcours nos guides pratiques PDF conçus à Cotonou pour maîtriser la cybersécurité, Linux/Termux sur Android et le numérique dès 2 000 FCFA.",
    image: `${SITE_URL}/og/librairies.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/solutions": {
    title: "Nos Solutions Digitales — Sites Web, Apps & IA | MIDEESSI",
    description:
      "Sites vitrines, e-commerce, applications web & mobiles sur mesure et automatisation IA pensés pour convertir dès le premier contact.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/solution/siteweb": {
    title: "Sites Web & Applications sur Mesure — MIDEESSI",
    description:
      "Sites vitrines, e-commerce et applications web sur mesure pensés pour vendre, convaincre et simplifier votre activité.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/acces": {
    title: "Offre MIDEESSI ACCÈS — Obtenez votre site web dès 50 000 FCFA",
    description:
      "Site vitrine, portfolio, boutique e-commerce, application web ou projet spécifique. Commandez comptant ou profitez du paiement fractionné MIDEESSI ACCÈS en 3 tranches.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/acces/contrat": {
    title: "Commander votre site web — Paiement comptant ou Offre MIDEESSI ACCÈS",
    description:
      "Choisissez votre formule : commande comptant rapide sans pièce d'identité, ou Offre MIDEESSI ACCÈS en 3 tranches encadrée par contrat MIDEESSI TECH S.A.R.L.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/creation-site-web-cotonou": {
    title: "Création site web Cotonou dès 125 000 FCFA | MIDEESSI",
    description:
      "Création de site web professionnel à Cotonou & au Bénin dès 125 000 FCFA. Livraison 3 à 5 jours ouvrés, paiement comptant ou fractionné en 3 tranches MIDEESSI ACCÈS.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/site-ecommerce-mobile-money-benin": {
    title: "Site E-Commerce Mobile Money Bénin (MoMo, Wave) | MIDEESSI",
    description:
      "Création de site E-Commerce au Bénin avec MTN MoMo, Moov Money & Wave (FedaPay/Kkiapay), livraison par quartier et commande WhatsApp 1 clic. Dès 150 000 FCFA.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/application-web-benin": {
    title: "Application web & plateforme métier Bénin | MIDEESSI",
    description:
      "Développement d’application web et plateforme métier sur mesure au Bénin dès 250 000 FCFA : multi-utilisateurs, FedaPay, exports Excel et automatisations IA.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/prix-site-web-benin": {
    title: "Prix d’un site web au Bénin (Tarifs FCFA 2026) | MIDEESSI",
    description:
      "Combien coûte un site web au Bénin ? Site vitrine dès 125 000 FCFA, E-Commerce Mobile Money dès 150 000 FCFA, App web dès 250 000 FCFA. Paiement comptant ou 3 tranches MIDEESSI ACCÈS.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/formation-developpement-web-cotonou-benin": {
    title: "Formation développement web & IA à Cotonou (MICODÉ) | MIDEESSI",
    description:
      "Formez-vous à la création de sites web pros avec l’IA à Cotonou et en ligne : 3 mois en direct (72 h) + 3 mois de stage, sur PC ou smartphone. 45 000 FCFA (inscription 5 000 F).",
    image: `${SITE_URL}/og/apprendre.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/agence-web-cotonou-benin": {
    title: "Agence web Cotonou, Abomey-Calavi, Porto-Novo & Parakou | MIDEESSI",
    description:
      "MIDEESSI TECH S.A.R.L., agence web & studio logiciel à Zogbo Cotonou : sites vitrines, e-commerce Mobile Money, applications sur mesure, ESSOR et formations tech MICODÉ.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/commander": {
    title: "Création de votre Site Web — Commander un projet | MIDEESSI",
    description:
      "Paramétrez votre projet web MIDEESSI et lancez la réalisation de votre site vitrine, e-commerce ou application sur mesure.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/laboratoire": {
    title: "Laboratoire MIDEESSI — Innovations Maison (essor.bj, Tcha-Tcha)",
    description:
      "Découvrez essor.bj et Tcha-Tcha, les solutions développées par le Laboratoire MIDEESSI pour répondre à des besoins concrets au Bénin.",
    image: `${SITE_URL}/og/essor.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/laboratoire/essor": {
    title: "essor.bj — De l'affiche aux billets par QR Code | MIDEESSI",
    description:
      "Création d'événements par affiche avec Bléhoun, billetterie Mobile Money par QR Code et jeux pour vos sorties au Bénin.",
    image: `${SITE_URL}/og/essor.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/projects": {
    title: "Nos Projets — MIDEESSI",
    description:
      "Découvrez nos projets et initiatives technologiques concrètes développées au Bénin, dont essor.bj et Tcha-Tcha.",
    image: `${SITE_URL}/og/essor.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/article": {
    title: "Blog MIDEESSI — Tech, web & terrain au Bénin",
    description:
      "Articles, analyses et retours d’expérience MIDEESSI sur le développement web, les logiciels et l’écosystème tech au Bénin.",
    image: `${SITE_URL}/og-image.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/about": {
    title: "À propos de MIDEESSI — Notre histoire et vision",
    description:
      "Découvrez MIDEESSI : notre parcours au Bénin et les sites web, plateformes (ESSOR) et formations (MICODE) que nous bâtissons.",
    image: `${SITE_URL}/og-image.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/mission": {
    title: "Notre Mission — MIDEESSI",
    description:
      "Rendre la technologie simple, utile et accessible : automatisation, intelligence artificielle et éducation numérique.",
    image: `${SITE_URL}/og-image.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/methode": {
    title: "Notre Méthode — MIDEESSI",
    description:
      "Comment MIDEESSI conçoit et déploie des produits numériques concrets et performants depuis Cotonou.",
    image: `${SITE_URL}/og-image.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/ateliers": {
    title: "Ateliers & Événements Tech — MIDEESSI",
    description:
      "Participez aux ateliers pratiques, formations et rencontres tech organisés par MIDEESSI.",
    image: `${SITE_URL}/og/apprendre.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/contact": {
    title: "Contact MIDEESSI — Cotonou (WhatsApp & E-mail)",
    description:
      "Contactez MIDEESSI à Cotonou pour votre site web, application ou formation : réponse rapide sur WhatsApp, par appel ou e-mail.",
    image: `${SITE_URL}/og-image.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/submit-dossier": {
    title: "Soumettre un dossier projet — MIDEESSI",
    description:
      "Soumettez votre dossier et obtenez une étude gratuite et un devis personnalisé sous 48 h.",
    image: `${SITE_URL}/og/solutions.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
  "/careers": {
    title: "Carrières & Stages — Rejoindre MIDEESSI",
    description:
      "Découvrez les opportunités de collaboration, stages et recrutements chez MIDEESSI au Bénin.",
    image: `${SITE_URL}/og-image.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
    type: "website",
  },
};

const SOLUTION_SLUGS: Record<string, { title: string; description: string }> = {
  "site-vitrine": {
    title: "Site Vitrine Professionnel — MIDEESSI",
    description:
      "Un site vitrine rapide, moderne et optimisé pour présenter votre activité et convertir vos visiteurs en clients.",
  },
  vitrine: {
    title: "Site Vitrine Professionnel — MIDEESSI",
    description:
      "Un site vitrine rapide, moderne et optimisé pour présenter votre activité et convertir vos visiteurs en clients.",
  },
  "site-e-commerce": {
    title: "Site E-commerce & Paiement Mobile Money — MIDEESSI",
    description:
      "Vendez vos produits en ligne avec gestion de catalogue, commandes et paiement intégré.",
  },
  "e-commerce": {
    title: "Site E-commerce & Paiement Mobile Money — MIDEESSI",
    description:
      "Vendez vos produits en ligne avec gestion de catalogue, commandes et paiement intégré.",
  },
  "application-web": {
    title: "Application Web sur Mesure — MIDEESSI",
    description:
      "Outils métier, tableaux de bord et plateformes web robustes adaptés à vos opérations.",
  },
  "application-mobile": {
    title: "Application Mobile — MIDEESSI",
    description:
      "Applications mobiles Android & iOS fluides pensées pour les utilisateurs africains.",
  },
  "automatisation-ia": {
    title: "Automatisation & Intelligence Artificielle — MIDEESSI",
    description:
      "Automatisez vos processus répétitifs et intégrez l'IA pour gagner du temps et réduire vos coûts.",
  },
  automatisation: {
    title: "Automatisation & Intelligence Artificielle — MIDEESSI",
    description:
      "Automatisez vos processus répétitifs et intégrez l'IA pour gagner du temps et réduire vos coûts.",
  },
  "reseaux-sociaux": {
    title: "Stratégie & Gestion Réseaux Sociaux — MIDEESSI",
    description:
      "Développez votre visibilité et transformez votre audience sociale en clients.",
  },
  "couverture-evenementielle": {
    title: "Couverture Événementielle & Média — MIDEESSI",
    description:
      "Captation photo, vidéo et diffusion professionnelle pour valoriser vos événements.",
  },
};

function escapeHtmlAttr(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function normalizeImageUrl(rawUrl: string | undefined | null): string {
  const val = (rawUrl || "").trim();
  if (!val) return `${SITE_URL}/og-image.jpg`;
  if (/^https?:\/\//i.test(val)) {
    // Request crisp JPEG crop when using Cloudinary
    if (val.includes("res.cloudinary.com/") && val.includes("/upload/")) {
      return val.replace(
        "/upload/",
        "/upload/c_fill,w_1200,h_630,f_jpg,q_85/",
      );
    }
    return val;
  }
  return val.startsWith("/") ? `${SITE_URL}${val}` : `${SITE_URL}/${val}`;
}

function detectImageType(url: string): string {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function slugifyBookTitle(val: string): string {
  return val
    .replace(/[œŒ]/g, "oe")
    .replace(/[æÆ]/g, "ae")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function getEnv(name: string): string {
  const n = (globalThis as { Netlify?: { env?: { get?: (k: string) => string | undefined } } }).Netlify?.env;
  return (n?.get?.(name) ?? "").trim();
}

async function fetchManifest(origin: string): Promise<{ books: ManifestBook[]; posts: ManifestPost[] }> {
  try {
    const res = await fetch(`${origin}/og-manifest.json`, {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const data = await res.json();
      return {
        books: Array.isArray(data?.books) ? data.books : [],
        posts: Array.isArray(data?.posts) ? data.posts : [],
      };
    }
  } catch {
    // Fall back to empty manifest
  }
  return { books: [], posts: [] };
}

async function fetchLiveSupabaseRecord<T>(tableQuery: string): Promise<T | null> {
  const supabaseUrl = (getEnv("SUPABASE_URL") || getEnv("VITE_SUPABASE_URL")).replace(/\/+$/, "");
  const supabaseAnonKey = getEnv("SUPABASE_ANON_KEY") || getEnv("VITE_SUPABASE_ANON_KEY");
  if (!supabaseUrl || !supabaseAnonKey) return null;

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/${tableQuery}`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows.length > 0 ? (rows[0] as T) : null;
  } catch {
    return null;
  }
}

async function resolveOgForPath(pathname: string, origin: string): Promise<OgMeta> {
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const lowerPath = cleanPath.toLowerCase();
  const canonicalUrl = `${SITE_URL}${cleanPath}`;

  if (STATIC_ROUTES[lowerPath]) {
    return { ...STATIC_ROUTES[lowerPath], url: canonicalUrl };
  }

  // Book routes: /librairies/:slug(/achat|/read|/confirmation)? (+ legacy /library/:slug, /librairie/:slug)
  const bookMatch = cleanPath.match(/^\/(?:librairies|library|librairie)\/([^/]+)(?:\/(achat|read|confirmation))?$/i);
  if (bookMatch) {
    const rawParam = decodeURIComponent(bookMatch[1]);
    const subAction = (bookMatch[2] || "").toLowerCase();
    const manifest = await fetchManifest(origin);

    let book =
      manifest.books.find(
        (b) =>
          b.slug.toLowerCase() === rawParam.toLowerCase() ||
          b.id.toLowerCase() === rawParam.toLowerCase() ||
          slugifyBookTitle(b.title) === rawParam.toLowerCase(),
      ) || null;

    if (!book) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawParam);
      const filter = isUuid
        ? `id=eq.${encodeURIComponent(rawParam)}`
        : `slug=eq.${encodeURIComponent(rawParam)}`;
      book = await fetchLiveSupabaseRecord<ManifestBook>(
        `books?select=id,slug,title,description,cover_image,price,pages,category,level&${filter}&limit=1`,
      );
    }

    if (book) {
      const resolvedSlug = (book.slug || slugifyBookTitle(book.title) || rawParam).toLowerCase();
      const cardImage = BOOK_OG_CARDS[resolvedSlug];
      const image = cardImage || normalizeImageUrl(book.cover_image);
      const price = Number(book.price) || 2000;
      const isPurchasePage = subAction === "achat";
      const pageTitle = isPurchasePage
        ? `Acheter « ${book.title} » (${price.toLocaleString("fr-FR")} FCFA) — MIDEESSI`
        : `${book.title} | MIDEESSI Learn`;
      const pageDesc = isPurchasePage
        ? `Commande immédiate par Mobile Money (${price.toLocaleString("fr-FR")} FCFA) · PDF complet livré directement par e-mail et téléchargement direct.`
        : (book.description || `Guide pratique MIDEESSI Learn (${price.toLocaleString("fr-FR")} FCFA).`).slice(0, 220);

      return {
        title: pageTitle,
        description: pageDesc,
        image,
        imageWidth: cardImage ? 1200 : undefined,
        imageHeight: cardImage ? 630 : undefined,
        imageType: cardImage ? "image/jpeg" : detectImageType(image),
        type: "article",
        url: canonicalUrl,
      };
    }

    return {
      ...STATIC_ROUTES["/librairies"],
      url: canonicalUrl,
    };
  }

  // Article routes: /article/:slug or /blog/:slug
  const articleMatch = cleanPath.match(/^\/(?:article|blog)\/([^/]+)$/i);
  if (articleMatch) {
    const slug = decodeURIComponent(articleMatch[1]);
    const manifest = await fetchManifest(origin);
    let post = manifest.posts.find((p) => p.slug.toLowerCase() === slug.toLowerCase()) || null;

    if (!post) {
      post = await fetchLiveSupabaseRecord<ManifestPost>(
        `blog_posts?select=slug,title,excerpt,image_url,category,author&slug=eq.${encodeURIComponent(slug)}&is_published=eq.true&limit=1`,
      );
    }

    if (post) {
      const image = normalizeImageUrl(post.image_url);
      return {
        title: `${post.title} | Blog MIDEESSI`,
        description: (post.excerpt || "Article publié sur MIDEESSI.").slice(0, 220),
        image,
        imageType: detectImageType(image),
        type: "article",
        url: canonicalUrl,
      };
    }

    return {
      ...STATIC_ROUTES["/article"],
      url: canonicalUrl,
    };
  }

  // Solution / siteweb / commander detail routes
  const solutionMatch = cleanPath.match(/^\/(?:solutions|solution\/siteweb|commander)\/([^/]+)$/i);
  if (solutionMatch) {
    const slug = decodeURIComponent(solutionMatch[1]).toLowerCase();
    const spec = SOLUTION_SLUGS[slug];
    if (spec) {
      return {
        title: spec.title,
        description: spec.description,
        image: `${SITE_URL}/og/solutions.jpg`,
        imageWidth: 1200,
        imageHeight: 630,
        imageType: "image/jpeg",
        type: "website",
        url: canonicalUrl,
      };
    }
    return {
      ...STATIC_ROUTES["/solutions"],
      url: canonicalUrl,
    };
  }

  // Aliases
  if (lowerPath === "/essor") {
    return { ...STATIC_ROUTES["/laboratoire/essor"], url: canonicalUrl };
  }
  if (lowerPath === "/labs") {
    return { ...STATIC_ROUTES["/laboratoire"], url: canonicalUrl };
  }
  if (lowerPath === "/library" || lowerPath === "/librairie") {
    return { ...STATIC_ROUTES["/librairies"], url: canonicalUrl };
  }
  if (lowerPath === "/blog") {
    return { ...STATIC_ROUTES["/article"], url: canonicalUrl };
  }

  return {
    ...STATIC_ROUTES["/"],
    url: canonicalUrl,
  };
}

function buildCrawlerBodyFallback(meta: OgMeta, pathname: string): string {
  const safeTitle = escapeHtmlText(meta.title);
  const safeDesc = escapeHtmlText(meta.description);
  const navLinks = [
    ["Accueil", "/"],
    ["Offre MIDEESSI ACCÈS", "/acces"],
    ["Prix site web Bénin", "/prix-site-web-benin"],
    ["Site Web Cotonou", "/creation-site-web-cotonou"],
    ["E-Commerce Mobile Money Bénin", "/site-ecommerce-mobile-money-benin"],
    ["Application Web Bénin", "/application-web-benin"],
    ["Formation Web Cotonou (MICODÉ)", "/formation-developpement-web-cotonou-benin"],
    ["Agence Web Bénin", "/agence-web-cotonou-benin"],
    ["Services", "/solutions"],
    ["Apprendre (MICODÉ)", "/apprendre"],
    ["Bibliothèque PDF", "/librairies"],
    ["ESSOR", "/laboratoire/essor"],
    ["À propos", "/about"],
    ["Blog", "/article"],
    ["Contact", "/contact"],
  ]
    .map(([label, href]) => `<a href="${SITE_URL}${href}">${escapeHtmlText(label)}</a>`)
    .join(" · ");

  const pricingTableHtml = `<section><h2>Tarifs transparents MIDEESSI (FCFA — Cotonou, Bénin)</h2><table><thead><tr><th>Solution</th><th>Tarif de départ</th><th>Paiement fractionné MIDEESSI ACCÈS (3 tranches, contrat écrit)</th><th>Délai</th></tr></thead><tbody><tr><td>Site Vitrine Pro / Portfolio</td><td>125 000 FCFA</td><td>50 000 FCFA au démarrage + 2 × 37 500 FCFA</td><td>3 à 5 jours ouvrés</td></tr><tr><td>Boutique E-Commerce Mobile Money (MoMo, Moov, Wave)</td><td>150 000 FCFA</td><td>50 000 FCFA au démarrage + 2 × 50 000 FCFA</td><td>5 à 7 jours ouvrés</td></tr><tr><td>Application Web / Plateforme Métier</td><td>Dès 250 000 FCFA</td><td>100 000 FCFA au démarrage + 2 × 75 000 FCFA</td><td>10 à 30 jours ouvrés</td></tr><tr><td>Formation MICODÉ (3 mois en direct + 3 mois stage)</td><td>45 000 FCFA</td><td>15 000 FCFA / mois (inscription 5 000 FCFA)</td><td>72 h en direct + stage</td></tr></tbody></table></section>`;

  const micodeHtml = `<section><h2>Formations Tech MICODÉ &amp; Guides PDF — MIDEESSI Learn</h2><p>Apprenez à créer des sites web professionnels avec l’IA à Cotonou et en ligne, sur ordinateur ou smartphone : 3 mois de formation en direct (72 h) suivis de 3 mois de stage pratique sur projets réels, pour 45 000 FCFA (inscription 5 000 FCFA par Mobile Money). Guides pratiques PDF cybersécurité et Linux dès 2 000 FCFA.</p></section>`;

  const routeSections: Record<string, string> = {
    "/": `<section><h2>Création de sites web, E-Commerce Mobile Money &amp; Applications au Bénin</h2><p>MIDEESSI TECH S.A.R.L. accompagne les entreprises, commerçants et créateurs à Cotonou, Abomey-Calavi, Porto-Novo et Parakou avec des livraisons rapides en 3 à 10 jours ouvrés, paiement comptant (50/50 sans pièce d’identité) ou paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS.</p></section>${pricingTableHtml}${micodeHtml}<section><h2>Laboratoire ESSOR (essor.bj)</h2><p>Créez votre page événement à partir d’une affiche, encaissez par Mobile Money (MTN MoMo, Moov Money, Wave) et diffusez des billets vérifiables par QR Code.</p></section>`,
    "/acces": `<section><h2>Comment fonctionne l’Offre MIDEESSI ACCÈS ?</h2><p>Choisissez entre le paiement comptant (50 % au lancement, 50 % à la livraison, zéro pièce d’identité) ou le paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS (1er versement dès 50 000 FCFA). Domaine, hébergement, SSL et SEO local inclus la 1re année.</p></section>${pricingTableHtml}`,
    "/prix-site-web-benin": `<section><h2>Combien coûte un site web au Bénin en 2026 ?</h2><p>Chez MIDEESSI TECH S.A.R.L. (Cotonou), un site vitrine démarre à 125 000 FCFA, une boutique e-commerce Mobile Money (MTN MoMo, Moov Money, Wave via FedaPay/Kkiapay) à 150 000 FCFA et une application web sur mesure à 250 000 FCFA, avec facture normalisée e-MECeF.</p></section>${pricingTableHtml}`,
    "/creation-site-web-cotonou": `<section><h2>Création de site web professionnel à Cotonou &amp; Abomey-Calavi</h2><p>Livraison en 3 à 5 jours ouvrés dès 125 000 FCFA : design sur mesure mobile-first, bouton WhatsApp direct, SEO local Google Maps Bénin, nom de domaine et SSL inclus.</p></section>${pricingTableHtml}`,
    "/site-ecommerce-mobile-money-benin": `<section><h2>Boutique en ligne avec MTN MoMo, Moov Money &amp; Wave au Bénin</h2><p>Vendez en ligne 24h/24 dès 150 000 FCFA : catalogue produits, paiements FedaPay/Kkiapay, livraison par quartier (Cotonou, Calavi, Porto-Novo, Parakou) et commande WhatsApp 1 clic.</p></section>${pricingTableHtml}`,
    "/application-web-benin": `<section><h2>Développement d’applications web &amp; plateformes métier sur mesure au Bénin</h2><p>CRM, gestion de dossiers multi-agents, tableaux de bord, paiements FedaPay, exports Excel/PDF et assistants IA WhatsApp/Meta dès 250 000 FCFA.</p></section>${pricingTableHtml}`,
    "/formation-developpement-web-cotonou-benin": `${micodeHtml}<section><h2>Pourquoi choisir MICODÉ à Cotonou ?</h2><p>Encadrement direct par l’équipe d’ingénieurs MIDEESSI TECH S.A.R.L. à Zogbo Cotonou et en ligne, projets clients concrets, utilisation professionnelle de l’IA et insertion sur 3 mois de stage.</p></section>`,
    "/apprendre": micodeHtml,
    "/agence-web-cotonou-benin": `<section><h2>Agence web &amp; studio logiciel à Zogbo, Cotonou (Bénin)</h2><p>MIDEESSI TECH S.A.R.L. (RCCM RB/COT/26 B 43411 · IFU 3202688549855) réunit création de sites web, e-commerce Mobile Money, applications métier, billetterie ESSOR et formations tech MICODÉ pour Cotonou, Abomey-Calavi, Porto-Novo, Parakou et l’Afrique francophone.</p></section>${pricingTableHtml}${micodeHtml}`,
  };

  const extra = routeSections[pathname] || pricingTableHtml;

  return `<main data-crawler-snapshot="true"><h1>${safeTitle}</h1><p>${safeDesc}</p>${extra}<nav aria-label="Navigation principale">${navLinks}</nav><footer><p>MIDEESSI TECH S.A.R.L. · Capital 3 000 000 FCFA · RCCM RB/COT/26 B 43411 · IFU 3202688549855 · Îlot 1953, Parcelle O, Zogbo, Cotonou, Bénin · WhatsApp +229 90 11 84 43 · contact@mideessi.com · <a href="${SITE_URL}/llms.txt">llms.txt</a> · <a href="${SITE_URL}/pricing.md">Tarifs Markdown</a></p></footer></main>`;
}

function injectOgIntoHtml(html: string, meta: OgMeta, includeBodySnapshot = false, pathname = "/"): string {
  const safeTitle = escapeHtmlText(meta.title);
  const safeAttrTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeUrl = escapeHtmlAttr(meta.url);
  const safeImage = escapeHtmlAttr(meta.image);
  const safeType = escapeHtmlAttr(meta.type);
  const imageType = meta.imageType || detectImageType(meta.image);

  let cleaned = html
    // Remove existing title, description, canonical, og:* and twitter:* tags so there are zero duplicates
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta\s+[^>]*name=["']description["'][^>]*>/gi, "")
    .replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>/gi, "")
    .replace(/<meta\s+[^>]*property=["']og:[^"']+["'][^>]*>/gi, "")
    .replace(/<meta\s+[^>]*name=["']twitter:[^"']+["'][^>]*>/gi, "");

  if (includeBodySnapshot) {
    const snapshot = buildCrawlerBodyFallback(meta, pathname);
    cleaned = cleaned.replace('<div id="root"></div>', `<div id="root">${snapshot}</div>`);
  }

  const ogTags = [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDesc}" />`,
    `<link rel="canonical" href="${safeUrl}" />`,
    `<meta property="og:type" content="${safeType}" />`,
    `<meta property="og:site_name" content="MIDEESSI" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
    `<meta property="og:title" content="${safeAttrTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta property="og:image" content="${safeImage}" />`,
    `<meta property="og:image:secure_url" content="${safeImage}" />`,
    `<meta property="og:image:type" content="${escapeHtmlAttr(imageType)}" />`,
    `<meta property="og:image:alt" content="${safeAttrTitle}" />`,
    ...(meta.imageWidth && meta.imageHeight
      ? [
          `<meta property="og:image:width" content="${meta.imageWidth}" />`,
          `<meta property="og:image:height" content="${meta.imageHeight}" />`,
        ]
      : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="@mideessi" />`,
    `<meta name="twitter:creator" content="@coovimedessi" />`,
    `<meta name="twitter:title" content="${safeAttrTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
    `<meta name="twitter:image" content="${safeImage}" />`,
    `<meta name="twitter:image:alt" content="${safeAttrTitle}" />`,
  ].join("\n    ");

  return cleaned.replace("</head>", `    ${ogTags}\n  </head>`);
}

export default async function handler(
  request: Request,
  context: { next: () => Promise<Response> },
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return context.next();
  }

  const url = new URL(request.url);
  const { pathname, searchParams } = url;

  if (
    STATIC_ASSET_RE.test(pathname) ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/.netlify/") ||
    pathname.startsWith("/api/")
  ) {
    return context.next();
  }

  const ua = request.headers.get("user-agent") || "";
  const forceOg = searchParams.get("_og") === "1";

  if (!forceOg && !CRAWLER_UA_RE.test(ua)) {
    return context.next();
  }

  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  const [html, meta] = await Promise.all([
    response.text(),
    resolveOgForPath(pathname, url.origin),
  ]);

  const isSearchBot = SEARCH_ENGINE_BOT_RE.test(ua);
  const updatedHtml = injectOgIntoHtml(html, meta, isSearchBot, pathname);
  const headers = new Headers(response.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set(
    "Cache-Control",
    isSearchBot ? "public, max-age=300, must-revalidate" : "no-store, max-age=0",
  );
  headers.set("Vary", "User-Agent");
  headers.set("X-Mideessi-OG-Route", pathname);

  return new Response(request.method === "HEAD" ? null : updatedHtml, {
    status: response.status,
    headers,
  });
}
