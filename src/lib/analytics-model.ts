import type { LocationEstimate } from './analytics-location-model'
export const PUBLIC_PAGES = ['/', '/projects', '/resume'] as const
export const SOURCES = ['Direct / unknown', 'LinkedIn', 'Naukri', 'Google', 'GitHub', 'Indeed', 'Bing', 'WhatsApp', 'Other external'] as const
export type PublicPage = typeof PUBLIC_PAGES[number]
export type Source = typeof SOURCES[number]
export const ACTIONS = ['resume_download','resume_open','hire_me','linkedin','github','whatsapp','instagram','email','phone'] as const
export type Action = typeof ACTIONS[number]
export const ACTION_LABELS: Record<Action,string> = {
  resume_download:'Resume download button', resume_open:'Open resume PDF', hire_me:'Hire Me',
  linkedin:'LinkedIn', github:'GitHub', whatsapp:'WhatsApp', instagram:'Instagram', email:'Email', phone:'Phone',
}
export type ViewEvent = { type?: 'view'; page: PublicPage; visit: boolean; source: Source }
export type TrackEvent = ViewEvent | {type:'action';page:PublicPage;action:Action} | {type:'duration';page:PublicPage;seconds:number;sample:boolean}
export type Engagement = {kind:'device'|'region'|'browser'|'os'|'action'|'duration';bucket:string;label:string;value:number;samples:number}
export type CountKind = 'total' | 'page' | 'city' | 'country' | 'source'
export type Count = { kind: CountKind; bucket: string; label: string; views: number; visits: number }

export function isTrackEvent(value: unknown): value is TrackEvent {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  if (!PUBLIC_PAGES.includes(v.page as PublicPage)) return false
  if (v.type === 'action') return ACTIONS.includes(v.action as Action)
  if (v.type === 'duration') return typeof v.seconds === 'number' && Number.isInteger(v.seconds) && v.seconds >= 1 && v.seconds <= 60 && typeof v.sample === 'boolean'
  return (v.type === undefined || v.type === 'view') && typeof v.visit === 'boolean' && SOURCES.includes(v.source as Source)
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

export function cleanCity(value: string | null) {
  let city = value ?? ''
  try { city = decodeURIComponent(city) } catch { return '' }
  city = city.trim().replace(/\s+/g, ' ')
  return city.length <= 80 && /^[\p{L}\p{M}\p{N} .,'’()\-]+$/u.test(city) ? city : ''
}

// Only the hosting platform's coarse city header; no GPS or IP persistence.
export function approximateCity(headers:Headers):string|null {
  if(countryCode(headers.get('x-vercel-ip-country'))==='Unknown')return null
  return cleanCity(headers.get('x-vercel-ip-city'))||null
}

export function aggregateRows(event: ViewEvent, headers: Headers, location?:LocationEstimate): Count[] {
  const country = location?.country ?? countryCode(headers.get('x-vercel-ip-country'))
  const rawRegion = (headers.get('x-vercel-ip-country-region') ?? '').toUpperCase()
  const region = location ? location.regionCode : /^[A-Z0-9]{1,3}$/.test(rawRegion) ? rawRegion : ''
  const city = location ? location.city : approximateCity(headers)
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

const INDIA_REGIONS: Record<string,string> = {
  AN:'Andaman and Nicobar Islands', AP:'Andhra Pradesh', AR:'Arunachal Pradesh', AS:'Assam', BR:'Bihar', CH:'Chandigarh', CT:'Chhattisgarh', CG:'Chhattisgarh', DL:'Delhi', DH:'Dadra and Nagar Haveli and Daman and Diu', DN:'Dadra and Nagar Haveli and Daman and Diu', DD:'Dadra and Nagar Haveli and Daman and Diu', GA:'Goa', GJ:'Gujarat', HR:'Haryana', HP:'Himachal Pradesh', JK:'Jammu and Kashmir', JH:'Jharkhand', KA:'Karnataka', KL:'Kerala', LA:'Ladakh', LD:'Lakshadweep', MP:'Madhya Pradesh', MH:'Maharashtra', MN:'Manipur', ML:'Meghalaya', MZ:'Mizoram', NL:'Nagaland', OR:'Odisha', OD:'Odisha', PY:'Puducherry', PB:'Punjab', RJ:'Rajasthan', SK:'Sikkim', TN:'Tamil Nadu', TG:'Telangana', TS:'Telangana', TR:'Tripura', UP:'Uttar Pradesh', UT:'Uttarakhand', UK:'Uttarakhand', WB:'West Bengal'
}
// Reuse validated platform region codes without exposing raw headers.
export function approximateRegion(headers:Headers):{country:string;code:string;label:string|null} {
  const country=countryCode(headers.get('x-vercel-ip-country'))
  const raw=(headers.get('x-vercel-ip-country-region')??'').toUpperCase()
  const code=country!=='Unknown'&&/^[A-Z0-9]{1,3}$/.test(raw)?raw:''
  return {country,code,label:code?(country==='IN'?INDIA_REGIONS[code]??code:code):null}
}
export function deviceCategories(ua:string) {
  const tablet = /iPad|Tablet|Kindle|Silk|Android(?!.*Mobile)|Macintosh.*Mobile/i.test(ua)
  const device = !ua ? 'Unknown' : tablet ? 'Tablet' : /Mobile|iPhone|iPod|Android/i.test(ua) ? 'Mobile' : 'Desktop'
  const os = /iPad|iPhone|iPod|Macintosh.*Mobile/i.test(ua) ? 'iOS / iPadOS' : /Android/i.test(ua) ? 'Android' : /CrOS/i.test(ua) ? 'ChromeOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS|Macintosh/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Other / unknown'
  const browser = /Edg(?:A|iOS)?\//i.test(ua) ? 'Edge' : /OPR\/|Opera/i.test(ua) ? 'Opera' : /SamsungBrowser/i.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/i.test(ua) ? 'Firefox' : /Chrome|CriOS/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : 'Other / unknown'
  return {device,os,browser}
}
export function engagementRows(event:TrackEvent, headers:Headers, location?:LocationEstimate):Engagement[] {
  if (event.type === 'action') return [{kind:'action',bucket:event.action,label:ACTION_LABELS[event.action],value:1,samples:0}]
  if (event.type === 'duration') return [{kind:'duration',bucket:'all',label:'Visible time',value:event.seconds,samples:event.sample?1:0}]
  const dimensions = deviceCategories(headers.get('user-agent')??'')
  const {country,code:region,label}=location ? {country:location.country,code:location.regionCode||location.region||'',label:location.region} : approximateRegion(headers)
  const regionLabel=label?label+', '+country:'Unknown region'
  return [
    ...(['device','os','browser'] as const).map(kind=>({kind,bucket:dimensions[kind],label:dimensions[kind],value:1,samples:0})),
    {kind:'region',bucket:region?country+'-'+region:'Unknown',label:regionLabel,value:1,samples:0},
  ]
}
