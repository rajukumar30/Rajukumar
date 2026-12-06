import type { SiteContent } from '@/types'

export default function Footer({ footer, brand }: { footer: SiteContent['footer']; brand: string }) {
  return (
    <footer>
      <div className="wrap fg">
        <div>
          <a href="#top" className="logo">
            {brand}
            <i />
          </a>
          <p>{footer.tagline}</p>
        </div>
        <nav className="fl" aria-label="Footer">
          {footer.links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <a href="#top" className="up" aria-label="Back to top">
          ↑
        </a>
      </div>
      <div className="big" aria-hidden="true">
        {footer.bigText}
      </div>
      <div className="cr">{footer.copyright}</div>
    </footer>
  )
}
