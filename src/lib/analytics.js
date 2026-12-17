import { GA_MEASUREMENT_ID } from '../data/site-config.js';

// GA4 for a single-page app. The site's CSP forbids inline scripts, so instead
// of Google's usual inline snippet this loads gtag.js as an external file and
// sets up the dataLayer here. A route change is not a page load, so page views
// are sent by hand from <Analytics /> in App.jsx (automatic ones are disabled).

let started = false;

function start() {
  if (started || !GA_MEASUREMENT_ID || typeof document === 'undefined') return false;
  started = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false });

  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
  document.head.appendChild(s);
  return true;
}

export function trackPageView(path) {
  // The admin console is internal; keep it out of the numbers.
  if (path.startsWith('/admin')) return;
  if (!start() && !started) return;
  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title
  });
}
