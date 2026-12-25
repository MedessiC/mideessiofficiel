import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  type?: 'website' | 'article';
  keywords?: string[];
  structuredData?: Record<string, unknown>;
  article?: {
    publishedTime?: string;
    modifiedTime?: string;
    author?: string;
    section?: string;
    tags?: string[];
  };
}

const SEO = ({
  title = 'MIDEESSI — Sites web, apps & formation tech (Bénin)',
  description = 'MIDEESSI conçoit des sites web, plateformes (ESSOR) et formations tech (MICODE, guides PDF) pour créateurs et entreprises au Bénin.',
  image = '/og-image.jpg',
  type = 'website',
  keywords = [
    'MIDEESSI',
    'ESSOR',
    'MICODE',
    'création site web bénin',
    'application web cotonou',
    'formation développement web mobile',
    'guides PDF cybersécurité',
    'apprentissage pratique',
  ],
  structuredData: customStructuredData,
  article,
}: SEOProps) => {
  const location = useLocation();
  const siteUrl = 'https://mideessi.com';
  const fullUrl = `${siteUrl}${location.pathname}`;
  
  // Gestion intelligente de l'URL de l'image
  // Si l'image vient d'un hébergeur externe (Pexels, Unsplash, Imgur, etc.)
  // elle sera utilisée directement. Sinon, on ajoute le domaine du site.
  let fullImage = '';
  if (image) {
    // Si l'image est déjà une URL complète avec http:// ou https://
    // (cas des images hébergées sur Pexels, Unsplash, Imgur, etc.)
    if (image.startsWith('http://') || image.startsWith('https://')) {
      fullImage = image;
    } 
    // Si l'image commence par / (image locale sur votre serveur)
    else if (image.startsWith('/')) {
      fullImage = `${siteUrl}${image}`;
    }
    // Sinon, ajouter le domaine avec un /
    else {
      fullImage = `${siteUrl}/${image}`;
    }
  } else {
    // Image par défaut si aucune image n'est fournie
    fullImage = `${siteUrl}/og-image.jpg`;
  }

  useEffect(() => {
    const seoTitle = title.length > 60 ? title.substring(0, 57) + '...' : title;
    document.title = seoTitle;

    const metaTags = [
      { name: 'description', content: description },
      { name: 'keywords', content: keywords.join(', ') },
      { name: 'author', content: article?.author || 'MIDEESSI Team' },
      { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' },
      { name: 'googlebot', content: 'index, follow' },
      { name: 'language', content: 'fr' },
      { name: 'revisit-after', content: '5 days' },
      { name: 'rating', content: 'general' },

      // SEO local et géographique
      { name: 'geo.region', content: 'BJ' },
      { name: 'geo.placename', content: 'Cotonou, Bénin' },
      { name: 'geo.position', content: '6.391991;2.392571' },
      { name: 'ICBM', content: '6.391991, 2.392571' },

      // Open Graph (Facebook, LinkedIn, WhatsApp, Messenger, etc.)
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:type', content: type },
      { property: 'og:url', content: fullUrl },
      { property: 'og:site_name', content: 'MIDEESSI' },
      { property: 'og:locale', content: 'fr_FR' },
      { property: 'og:locale:alternate', content: 'en_US' },
      
      // IMAGES OPEN GRAPH - CRITIQUES pour Facebook, LinkedIn, WhatsApp
      { property: 'og:image', content: fullImage },
      { property: 'og:image:secure_url', content: fullImage },
      {
        property: 'og:image:type',
        content: fullImage.split('?')[0].toLowerCase().endsWith('.png')
          ? 'image/png'
          : fullImage.split('?')[0].toLowerCase().endsWith('.webp')
            ? 'image/webp'
            : 'image/jpeg',
      },
      { property: 'og:image:alt', content: title },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },

      // Twitter / X Card - Images
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:site', content: '@mideessi' },
      { name: 'twitter:creator', content: '@mideessi' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: fullImage },
      { name: 'twitter:image:alt', content: title },
      { name: 'twitter:domain', content: 'mideessi.com' },

      // Mobile
      { name: 'theme-color', content: '#191970' },
      { name: 'msapplication-TileColor', content: '#191970' },
      { name: 'format-detection', content: 'telephone=no' },

      // Sécurité
      { name: 'referrer', content: 'origin-when-cross-origin' },
      { 'http-equiv': 'Content-Type', content: 'text/html; charset=utf-8' },
      { 'http-equiv': 'X-UA-Compatible', content: 'IE=edge' },
    ];

    if (type === 'article' && article) {
      const articleMeta = [
        { property: 'article:published_time', content: article.publishedTime || new Date().toISOString() },
        { property: 'article:modified_time', content: article.modifiedTime || new Date().toISOString() },
        { property: 'article:author', content: article.author || 'MIDEESSI' },
        { property: 'article:section', content: article.section || 'Innovation' },
        { property: 'article:publisher', content: 'https://www.facebook.com/profile.php?id=61578393594703' },
      ];
      if (article.tags && article.tags.length > 0) {
        article.tags.forEach(tag => {
          articleMeta.push({ property: 'article:tag', content: tag });
        });
      }
      metaTags.push(...articleMeta);
    }

    metaTags.forEach(({ name, property, content, 'http-equiv': httpEquiv }) => {
      if (!content) return;
      const attribute = property ? 'property' : httpEquiv ? 'http-equiv' : 'name';
      const value = property || httpEquiv || name;
      let element = document.querySelector(`meta[${attribute}="${value}"]`);
      if (element) {
        element.setAttribute('content', content);
      } else {
        element = document.createElement('meta');
        element.setAttribute(attribute, value);
        element.setAttribute('content', content);
        document.head.appendChild(element);
      }
    });

    // Canonical
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', fullUrl);

    // JSON-LD Structure Data
    const structuredData =
      customStructuredData ??
      (type === 'article' && article
        ? {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: title,
            description,
            image: {
              '@type': 'ImageObject',
              url: fullImage,
              width: 1200,
              height: 630
            },
            author: {
              '@type': 'Organization',
              name: article.author || 'MIDEESSI',
              url: siteUrl,
            },
            publisher: {
              '@type': 'Organization',
              name: 'MIDEESSI',
              url: siteUrl,
              logo: { 
                '@type': 'ImageObject', 
                url: `${siteUrl}/logo.png`,
                width: 200,
                height: 200
              },
            },
            datePublished: article.publishedTime || new Date().toISOString(),
            dateModified: article.modifiedTime || new Date().toISOString(),
            mainEntityOfPage: { '@type': 'WebPage', '@id': fullUrl },
            keywords: article.tags || keywords,
          }
        : {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'MIDEESSI',
            legalName: 'MIDEESSI TECH S.A.R.L.',
            alternateName: 'MIDEESSI Web & Learn',
            url: siteUrl,
            logo: `${siteUrl}/logo.png`,
            description:
              'MIDEESSI TECH S.A.R.L. conçoit des sites web, boutiques e-commerce Mobile Money, applications sur mesure, la plateforme ESSOR et des formations tech (MICODÉ, guides PDF) à Cotonou, Bénin.',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Îlot 1953, Parcelle O, Zogbo, 9e arrondissement',
              addressLocality: 'Cotonou',
              addressCountry: 'BJ',
            },
            sameAs: [
              'https://www.instagram.com/mideessiofficiel_/',
              'https://www.facebook.com/profile.php?id=61578393594703',
              'https://g.page/r/CecvSRn1DgfsEBM/review',
            ],
            contactPoint: {
              '@type': 'ContactPoint',
              telephone: '+2290190118443',
              email: 'contact@mideessi.com',
              contactType: 'Service Client & Formations MICODÉ',
              areaServed: 'BJ',
              availableLanguage: ['French', 'English'],
            },
          });

    let scriptTag = document.querySelector('script[type="application/ld+json"]#structured-data');
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.setAttribute('type', 'application/ld+json');
      scriptTag.setAttribute('id', 'structured-data');
      document.head.appendChild(scriptTag);
    }
    scriptTag.textContent = JSON.stringify(structuredData);

    const preconnects = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
    preconnects.forEach(url => {
      if (!document.querySelector(`link[rel="preconnect"][href="${url}"]`)) {
        const link = document.createElement('link');
        link.setAttribute('rel', 'preconnect');
        link.setAttribute('href', url);
        if (url.includes('gstatic')) link.setAttribute('crossorigin', 'anonymous');
        document.head.appendChild(link);
      }
    });
  }, [title, description, image, type, keywords, customStructuredData, article, fullUrl, fullImage]);

  return null;
};

export default SEO;
