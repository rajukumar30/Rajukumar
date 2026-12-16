// A public reference database download at build time; never sends visitor IPs.
import { mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createReadStream, createWriteStream } from 'node:fs'
import { createGunzip } from 'node:zlib'
import { pipeline } from 'node:stream/promises'
import { readFileSync } from 'node:fs'
import { Reader } from 'mmdb-lib'

const month = (offset) => {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()+offset, 1)).toISOString().slice(0,7)
}
mkdirSync('.geo',{recursive:true})
const out='.geo/dbip-city.mmdb.gz'
const tmp=out+'.tmp'
const check='.geo/check.mmdb'
let ready=false
for(const date of [month(0),month(-1)]){
  try {
    execFileSync('curl',['--fail','--location','--silent','--show-error','--connect-timeout','10','--max-time','90','--max-filesize','125000000','--output',tmp,`https://download.db-ip.com/free/dbip-city-lite-${date}.mmdb.gz`],{stdio:'inherit'})
    if(statSync(tmp).size<1000000)throw new Error('Incomplete geolocation database')
    await pipeline(createReadStream(tmp),createGunzip(),createWriteStream(check))
    const reader=new Reader(readFileSync(check))
    if(!reader.metadata.databaseType.toLowerCase().includes('city'))throw new Error('Unexpected database type')
    renameSync(tmp,out)
    console.log('DB-IP City Lite reference database ready:',date)
    ready=true
    break
  }catch{console.warn('DB-IP City Lite download or validation unavailable:',date)}
  finally{rmSync(tmp,{force:true});rmSync(check,{force:true})}
}
if(!ready){
  rmSync(out,{force:true})
  console.warn('Location cross-check unavailable in this build; using labeled Vercel-only estimates.')
}
