// Envoi instantané des URLs canoniques MIDEESSI vers IndexNow (Bing, Copilot, ChatGPT Search, DuckDuckGo, Yandex)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HOST = 'mideessi.com';
const KEY = 'mideessi2026indexnow8472a9c4f1e3';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const sitemapPath = path.join(__dirname, '../public/sitemap.xml');
const xml = fs.readFileSync(sitemapPath, 'utf-8');
const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1].trim()).filter(Boolean);

// Ajouter les fichiers machine-readable clés
const extraUrls = [
  `https://${HOST}/llms.txt`,
  `https://${HOST}/pricing.md`,
];
const urlList = Array.from(new Set([...urls, ...extraUrls]));

const payload = {
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList,
};

const res = await fetch('https://api.indexnow.org/IndexNow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

console.log(`IndexNow status: ${res.status} (${urlList.length} URLs soumises)`);
if (!res.ok) {
  console.error(await res.text());
  process.exit(1);
}
