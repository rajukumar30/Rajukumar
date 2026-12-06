import type { Metadata, Viewport } from 'next'
import './globals.css'
import { getSite, getTheme } from '@/lib/content'
import { themeToCss } from '@/lib/theme'

const FONTS =
  'https://fonts.googleapis.com/css2?family=Unbounded:wght@600;800&family=Space+Grotesk:wght@400;500;700&family=Caveat:wght@600&family=Outfit:wght@500..800&family=Playfair+Display:ital,wght@1,400;1,500&family=Space+Mono:wght@400;700&display=swap'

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
