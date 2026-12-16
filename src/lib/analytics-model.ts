export const PUBLIC_PAGES = ['/', '/projects', '/resume'] as const
export const SOURCES = ['Direct / unknown', 'LinkedIn', 'Naukri', 'Google', 'GitHub', 'Indeed', 'Bing', 'WhatsApp', 'Other external'] as const
export type PublicPage = typeof PUBLIC_PAGES[number]
export type Source = typeof SOURCES[number]
export type TrackEvent = { page: PublicPage; visit: boolean; source: Source }
export type CountKind = 'total' | 'page' | 'city' | 'country' | 'source'
export type Count = { kind: CountKind; bucket: string; label: string; views: number; visits: number }

export function isTrackEvent(value: unknown): value is TrackEvent {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return PUBLIC_PAGES.includes(v.page as PublicPage) &&
    typeof v.visit === 'boolean' && SOURCES.includes(v.source as Source)
}

export function referrerSource(referrer: string, ownHost: string): Source {
  if (!referrer) return 'Direct / unknown'
  try {
    const host = new URL(referrer).hostname.toLowerCase()
    if (host === ownHost || host === 'byraju.in' || host === 'www.byraju.in' || host === 'byraju.vercel.app') return 'Direct / unknown'
    const matches = (domain: string) => host === domain || host.endsWith('.' + domain)
    if (matches('linkedin.com') || matches('lnkd.in')) return 'LinkedIn'
    if (matches('naukri.com')) return 'Naukri'
    if (/^([a-z0-9-]+\.)*google\.(com|co\.[a-z]{2}|[a-z]{2})$/.test(host)) return 'Google'
    if (matches('github.com')) return 'GitHub'
    if (matches('indeed.com') || matches('indeed.co.in')) return 'Indeed'
    if (matches('bing.com')) return 'Bing'
    if (matches('whatsapp.com') || matches('wa.me')) return 'WhatsApp'
    return 'Other external'
  } catch { return 'Direct / unknown' }
}

export function countryCode(value: string | null) {
  const c = (value ?? '').toUpperCase()
  return /^[A-Z]{2}$/.test(c) ? c : 'Unknown'
}

function cleanCity(value: string | null) {
  let city = value ?? ''
  try { city = decodeURIComponent(city) } catch { return '' }
  city = city.trim().replace(/\s+/g, ' ')
  return city.length <= 80 && /^[\p{L}\p{M}\p{N} .,'’()\-]+$/u.test(city) ? city : ''
}

export function aggregateRows(event: TrackEvent, headers: Headers): Count[] {
  const country = countryCode(headers.get('x-vercel-ip-country'))
  const rawRegion = (headers.get('x-vercel-ip-country-region') ?? '').toUpperCase()
  const region = /^[A-Z0-9]{1,3}$/.test(rawRegion) ? rawRegion : ''
  const city = country === 'Unknown' ? '' : cleanCity(headers.get('x-vercel-ip-city'))
  const geoKey = city ? JSON.stringify([country, region, city]) : 'Unknown'
  const geoLabel = city ? [city, region, country].filter(Boolean).join(', ') : 'Unknown city'
  const v = event.visit ? 1 : 0
  const rows: Count[] = [
    {kind:'total',bucket:'all',label:'All traffic',views:1,visits:v},
    {kind:'page',bucket:event.page,label:event.page,views:1,visits:v},
    {kind:'city',bucket:geoKey,label:geoLabel,views:1,visits:v},
    {kind:'country',bucket:country,label:country,views:1,visits:v},
  ]
  if (event.visit) rows.push({kind:'source',bucket:event.source,label:event.source,views:0,visits:1})
  return rows
}

export function allowedOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return false
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return false
  try {
    const supplied = new URL(origin)
    const actual = new URL(request.url)
    return supplied.origin === actual.origin &&
      (process.env.NODE_ENV !== 'production' || supplied.protocol === 'https:')
  } catch { return false }
}
