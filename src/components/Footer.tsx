import type { SiteContent } from '@/types'

export default function Footer({ footer }: { footer: SiteContent['footer'] }) {
  return (
    <div className="end-footer wrap">
      <div className="end-wordmark rv" aria-hidden="true"><span>{footer.bigText.replace(/\.$/, '')}<i>.</i></span></div>
      <div className="end-bottom">
        <div className="end-credit">
          <span>{footer.copyright}</span>
          <span>Built with Next.js &amp; TypeScript.</span>
        </div>
        <nav className="end-nav" aria-label="Footer">
          {footer.links.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
        </nav>
        <a href="#top" className="end-top" aria-label="Back to top">
          <span>Back to top</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </a>
      </div>
    </div>
  )
}
