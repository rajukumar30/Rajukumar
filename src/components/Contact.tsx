import { Fragment } from 'react'
import type { SiteContent } from '@/types'
import { cssVars } from '@/lib/utils'
import Star from './Star'
import CopyButton from './CopyButton'

const STARS: Record<string, string>[] = [
  { top: '9%', left: '7%', '--s': '30px', animationDelay: '-0s' },
  { top: '20%', right: '9%', '--s': '24px', animationDelay: '-1.2s' },
  { bottom: '24%', left: '5%', '--s': '26px', animationDelay: '-2s' },
  { bottom: '10%', right: '12%', '--s': '34px', animationDelay: '-0.7s' },
]

export default function Contact({ contact }: { contact: SiteContent['contact'] }) {
  return (
    <section className="contact" id="contact">
      {STARS.map((s, i) => (
        <Star key={i} style={cssVars(s)} />
      ))}
      <div className="wrap">
        <span className="avail rv">
          <i />
          {contact.available}
        </span>
        <h2 className="rv">
          {contact.title.split('\n').map((line, i, all) => (
            <Fragment key={i}>
              {line}
              {i < all.length - 1 && <br />}
            </Fragment>
          ))}
        </h2>
        <p className="rv">{contact.text}</p>

        <div className="cg rv">
          <div className="cc">
            <a className="cl" href={`mailto:${contact.email}`}>
              <span className="ic">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </span>
              <span>
                <small>Email</small>
                <b>{contact.email}</b>
              </span>
            </a>
            <CopyButton text={contact.email} />
          </div>
          <div className="cc">
            <a className="cl" href={`tel:${contact.phone}`}>
              <span className="ic">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
                </svg>
              </span>
              <span>
                <small>Phone</small>
                <b>{contact.phoneDisplay}</b>
              </span>
            </a>
          </div>
          <div className="cc">
            <a className="cl" href={contact.linkedin} target="_blank" rel="noopener noreferrer">
              <span className="ic">in</span>
              <span>
                <small>LinkedIn</small>
                <b>{contact.linkedinLabel}</b>
              </span>
            </a>
          </div>
        </div>

        <div className="hand2 rv">{contact.handwritten}</div>
        <div className="loc rv">{contact.location}</div>
      </div>
    </section>
  )
}
