import type { SiteContent } from '@/types'
import { ProjectArt } from './Icons'

export default function Work({ projects, experience }: { projects: SiteContent['projects']; experience: SiteContent['experience'] }) {
  return (
    <section className="work" id="work">
      <div className="wrap">
        <span className="tag">{projects.tag}</span>
        <h2 className="rv">{projects.title}</h2>
        <p className="it rv">{projects.tagline}</p>

        <div className="cards">
          {projects.items.map((p) => (
            <article className="pc rv" key={p.title}>
              <div className="pi2">
                <ProjectArt name={p.art} />
                <span className="lbl">{p.label}</span>
              </div>
              <div className="pb">
                <h3>{p.title}</h3>
                <p>{p.text}</p>
                <div className="tg">
                  {p.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
                <div className="pf2">
                  <span>● {p.footerLeft}</span>
                  <span>{p.footerRight}</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="xp" id="experience">
          <span className="tag">{experience.tag}</span>
          <h2 className="rv">{experience.title}</h2>
          <div className="xl">
            {experience.items.map((x) => (
              <article className={`xc rv${x.current ? ' now' : ''}`} key={x.title + x.org}>
                {x.current && <span className="badge">● Now</span>}
                <small>{x.period}</small>
                <h3>{x.title}</h3>
                <b>{x.org}</b>
                {x.bullets && (
                  <ul>
                    {x.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {x.tags && (
                  <div className="tg">
                    {x.tags.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
