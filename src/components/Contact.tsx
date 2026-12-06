import type { SiteContent } from '@/types'
import CopyButton from './CopyButton'

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M6 18 18 6M7 6h11v11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Contact({ contact }: { contact: SiteContent['contact'] }) {
  const links = [
    { label: 'Email', value: contact.email, href: `mailto:${contact.email}`, copy: true },
    { label: 'Phone', value: contact.phoneDisplay, href: `tel:${contact.phone}` },
    { label: 'LinkedIn', value: contact.linkedinLabel, href: contact.linkedin, external: true },
    { label: 'GitHub', value: contact.githubLabel, href: contact.github, external: true },
  ]
  const title = contact.title.replace(/\.$/, '')

  return (
    <section className="end-contact" id="contact" aria-labelledby="contact-heading">
      <div className="wrap end-contact-grid">
        <div className="end-intro rv">
          <div className="end-kicker"><span className="end-dash" /> Get in touch</div>
          <h2 id="contact-heading">{title}<span>.</span></h2>
          <p>{contact.text}</p>
          <div className="end-status"><span aria-hidden="true" />{contact.available}</div>
        </div>
        <div className="end-details rv">
          <ul className="end-links" aria-label="Contact details">
            {links.map((link) => (
              <li key={link.label} className="end-link-row">
                <a href={link.href} target={link.external ? '_blank' : undefined} rel={link.external ? 'noopener noreferrer' : undefined}>
                  <span className="end-link-text"><span className="end-label">{link.label}</span><span className="end-value">{link.value}</span></span>
                  {!link.copy && <Arrow />}
                </a>
                {link.copy && <CopyButton text={link.value} />}
              </li>
            ))}
          </ul>
          <div className="end-location"><span className="end-label">Location</span><span>{contact.location}</span></div>
        </div>
      </div>
    </section>
  )
}
