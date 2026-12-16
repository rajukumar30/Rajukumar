import type { SiteContent } from '@/types'

export default function Contact({ contact, links }: { contact: SiteContent['contact']; links: SiteContent['footer']['links'] }) {
  const whatsappNumber = contact.phone.replace(/\D/g, '')
  const whatsappMessage = encodeURIComponent('Hi Raju, I came across your portfolio at byraju.in and would like to connect with you.')
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`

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
          <div className="end-status-list">
            <p className="end-status-row end-status-availability">
              <span className="end-status-icon" aria-hidden="true"><span className="end-status-dot" /></span>
              <span>{contact.available === 'Open to new opportunities' ? 'Open to work' : contact.available}</span>
            </p>
            {contact.location.split(' · ').filter(Boolean).map((part, i) => (
              <p key={part} className="end-status-row end-status-detail">
                <span className="end-status-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    {i === 0 ? (
                      <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>
                    ) : (
                      <><path d="M17 21v-8l5-3V8l-5 1-5-7-2 1 2 7-5 1-3-3-2 1 3 5 5 2 1 5 2 1 2-5" /></>
                    )}
                  </svg>
                </span>
                <span>{part}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
      <div className="end-phone-panel">
        <a className="end-phone" href={`tel:${contact.phone}`} data-analytics-action="phone" aria-label={`Call ${contact.phone}`}>
          {contact.phoneDisplay}
        </a>
      </div>
      <div className="end-contact-grid">
        <div className="end-group">
          <h2 className="end-label">Contact</h2>
          <a className="end-email end-link" href={`mailto:${contact.email}`} data-analytics-action="email">{contact.email}</a>
        </div>
        <div className="end-group">
          <h2 className="end-label">Socials</h2>
          <nav className="end-social" aria-label="Social profiles">
            <a className="end-link" href={contact.linkedin} data-analytics-action="linkedin" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a className="end-link" href={contact.github} data-analytics-action="github" target="_blank" rel="noopener noreferrer">GitHub</a>
            {contact.instagram && <a className="end-link" href={contact.instagram} data-analytics-action="instagram" target="_blank" rel="noopener noreferrer">Instagram</a>}
            {whatsappNumber && <a className="end-link" href={whatsappHref} data-analytics-action="whatsapp" target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          </nav>
        </div>
      </div>
      <style>{`
        .end-status-list{display:grid;gap:10px;text-align:left;min-width:0}
        .end-status-row{display:grid;grid-template-columns:15px minmax(0,1fr);align-items:center;gap:8px;margin:0;line-height:1.45}
        .end-status-icon{display:grid;place-items:center;width:15px;height:15px;color:var(--mute)}
        .end-status-dot{display:block;width:7px;height:7px;background:#59b77b;border-radius:50%}
        .end-status-availability{font-size:14px;font-weight:500;color:var(--ink)}
        .end-status-detail{font-size:13px;color:var(--mute)}
        @media(max-width:340px){.end-status-row{gap:6px}.end-status-detail{font-size:12px}.end-status-availability{font-size:13px}}
        @media(min-width:1024px){.end-overview .end-group:last-child{text-align:left}}
      `}</style>
    </section>
  )
}
