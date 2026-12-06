import type { Metadata, Viewport } from 'next'
import './globals.css'
import { getSite, getTheme } from '@/lib/content'
import { themeToCss } from '@/lib/theme'

const FONTS =
  'https://fonts.googleapis.com/css2?family=Unbounded:wght@600;800&family=Space+Grotesk:wght@400;500;700&family=Caveat:wght@600&family=Outfit:wght@500..800&family=Playfair+Display:ital,wght@1,400;1,500&family=Space+Mono:wght@400;700&display=swap'

// A plain homepage reload should start at the same position as a fresh visit.
 // Keep hash links and back/forward navigation under native browser control.
const RESET_HOME_RELOAD = `(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  if (!nav || nav.type !== 'reload' || location.pathname !== '/' || location.hash) return;
  const previous = history.scrollRestoration;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let active = true;
  let frame = 0;
  const inputs = ['pointerdown', 'touchstart', 'wheel', 'keydown'];
  const reset = () => { if (active) window.scrollTo({top:0,left:0,behavior:'instant'}); };
  const release = () => {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame);
    if ('scrollRestoration' in history) history.scrollRestoration = previous;
    for (const event of inputs) window.removeEventListener(event, release, true);
    window.removeEventListener('pageshow', onShow);
    window.removeEventListener('pagehide', release);
  };
  const onShow = () => {
    if (!active) return;
    reset();
    frame = requestAnimationFrame(() => {
      reset();
      frame = requestAnimationFrame(() => { reset(); release(); });
    });
  };
  for (const event of inputs) window.addEventListener(event, release, {capture:true,passive:true});
  window.addEventListener('pageshow', onShow, {once:true});
  window.addEventListener('pagehide', release, {once:true});
  reset();
})();`

export function generateMetadata(): Metadata {
  const { meta } = getSite()
  const icon = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${meta.favicon}</text></svg>`
  return {
    title: meta.title,
    description: meta.description,
    icons: { icon: `data:image/svg+xml,${encodeURIComponent(icon)}` },
    openGraph: { title: meta.title, description: meta.description, type: 'website' },
  }
}

export function generateViewport(): Viewport {
  return { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: getSite().meta.themeColor }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const site = getSite()
  const themeCss = themeToCss(getTheme(), site.brand.photo)
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
        <style id="theme-vars" dangerouslySetInnerHTML={{ __html: themeCss }} />
        <style>{'.hero{overflow-anchor:none}html:has(.pre){overflow-anchor:none}'}</style>
        <script dangerouslySetInnerHTML={{ __html: RESET_HOME_RELOAD }} />
        <noscript>
          <style>{`.pre{display:none}.wd>span,.hr,.ch{transform:none;opacity:1}.drop{transform:none}.hero .ph{opacity:1}`}</style>
        </noscript>
      </head>
      <body>
        {/* Shared 4-point sparkle used by the decorative stars */}
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          <symbol id="sp" viewBox="0 0 100 100">
            <path d="M50 0C53 36 64 47 100 50C64 53 53 64 50 100C47 64 36 53 0 50C36 47 47 36 50 0Z" />
          </symbol>
        </svg>
        {children}
      </body>
    </html>
  )
}
