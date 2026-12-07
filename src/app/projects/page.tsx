import type { Metadata } from 'next'
import { getSite } from '@/lib/content'
import Header from '@/components/Header'
import Contact from '@/components/Contact'
import Footer from '@/components/Footer'
import ProjectCatalog from '@/components/ProjectCatalog'

export const metadata: Metadata = {
  title: 'Projects | Raju Kumar',
  description: 'Explore Raju Kumar’s software engineering projects, products, web applications and experiments.',
}

export default function ProjectsPage() {
  const site = getSite()
  const homeLinks = (links: typeof site.menu) => links.map(link => ({
    ...link, href: link.href.startsWith('#') && link.href !== '#contact' ? '/' + link.href : link.href,
  }))
  const projects = site.projects.items.filter(p => p.footerLeft !== 'DIGIT INSURANCE')
  return (
    <div className="projects-shell">
      <Header brand={site.brand.name} menu={homeLinks(site.menu)} cta={site.cta.label} email={site.contact.email} homeHref="/" />
      <main className="work catalog-page" id="top">
        <div className="wrap">
          <a className="catalog-home-link" href="/">Back to home</a>
          <span className="tag">PORTFOLIO PROJECTS</span>
          <h1>All Projects<span>.</span></h1>
          <p className="it">Products, experiments and engineering work.</p>
          <ProjectCatalog projects={projects} />
        </div>
      </main>
      <footer className="site-end">
        <Contact contact={site.contact} links={homeLinks(site.footer.links)} />
        <Footer footer={site.footer} />
      </footer>
    </div>
  )
}
