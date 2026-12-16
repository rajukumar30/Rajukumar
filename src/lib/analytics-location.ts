// Server-only IP lookup. IP is used in memory to read the offline reference database;
// never stored, cached as a key, logged, or sent to another service.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isIP } from 'node:net'
import { gunzipSync } from 'node:zlib'
import { Reader, type CityResponse } from 'mmdb-lib'
import { reconcileLocation, sourceLocation, vercelLocation, type LocationEstimate } from './analytics-location-model.ts'

let reader:Reader<CityResponse>|null|undefined
function database(){
  if(reader!==undefined)return reader
  try{reader=new Reader<CityResponse>(gunzipSync(readFileSync(join(process.cwd(),'.geo','dbip-city.mmdb.gz'))))}
  catch{reader=null}
  return reader
}
export function estimateLocation(headers:Headers):LocationEstimate{
  const primary=vercelLocation(headers)
  // Only the platform-provided client IP; do not trust browser-provided custom headers or proxy chains.
  const ip=process.env.VERCEL==='1'?(headers.get('x-vercel-forwarded-for')??headers.get('x-real-ip'))?.trim():undefined
  if(!ip||!isIP(ip))return reconcileLocation(primary,null)
  try{
    const result=database()?.get(ip)
    const state=result?.subdivisions?.[0]
    const secondary=result?sourceLocation(result.country?.iso_code??null,result.city?.names?.en??null,state?.iso_code??null,state?.names?.en??null):null
    return reconcileLocation(primary,secondary)
  }catch{return reconcileLocation(primary,null)}
}
