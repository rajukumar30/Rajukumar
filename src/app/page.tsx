import { getSite } from '@/lib/content'
import ScrollEffects from '@/components/ScrollEffects'
import Preloader from '@/components/Preloader'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import About from '@/components/About'
import Drips from '@/components/Drips'
import Process from '@/components/Process'
import Work from '@/components/Work'
import Contact from '@/components/Contact'
import Footer from '@/components/Footer'

export default function Home() {
  const site = getSite()
  return (
    <>
      <ScrollEffects />
      <Preloader name={site.brand.name} />
      <Header brand={site.brand.name} menu={site.menu} cta={site.cta.label} email={site.contact.email} />
      <main>
        <Hero hero={site.hero} photoAlt={site.brand.photoAlt} />
        <About about={site.about} card={site.card} />
        <Drips />
        <Process process={site.process} />
        <Work projects={site.projects} experience={site.experience} />
      </main>
      <footer className="site-end">
        <Contact contact={site.contact} footer={site.footer} />
        <Footer footer={site.footer} contact={site.contact} />
      </footer>
    </>
  )
}
