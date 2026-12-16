import { allCountries } from 'country-region-data'
import { approximateCity, approximateRegion, countryCode, cleanCity } from './analytics-model.ts'

export type NetworkLocation = {country:string;city:string|null;region:string|null;regionCode:string}
export type LocationStatus = 'city-match'|'region-match'|'country-match'|'country-conflict'|'vercel-only'|'dbip-only'|'unavailable'
export type LocationEstimate = NetworkLocation & {status:LocationStatus}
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

export function reconcileLocation(a:NetworkLocation,b:NetworkLocation|null):LocationEstimate {
  if(a.country==='Unknown'&&(!b||b.country==='Unknown'))return {...blank,status:'unavailable'}
  if(!b||b.country==='Unknown')return {...a,status:'vercel-only'}
  if(a.country==='Unknown')return {...b,status:'dbip-only'}
  if(a.country!==b.country)return {...blank,status:'country-conflict'}
  const sameRegion=Boolean((a.regionCode&&b.regionCode&&a.regionCode===b.regionCode)||
    (a.region&&b.region&&regionKey(a.region,a.country)===regionKey(b.region,b.country)))
  const comparableRegion=Boolean(a.region&&b.region)
  const sameCity=Boolean(a.city&&b.city&&norm(a.city)===norm(b.city))
  if(sameCity&&(!comparableRegion||sameRegion)){
    return {country:a.country,city:a.city,region:sameRegion?a.region:null,regionCode:sameRegion?(a.regionCode||b.regionCode):'',status:'city-match'}
  }
  if(sameRegion)return {country:a.country,city:null,region:a.region,regionCode:a.regionCode||b.regionCode,status:'region-match'}
  return {country:a.country,city:null,region:null,regionCode:'',status:'country-match'}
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
