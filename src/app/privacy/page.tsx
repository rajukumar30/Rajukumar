import type { Metadata } from 'next'
import AnalyticsPreference from './AnalyticsPreference'

export const metadata: Metadata = {title:'Privacy | Raju Kumar',description:'How byraju.in measures anonymous website traffic.'}

export default function PrivacyPage() {
  return (
    <main style={{maxWidth:720,margin:'0 auto',padding:'80px 24px',minHeight:'100svh'}}>
      <a href="/" style={{color:'var(--mute)',textDecoration:'underline'}}>Back to portfolio</a>
      <h1 style={{fontSize:'clamp(38px,8vw,64px)',fontFamily:'Outfit,sans-serif',margin:'24px 0'}}>Privacy<span style={{color:'var(--red)'}}>.</span></h1>
      <p style={{marginBottom:16}}>This portfolio uses first-party analytics to understand how often its public pages are opened, which pages are popular and the broad areas visitors come from.</p>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>What is collected</h2>
      <p>Daily aggregate page views, estimated visits, public page paths, traffic-source categories, and approximate country, state/region and city inferred from network information and cross-checked with a local IP-to-location reference database when available. No browser location permission is requested. The network address is used in memory for the reference lookup and is not retained or sent to the reference provider. <a href="https://db-ip.com" target="_blank" rel="noreferrer">IP Geolocation by DB-IP</a>. We also count clicks on portfolio contact, social and résumé buttons, broad device/browser/operating-system categories, and estimated time with a portfolio page visible. We also measure section visibility, scroll milestones, visible project cards, project link and navigation clicks, ID card drag counts and durations, and approximate active/idle/background time. We do not record pointer positions, typed text, recordings of the screen or input contents. The analytics database does not store raw IP addresses, names, email addresses, GPS coordinates, full referrer URLs, persistent visitor identifiers, raw user-agent strings or tracking across websites. Low-volume city and regional counts are grouped when reporting.</p>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>Temporary session activity</h2>
      <p>A random, short-lived browser-tab session ID groups the timestamped opens of public portfolio pages and clicks on portfolio links and contact buttons. Session records include broad device category, approximate network-derived country, state/region and city (when available), source agreement, and estimated visible time. For visit email summaries, coarse region, browser, operating-system and traffic-source categories are retained with the short-lived session notification record. City estimates may reflect a network gateway or VPN rather than the visitor’s actual location. Session IDs rotate after 30 minutes of inactivity or 24 hours and are not used to identify a person. Detailed session records are accessible only to the portfolio owner for up to 30 days and expired records are removed during analytics activity or owner report access. Aggregate statistics are retained separately.</p>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>Visit notifications</h2>
      <p>When enabled, the portfolio may send updates approximately every ten minutes and an estimated departure summary to the owner’s private inbox via an email delivery provider. These contain recorded public page views, portfolio-button clicks, section and project visibility, scroll milestones, ID card interactions, estimated attention time, timestamps, estimated visible time, coarse location and device categories, traffic-source category, and aggregate session count. An authenticated background scheduler handles only the anonymous session reference and timing; it does not receive the activity timeline. Departure is inferred from browser signals or about two minutes of inactivity and may reflect tab switching. Email copies are separate from the 30-day database retention period. No raw IP addresses, personal contact details, full referrers, GPS data or raw session identifiers appear in the email. A short derived visit reference distinguishes reports from different sessions. You can disable future tracking using the controls below.</p>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>Privacy controls</h2>
      <p>Analytics does not use tracking cookies. A temporary date marker and short-lived random ID in browser-tab session storage estimate visits and group activity. Global Privacy Control and Do Not Track signals are respected. The hosting platform may process standard network data to deliver the site.</p>
      <AnalyticsPreference/>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>Questions</h2>
      <p>Contact <a href="mailto:byraju.dev@gmail.com" style={{textDecoration:'underline'}}>byraju.dev@gmail.com</a> for questions about the analytics.</p>
    </main>
  )
}
