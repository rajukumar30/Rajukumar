import { allCountries } from 'country-region-data'
import { approximateCity, approximateRegion, countryCode, cleanCity } from './analytics-model.ts'

export type NetworkLocation = {country:string;city:string|null;region:string|null;regionCode:string}
export type LocationStatus = 'city-match'|'region-match'|'country-match'|'country-conflict'|'vercel-only'|'dbip-only'|'unavailable'
export type DisplayEstimate = NetworkLocation & {source:'vercel'|'dbip'}
export type LocationEstimate = NetworkLocation & {status:LocationStatus;displayEstimate?:DisplayEstimate;alternativeEstimate?:DisplayEstimate;metroArea?:'Delhi NCR'}
type ReportLocation=Pick<NetworkLocation,'country'|'city'|'region'>
const norm=(s:string|null)=>s?.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')??''
const regions=new Map(allCountries.map(([,code,items])=>[String(code),items]))
const regionAlias:Record<string,string>={orissa:'odisha',pondicherry:'puducherry',nctofdelhi:'delhi',nationalcapitalterritoryofdelhi:'delhi',uttaranchal:'uttarakhand',jammuandkashmir:'jammuandkashmir'}
const regionKey=(name:string|null,country:string)=>{const key=norm(name);return country==='IN'?regionAlias[key]??key:key}
const blank:NetworkLocation={country:'Unknown',city:null,region:null,regionCode:''}

export function sourceLocation(countryInput:string|null,cityInput:string|null,codeInput:string|null,regionInput:string|null):NetworkLocation {
  const country=countryCode(countryInput)
  if(country==='Unknown')return {...blank}
  const code=(codeInput??'').toUpperCase()
  const regionCode=/^[A-Z0-9]{1,3}$/.test(code)?code:''
  const city=cleanCity(cityInput)||null
  const region=cleanCity(regionInput)||null
  const items=regions.get(country)??[]
  const byCode=items.find(([,short])=>short.toUpperCase()===regionCode)
  const byName=region?items.find(([name])=>regionKey(name,country)===regionKey(region,country)):undefined
  return {country,city,region:cleanCity(byCode?.[0]??byName?.[0]??region??(regionCode||null))||null,regionCode:byCode?.[1]??byName?.[1]??regionCode}
}

export function vercelLocation(headers:Headers):NetworkLocation{
  const {country,code,label}=approximateRegion(headers)
  return sourceLocation(country,approximateCity(headers),code,label)
}

// Keep corroborated fields for aggregate analytics. The owner report may show
// the two coarse estimates separately when they disagree. Neither is GPS.
const ncrRegions:Record<string,string>={delhi:'DL',newdelhi:'DL',noida:'UP',greaternoida:'UP',ghaziabad:'UP',gurugram:'HR',gurgaon:'HR',faridabad:'HR'}
function isNcr(v:NetworkLocation){
  const expected=ncrRegions[norm(v.city)]
  return v.country==='IN'&&Boolean(expected)&&v.regionCode===expected
}
function preserveEstimate(resolved:LocationEstimate,a:NetworkLocation,b:NetworkLocation):LocationEstimate{
  const useSecondary=a.country===b.country&&(!a.city&&Boolean(b.city)||!a.city&&!a.region&&Boolean(b.region))
  const estimate=useSecondary?b:a
  const helps=estimate.country!==resolved.country||Boolean(estimate.city&&!resolved.city)||Boolean(estimate.region&&!resolved.region)
  if(!helps)return resolved
  const result:LocationEstimate={...resolved,displayEstimate:{...estimate,source:useSecondary?'dbip':'vercel'}}
  if(resolved.status==='city-match')return result
  const alternative:DisplayEstimate={...(useSecondary?a:b),source:useSecondary?'vercel':'dbip'}
  const both:LocationEstimate={...result,alternativeEstimate:alternative,...(isNcr(a)&&isNcr(b)?{metroArea:'Delhi NCR' as const}:{})}
  // Leave margin for Postgres JSONB formatting within the existing 1024-byte constraint.
  return new TextEncoder().encode(JSON.stringify(both)).length<=880?both:result
}

export function reconcileLocation(a:NetworkLocation,b:NetworkLocation|null):LocationEstimate {
  if(a.country==='Unknown'&&(!b||b.country==='Unknown'))return {...blank,status:'unavailable'}
  if(!b||b.country==='Unknown')return {...a,status:'vercel-only'}
  if(a.country==='Unknown')return {...b,status:'dbip-only'}
  if(a.country!==b.country)return preserveEstimate({...blank,status:'country-conflict'},a,b)
  const sameRegion=Boolean((a.regionCode&&b.regionCode&&a.regionCode===b.regionCode)||
    (a.region&&b.region&&regionKey(a.region,a.country)===regionKey(b.region,b.country)))
  const comparableRegion=Boolean(a.region&&b.region)
  const sameCity=Boolean(a.city&&b.city&&norm(a.city)===norm(b.city))
  if(sameCity&&(!comparableRegion||sameRegion)){
    return preserveEstimate({country:a.country,city:a.city,region:sameRegion?a.region:null,regionCode:sameRegion?(a.regionCode||b.regionCode):'',status:'city-match'},a,b)
  }
  if(sameRegion)return preserveEstimate({country:a.country,city:null,region:a.region,regionCode:a.regionCode||b.regionCode,status:'region-match'},a,b)
  return preserveEstimate({country:a.country,city:null,region:null,regionCode:'',status:'country-match'},a,b)
}
export const locationStatusLabel=(status:LocationStatus|null|undefined):string=>{
  switch(status){
    case 'city-match':return 'Two network estimates agree on city'
    case 'region-match':return 'Region agrees; city not confirmed'
    case 'country-match':return 'Only country agrees; city / region not confirmed'
    case 'country-conflict':return 'Country estimates disagree'
    case 'vercel-only':return 'Vercel estimate only; not cross-checked'
    case 'dbip-only':return 'DB-IP estimate only; not cross-checked'
    case 'unavailable':return 'Network location unavailable'
    default:return 'Older single-source estimate'
  }
}

// Use the same presentation for private emails and the admin session view.
// Older conflict records did not retain the discarded estimate.
export function reportLocation(estimate:LocationEstimate|null|undefined,legacy:ReportLocation,status?:LocationStatus){
  const v=estimate?.displayEstimate??estimate??legacy
  const resolvedStatus=estimate?.status??status
  const reliability=locationStatusLabel(resolvedStatus)
  const preferred=estimate?.displayEstimate?.source
  const basis=preferred==='vercel'?'Vercel network estimate (unverified)':preferred==='dbip'?'DB-IP network estimate (unverified)':
    resolvedStatus==='vercel-only'?'Vercel network estimate (unverified)':
    resolvedStatus==='dbip-only'?'DB-IP network estimate (unverified)':
    resolvedStatus==='country-conflict'?'Earlier disagreement; source estimate not retained':
    resolvedStatus==='unavailable'?'No available estimate':
    resolvedStatus?'Corroborated fields only (not physical location verification)':'Earlier network estimate'
  return {country:v.country,city:v.city,region:v.region,reliability,basis,fallback:Boolean(preferred),displayEstimate:estimate?.displayEstimate,alternativeEstimate:estimate?.alternativeEstimate,metroArea:estimate?.metroArea}
}
