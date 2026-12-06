import type { SiteContent } from '@/types'

export default function Contact({ contact, footer }: { contact: SiteContent['contact']; footer: SiteContent['footer'] }) {
  return (
    <section className="end-contact wrap" id="contact" aria-label="Expertise, projects and availability">
      <div className="end-group">
        <h2 className="end-label">Expertise</h2>
        <ul className="end-expertise">
          {footer.expertise.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
      <div className="end-group">
        <h2 className="end-label">Projects</h2>
        <p className="end-lead">{footer.projectTitle}</p>
        <a className="end-underlink" href="#work">{footer.projectLink}<span aria-hidden="true">↗</span></a>
      </div>
      <div className="end-group">
        <h2 className="end-label">Status</h2>
        <p className="end-lead end-available"><span aria-hidden="true" />{footer.statusTitle}</p>
        <p className="end-location">{contact.location}</p>
      </div>
    </section>
  )
}
