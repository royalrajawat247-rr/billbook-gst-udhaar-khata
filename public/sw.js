// Service Worker for BillBook: GST & Udhaar Khata
const CACHE_NAME = 'billbook-app-v4';
const IMAGE_CACHE_NAME = 'billbook-images-v4';
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|svg|ico)(\?.*)?$/i;

const APP_PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/manifest.json',
];

// Automatically replaced at build time by vite.config.ts with every built
// .png, .jpg, .jpeg, .webp, and .svg asset in dist/, dist/assets/, and dist/icons/.
const IMAGE_PRECACHE_URLS = [
  '/apple-touch-icon.png',
  '/favicon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/splash-emblem.png',
  '/icons/app_astrovani.png',
  '/icons/app_digital_seva.png',
  '/icons/app_jobready.png',
  '/icons/app_musiamp.png',
  '/icons/app_purepdf.png',
  '/icons/app_quicktools.png',
  '/icons/app_royal_ludo.png',
  '/icons/app_royal_vault.png',
  '/icons/app_rr_hub.png',
  '/icons/app_stylish_fonts.png',
  '/icons/brand_ledger.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/mail_support.png',
  '/icons/nav_bills.png',
  '/icons/nav_khata.png',
  '/icons/nav_settings.png',
  '/icons/nav_tools.png',
  '/icons/nav_voice.png',
  '/icons/pro_backup.png',
  '/icons/pro_gst_bills.png',
  '/icons/pro_khata.png',
  '/icons/pro_upi_qr.png',
  '/icons/pro_voice.png',
  '/icons/set_haptic.png',
  '/icons/set_json.png',
  '/icons/set_language.png',
  '/icons/set_pwa.png',
  '/icons/set_share.png',
  '/icons/social_instagram.png',
  '/icons/social_telegram.png',
  '/icons/social_whatsapp.png',
];

async function precacheUrls(cacheName, urls) {
  const cache = await caches.open(cacheName);
  await Promise.allSettled(
    urls.map(async (url) => {
      try {
        const response = await fetch(url, {cache: 'no-cache'});
        if (response && response.ok) {
          await cache.put(url, response);
        }
      } catch {
        // Ignore individual failures so remaining assets still cache cleanly offline.
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      precacheUrls(CACHE_NAME, APP_PRECACHE_URLS),
      precacheUrls(IMAGE_CACHE_NAME, IMAGE_PRECACHE_URLS),
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== IMAGE_CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

const AD_HOST_RE =
  /(^|\.)(bauval\.org|adsterra\.com|highperformanceformat\.com|effectivegatecpm\.com|profitablecpmrate\.com|doubleclick\.net|googlesyndication\.com|googleadservices\.com)$/i;

function isImageRequest(request, url) {
  return request.destination === 'image' || IMAGE_EXT_RE.test(url.pathname);
}

function isExternalAdRequest(url) {
  return AD_HOST_RE.test(url.hostname);
}

self.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // NetworkOnly bypass for external ad requests (including bauval.org) so ads are never served from or blocked by offline cache.
  if (isExternalAdRequest(url)) {
    event.respondWith(fetch(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (isImageRequest(request, url)) {
    // Strict Cache-First strategy for all images so icons appear instantaneously and stay available offline.
    event.respondWith(
      caches.open(IMAGE_CACHE_NAME).then(async (cache) => {
        const cached =
          (await cache.match(request)) || (await caches.match(request));
        if (cached) return cached;

        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          return (await cache.match(url.pathname)) || Response.error();
        }
      })
    );
    return;
  }

  // Network-First strategy for app shell and scripts with offline cache fallback.
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return caches.match('/index.html');
        }
        return Response.error();
      })
  );
});
