import type { SiteContent } from '@/types'
import { ProjectArt } from './Icons'

function ProjectLinks({ project }: { project: SiteContent['projects']['items'][number] }) {
  if (!project.links?.length) return null
  return <div className="project-links">{project.links.map(link => (
    <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
  ))}</div>
}

function ProjectCard({ project: p }: { project: SiteContent['projects']['items'][number] }) {
  return (
    <article className="pc rv">
      <div className="pi2">
        {p.cover ? <div className="project-cover" aria-hidden="true"><span>{p.cover}</span><i /></div> : <ProjectArt name={p.art} />}
        <span className="lbl">{p.label}</span>
      </div>
      <div className="pb">
        <h3>{p.title}</h3>
        <p>{p.text}</p>
        <div className="tg">{p.tags.map(t => <span key={t}>{t}</span>)}</div>
        <ProjectLinks project={p} />
        <div className="pf2"><span>{p.footerLeft}</span><span>{p.footerRight}</span></div>
      </div>
    </article>
  )
}

export default function Work({ projects, experience }: { projects: SiteContent['projects']; experience: SiteContent['experience'] }) {
  const professional = projects.items.filter(p => p.footerLeft === 'DIGIT INSURANCE')
  const featured = projects.items.filter(p => p.footerLeft !== 'DIGIT INSURANCE' && !p.compact)
  const more = projects.items.filter(p => p.footerLeft !== 'DIGIT INSURANCE' && p.compact)
  return (
    <section className="work" id="work">
      <div className="wrap">
        <span className="tag">{projects.tag}</span>
        <h2 className="rv">{projects.title}</h2>
        <p className="it rv">{projects.tagline}</p>
        <div className="cards">{featured.map(p => <ProjectCard key={p.title} project={p} />)}</div>
        {more.length > 0 && <section className="project-group" aria-labelledby="more-projects-heading">
          <h3 id="more-projects-heading" className="project-group-title">More projects</h3>
          <div className="project-archive">{more.map(p => (
            <article key={p.title} className="project-entry rv">
              <span className="project-entry-label">{p.label}</span>
              <h4>{p.title}</h4>
              <p>{p.text}</p>
              <div className="tg">{p.tags.map(t => <span key={t}>{t}</span>)}</div>
              <ProjectLinks project={p} />
            </article>
          ))}</div>
        </section>}
        {professional.length > 0 && <section className="project-group" aria-labelledby="professional-work-heading">
          <h3 id="professional-work-heading" className="project-group-title">Professional work</h3>
          <div className="cards">{professional.map(p => <ProjectCard key={p.title} project={p} />)}</div>
        </section>}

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
