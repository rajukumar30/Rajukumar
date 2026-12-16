import { createHash } from 'node:crypto'

// Short, domain-separated display references only. Never expose the raw UUID
// in an email, or treat the display reference as an authentication credential.
const digest=(kind:string,value:string)=>createHash('sha256').update('byraju-analytics:'+kind+':'+value).digest('hex').slice(0,12).toUpperCase()
export const visitReference=(sessionId:string)=>digest('visit',sessionId)
export const reportReference=(sessionId:string,observedAt:string)=>digest('final',sessionId+':'+observedAt)
