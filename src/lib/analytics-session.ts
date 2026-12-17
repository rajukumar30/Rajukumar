export const SESSION_KEY='byraju.analytics.session'
export const OPTOUT_KEY='byraju.analytics.optout'
export const SESSION_IDLE_MS=30*60*1000
export const SESSION_MAX_MS=24*60*60*1000
export type SessionState={id:string;created:number;last:number}

// Random, browser-tab-scoped ID. No fingerprinting or persistent visitor ID.
export function validSessionId(id:unknown):id is string{
  return typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
}
export function nextSession(previous:unknown, now:number, generate:()=>string):SessionState{
  if(previous&&typeof previous==='object'){
    const p=previous as Partial<SessionState>
    if(validSessionId(p.id)&&typeof p.created==='number'&&typeof p.last==='number'&&Number.isFinite(p.created)&&Number.isFinite(p.last)&&p.created<=p.last&&p.last<=now&&now-p.last<SESSION_IDLE_MS&&now-p.created<SESSION_MAX_MS){
      return {id:p.id,created:p.created,last:now}
    }
  }
  return {id:generate(),created:now,last:now}
}
export function trackingAllowed(){
  if(typeof window==='undefined')return false
  const nav=navigator as Navigator & {globalPrivacyControl?:boolean}
  if(nav.globalPrivacyControl||nav.doNotTrack==='1')return false
  try{return localStorage.getItem(OPTOUT_KEY)!=='1'}catch{return true}
}
export function browserSession(){
  if(!trackingAllowed())return undefined
  try{
    const raw=sessionStorage.getItem(SESSION_KEY)
    let previous:unknown=null
    try{previous=raw?JSON.parse(raw):null}catch{}
    const next=nextSession(previous,Date.now(),()=>crypto.randomUUID())
    if(!validSessionId(next.id))return undefined
    sessionStorage.setItem(SESSION_KEY,JSON.stringify(next))
    return next.id
  }catch{return undefined}
}
export const SESSION_FILTERS=['all','engaged','project_click','resume_download','whatsapp','instagram','linkedin','github','hire_me'] as const
export type SessionFilter=typeof SESSION_FILTERS[number]
export function sessionFilters(q:{window?:unknown;filter?:unknown;page?:unknown}){
  const hours=q.window==='24h'?24:q.window==='30d'?720:168
  const filter=SESSION_FILTERS.includes(q.filter as SessionFilter)?q.filter as SessionFilter:'all'
  const raw=typeof q.page==='string'&&/^\d{1,4}$/.test(q.page)?Number(q.page):1
  return {hours,filter,page:Math.min(500,Math.max(1,raw)),window:hours===24?'24h':hours===720?'30d':'7d'}
}
