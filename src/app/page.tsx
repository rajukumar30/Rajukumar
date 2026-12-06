import { getSite } from '@/lib/content'
import ScrollEffects from '@/components/ScrollEffects'
import Preloader from '@/components/Preloader'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import About from '@/components/About'
import Drips from '@/components/Drips'
import Process from '@/components/Process'
import Work from '@/components/Work'
import Marquee from '@/components/Marquee'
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
      <Marquee items={site.marquee} />
      <Contact contact={site.contact} />
      <Footer footer={site.footer} brand={site.brand.name} />
    </>
  )
}
