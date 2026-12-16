export const REPORT_INTERVAL_MS=10*60_000
export const EXIT_GRACE_MS=45_000
export const INACTIVE_MS=120_000
export type SummaryTiming={started:number;lastSeen:number;leave:number|null;lastCheckpoint:number;finalSeen:number|null;now:number}
// Explicit departures are hints, not proof of closing. Inactivity covers lost signals.
export function summaryDecision(t:SummaryTiming){
 const observed=Math.max(t.lastSeen,t.leave??0)
 const deadline=t.leave===null?t.lastSeen+INACTIVE_MS:t.leave+EXIT_GRACE_MS
 const ended=t.now>=deadline
 const checkpoint=Math.max(0,Math.floor((t.now-t.started)/REPORT_INTERVAL_MS))
 if(ended)return {kind:t.finalSeen!==null&&t.finalSeen>=observed?'stop':'final',checkpoint,observed,nextMs:0} as const
 if(checkpoint>t.lastCheckpoint&&t.leave===null)return {kind:'update',checkpoint,observed,nextMs:Math.max(10_000,Math.min(deadline,t.started+(checkpoint+1)*REPORT_INTERVAL_MS)-t.now)} as const
 return {kind:'wait',checkpoint,observed,nextMs:Math.max(5_000,Math.min(deadline,t.leave===null?t.started+(Math.max(checkpoint,t.lastCheckpoint)+1)*REPORT_INTERVAL_MS:deadline)-t.now)} as const
}
