import type { SiteContent } from '@/types'

export default function Contact({ contact, links }: { contact: SiteContent['contact']; links: SiteContent['footer']['links'] }) {
  return (
    <section className="end-contact wrap" id="contact" aria-label="Contact information">
      <div className="end-overview">
        <div className="end-group">
          <h2 className="end-label">Explore</h2>
          <nav className="end-explore" aria-label="Footer navigation">
            {links.map((link) => <a key={link.href} className="end-link" href={link.href}>{link.label}</a>)}
          </nav>
        </div>
        <div className="end-group">
          <h2 className="end-label">Status</h2>
          <p className="end-available"><span aria-hidden="true" />{contact.available}</p>
          <p className="end-location">{contact.location}</p>
        </div>
      </div>
      <div className="end-phone-panel">
        <a className="end-phone" href={`tel:${contact.phone}`} aria-label={`Call ${contact.phone}`}>
          {contact.phoneDisplay}
        </a>
      </div>
      <div className="end-contact-grid">
        <div className="end-group">
          <h2 className="end-label">Contact</h2>
          <a className="end-email end-link" href={`mailto:${contact.email}`}>{contact.email}</a>
        </div>
        <div className="end-group">
          <h2 className="end-label">Socials</h2>
          <nav className="end-social" aria-label="Social profiles">
            <a className="end-link" href={contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a className="end-link" href={contact.github} target="_blank" rel="noopener noreferrer">GitHub</a>
            {contact.instagram && <a className="end-link" href={contact.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
          </nav>
        </div>
      </div>
    </section>
  )
}
