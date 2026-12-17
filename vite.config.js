import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { POSTS } from './src/data/blog-data.js';

/**
 * The site is a single-page app served from a static host. A visitor landing
 * directly on /about-us asks the host for a file that does not exist, so the
 * host has to answer with the app shell instead of a 404 page. GitHub Pages
 * does that by serving `404.html`, so the build leaves a copy of the shell
 * under that name. Netlify/Vercel/nginx use their own rewrite rules and ignore
 * the extra file.
 */
function spaFallback() {
  return {
    name: 'gf-spa-fallback',
    apply: 'build',
    closeBundle() {
      const out = resolve(__dirname, 'dist');
      copyFileSync(resolve(out, 'index.html'), resolve(out, '404.html'));
    }
  };
}

/**
 * Writes dist/sitemap.xml from the route list below plus every blog post, so a
 * new post is in the sitemap on the next build with nothing to remember.
 * /admin and the legacy redirect URLs are left out on purpose.
 */
const SITE = 'https://gratitudefarms.co.in';
const PAGES = [
  '/', '/about-us', '/our-team', '/services',
  '/services/managed-farmland', '/services/soil-fertility',
  '/services/farmland-design', '/services/farmland-operate',
  '/farmland-development', '/nakshatra-vanam', '/corporate-esg',
  '/sainya-krishi', '/medicinal-plants-trees', '/vriksh-ayurveda',
  '/blog', '/contact', '/privacy-policy', '/terms'
];

function sitemap() {
  return {
    name: 'gf-sitemap',
    apply: 'build',
    closeBundle() {
      const urls = [
        ...PAGES.map((path) => ({ path })),
        ...POSTS.map((p) => ({ path: `/blog/${p.slug}`, lastmod: p.date }))
      ];
      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map(
          ({ path, lastmod }) =>
            `  <url><loc>${SITE}${path === '/' ? '/' : path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
        ),
        '</urlset>',
        ''
      ].join('\n');
      writeFileSync(resolve(__dirname, 'dist', 'sitemap.xml'), xml);
    }
  };
}

/**
 * GitHub Pages cannot send response headers, so the Content-Security-Policy
 * travels as a <meta> tag in the built page. It limits scripts to this site's
 * own files — an injected <script> or a script from another origin will not
 * run — and names the only third parties the site uses: Google Fonts, the
 * YouTube embed on Home, the Google Maps embed on Contact, and the Apps
 * Script endpoint the forms post to, and Google Analytics (GA4).
 *
 * It is added at build time only: the dev server injects inline scripts for
 * hot reloading, which this policy would block.
 *
 * If you add a third party — a form endpoint, analytics, another embed — add
 * its origin here, or the browser will silently refuse it.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://www.google-analytics.com https://*.google-analytics.com https://*.googletagmanager.com",
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://maps.google.com https://www.google.com",
  "connect-src 'self' https://script.google.com https://script.googleusercontent.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests'
].join('; ');

function contentSecurityPolicy() {
  return {
    name: 'gf-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="utf-8">',
        `<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">`
      );
    }
  };
}

export default defineConfig({
  plugins: [react(), spaFallback(), contentSecurityPolicy(), sitemap()],
  server: { port: 8899 },
  preview: { port: 8899 },
  build: { outDir: 'dist', assetsDir: 'build' }
});
