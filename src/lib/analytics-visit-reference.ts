import { createHash } from 'node:crypto'

// Short, domain-separated display references only. Never expose the raw UUID
// in an email, or treat the display reference as an authentication credential.
const digest=(kind:string,value:string)=>createHash('sha256').update('byraju-analytics:'+kind+':'+value).digest('hex').slice(0,12).toUpperCase()
export const visitReference=(sessionId:string)=>digest('visit',sessionId)
export const reportReference=(sessionId:string,observedAt:string)=>digest('final',sessionId+':'+observedAt)

// Codes are allocated from the reserved daily UTC quota, not a truncated hash.
// The day disambiguates codes reused on later days.
export type ShortVisitReference={day:string;number:number}
export type ShortReportReference={visit:ShortVisitReference;report:ShortVisitReference}
export function formatShortNumber(number:number){
  if(!Number.isInteger(number)||number<1||number>999)throw new Error('Invalid short report reference')
  return String(number).padStart(3,'0')
}
export function formatShortReference(ref:ShortVisitReference){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(ref.day))throw new Error('Invalid report reference day')
  return '#'+formatShortNumber(ref.number)+' · '+ref.day+' UTC'
}
