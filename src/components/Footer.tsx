import type { SiteContent } from '@/types'
import CopyButton from './CopyButton'

export default function Footer({ footer, contact }: { footer: SiteContent['footer']; contact: SiteContent['contact'] }) {
  return (
    <div className="end-footer wrap">
      <div className="end-signature" aria-hidden="true">
        <span className="end-signature-text">{footer.bigText}</span>
      </div>
      <div className="end-bottom">
        <div className="end-credit">
          <p>{footer.copyright}. All rights reserved.</p>
          <p>Built with Next.js &amp; TypeScript.</p>
        </div>
        <div className="end-reach">
          <div className="end-mail"><a href={`mailto:${contact.email}`}>{contact.email}</a><CopyButton text={contact.email} /></div>
          <a className="end-phone" href={`tel:${contact.phone}`}>{contact.phoneDisplay}</a>
          <nav className="end-social" aria-label="Social profiles">
            <a href={contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗</span></a>
            <a href={contact.github} target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
          </nav>
        </div>
        <a href="#top" className="end-top" aria-label="Back to top">Back to top <span aria-hidden="true">↑</span></a>
      </div>
    </div>
  )
}
