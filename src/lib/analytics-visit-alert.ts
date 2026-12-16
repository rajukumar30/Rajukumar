import { neon } from '@neondatabase/serverless'
import { tokenDigest } from './analytics-auth'
import { type TrackEvent, type PublicPage, type Action, type Source, type approximateRegion } from './analytics-model'
import { analyticsSender, visitEmail } from './analytics-visit-email'
import type { LocationEstimate } from './analytics-location-model'
import type { RecordedActivity } from './analytics-activity'
import { reportKey,providerReportStatus,type EmailReportStatus } from './analytics-email-report'
import { summaryDecision } from './analytics-session-email-timing'

export const VISIT_ALERT_LIMIT=80
const db=()=>neon(process.env.ANALYTICS_DATABASE_URL!)
export function visitDeliveryConfigured(){
  return Boolean(process.env.RESEND_API_KEY&&process.env.ANALYTICS_OWNER_EMAIL&&process.env.ANALYTICS_RESET_FROM&&process.env.ANALYTICS_SCHEDULER_URL&&process.env.ANALYTICS_SCHEDULER_SECRET)
}
export async function getVisitAlerts(){
  const r=await db()`SELECT s.enabled,COALESCE(q.attempted,0) AS attempted,COALESCE(q.sent,0) AS sent,COALESCE(q.failed,0) AS failed
    FROM portfolio_analytics.visit_alert_settings s
    LEFT JOIN portfolio_analytics.visit_alert_quota q ON q.day=(now() AT TIME ZONE 'UTC')::date WHERE s.singleton`
  if(!r[0])throw new Error('Missing visit alert settings')
  return {enabled:Boolean(r[0].enabled),attempted:Number(r[0].attempted),sent:Number(r[0].sent),failed:Number(r[0].failed),configured:visitDeliveryConfigured()}
}
export async function setVisitAlerts(token:string,enabled:boolean){
  const r=await db()`UPDATE portfolio_analytics.visit_alert_settings p
    SET enabled=${enabled},enabled_at=CASE WHEN NOT p.enabled AND ${enabled} THEN now() ELSE p.enabled_at END
    WHERE p.singleton AND EXISTS(SELECT 1 FROM portfolio_analytics.admin_sessions s
      JOIN portfolio_analytics.admin_credentials c ON c.singleton=true AND c.version=s.version
      WHERE s.token_hash=${tokenDigest(token,'session')} AND s.revoked_at IS NULL AND s.expires_at>now()) RETURNING enabled`
  return r.length===1
}
type Context={region:ReturnType<typeof approximateRegion>;browser:string;os:string}
type SessionSignal=TrackEvent | {type:'leave';page:PublicPage} | {type:'activity';page:PublicPage}
export async function noteSessionActivity(id:string,event:SessionSignal,context:Context,receivedAt:string){
 if(!visitDeliveryConfigured())return
 const sql=db()
 let rows
 if(event.type==='leave'){
   rows=await sql`UPDATE portfolio_analytics.session_email_state m SET leave_at=GREATEST(COALESCE(m.leave_at,'-infinity'::timestamptz),${receivedAt}::timestamptz)
     FROM portfolio_analytics.visit_alert_settings p,portfolio_analytics.sessions s
     WHERE m.session_id=${id}::uuid AND s.session_id=m.session_id AND p.singleton AND p.enabled AND s.started_at>=p.enabled_at AND s.started_at>now()-interval '24 hours'
     AND s.last_seen<=${receivedAt}::timestamptz AND (m.final_seen IS NULL OR s.last_seen>m.final_seen) RETURNING m.session_id`
 }else if(event.type!=='duration'&&event.type!=='action'&&event.type!=='activity'){
   rows=await sql`INSERT INTO portfolio_analytics.session_email_state(session_id,source,region,browser,os)
     SELECT s.session_id,${event.source},${context.region.label},${context.browser},${context.os}
     FROM portfolio_analytics.sessions s JOIN portfolio_analytics.visit_alert_settings p ON p.singleton AND p.enabled
     WHERE s.session_id=${id}::uuid AND s.started_at>=p.enabled_at AND s.started_at>now()-interval '24 hours'
       AND NOT EXISTS(SELECT 1 FROM portfolio_analytics.visit_alert_claims c WHERE c.session_id=s.session_id)
     ON CONFLICT(session_id) DO UPDATE SET leave_at=CASE WHEN session_email_state.leave_at<${receivedAt}::timestamptz THEN NULL ELSE session_email_state.leave_at END RETURNING session_id`
 }else{
   rows=await sql`UPDATE portfolio_analytics.session_email_state m SET leave_at=CASE WHEN m.leave_at<${receivedAt}::timestamptz-interval '5 seconds' THEN NULL ELSE m.leave_at END
     FROM portfolio_analytics.visit_alert_settings p,portfolio_analytics.sessions s
     WHERE m.session_id=${id}::uuid AND s.session_id=m.session_id AND p.singleton AND p.enabled AND s.started_at>=p.enabled_at AND s.started_at>now()-interval '24 hours' RETURNING m.session_id`
 }
 if(!rows.length)return
 // Never send an email directly from a browser request. Arm the durable timer after the response.
 try{await fetch(process.env.ANALYTICS_SCHEDULER_URL!,{method:'POST',headers:{Authorization:'Bearer '+process.env.ANALYTICS_SCHEDULER_SECRET,'Content-Type':'application/json'},body:JSON.stringify({sessionId:id,leaving:event.type==='leave'}),cache:'no-store',signal:AbortSignal.timeout(5000)})}catch{}
}

export async function processSessionEmail(id:string):Promise<number|null>{
 if(!visitDeliveryConfigured())return null
 const sql=db()
 const rows=await sql`
  SELECT s.started_at,s.last_seen,s.city,s.country,s.device,s.visible_seconds,s.activity_count,s.location_detail,m.source,m.region,m.browser,m.os,m.leave_at,m.last_checkpoint,m.final_seen,
   now() AS server_now,
   (SELECT count(*) FROM portfolio_analytics.sessions t
     WHERE t.started_at>=date_trunc('day',s.started_at AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'
       AND t.started_at<(date_trunc('day',s.started_at AT TIME ZONE 'Asia/Kolkata')+interval '1 day') AT TIME ZONE 'Asia/Kolkata'
       AND EXISTS(SELECT 1 FROM portfolio_analytics.session_events e WHERE e.session_id=t.session_id AND e.kind='view')) AS today_sessions,
   COALESCE((SELECT jsonb_agg(jsonb_build_object('time',e.occurred_at,'kind',e.kind,'page',e.page,'action',e.action) ORDER BY e.occurred_at,e.event_id)
    FROM portfolio_analytics.session_events e WHERE e.session_id=s.session_id),'[]'::jsonb) AS events,
   COALESCE((SELECT jsonb_agg(jsonb_build_object('id',a.event_id,'time',a.occurred_at,'page',a.page,'activity',a.detail) ORDER BY a.occurred_at,a.event_id)
     FROM portfolio_analytics.session_activity a WHERE a.session_id=s.session_id),'[]'::jsonb) AS activity
  FROM portfolio_analytics.sessions s JOIN portfolio_analytics.session_email_state m ON m.session_id=s.session_id
  JOIN portfolio_analytics.visit_alert_settings p ON p.singleton AND p.enabled
  WHERE s.session_id=${id}::uuid AND s.started_at>=p.enabled_at AND s.started_at>now()-interval '25 hours'
 `
 const v=rows[0];if(!v)return null
 const ms=(x:unknown)=>x instanceof Date?x.getTime():new Date(String(x)).getTime()
 const decision=summaryDecision({started:ms(v.started_at),lastSeen:ms(v.last_seen),leave:v.leave_at?ms(v.leave_at):null,lastCheckpoint:Number(v.last_checkpoint),finalSeen:v.final_seen?ms(v.final_seen):null,now:ms(v.server_now)})
 if(decision.kind==='stop')return null
 if(decision.kind==='wait')return decision.nextMs
 const final=decision.kind==='final'
 const observed=new Date(decision.observed).toISOString()
 const key=reportKey(final,decision.checkpoint,decision.observed)
 // Compare the exact last-observed values so a simultaneous new page/action prevents a stale final report.
 // The claim and quota reservation are atomic; provider failures do not repeat the same checkpoint.
 const reservation=await sql`
  WITH claim AS (
   UPDATE portfolio_analytics.session_email_state m SET
    last_checkpoint=GREATEST(m.last_checkpoint,${decision.checkpoint}::int),
    final_seen=CASE WHEN ${final} THEN ${observed}::timestamptz ELSE m.final_seen END
   FROM portfolio_analytics.sessions s,portfolio_analytics.visit_alert_settings p
   WHERE m.session_id=${id}::uuid AND s.session_id=m.session_id AND p.singleton AND p.enabled AND s.started_at>=p.enabled_at
   AND s.last_seen=${new Date(v.last_seen).toISOString()}::timestamptz
   AND s.activity_count=${Number(v.activity_count)}
   AND m.leave_at IS NOT DISTINCT FROM ${v.leave_at?new Date(v.leave_at).toISOString():null}::timestamptz
   AND (CASE WHEN ${final} THEN m.final_seen IS NULL OR m.final_seen<${observed}::timestamptz ELSE m.last_checkpoint<${decision.checkpoint}::int END)
   AND NOT EXISTS(SELECT 1 FROM portfolio_analytics.session_email_reports r WHERE r.session_id=m.session_id AND r.report_key=${key})
   RETURNING m.session_id
  ), quota AS (
   INSERT INTO portfolio_analytics.visit_alert_quota(day,attempted)
   SELECT (now() AT TIME ZONE 'UTC')::date,1 FROM claim
   ON CONFLICT(day) DO UPDATE SET attempted=visit_alert_quota.attempted+1 WHERE visit_alert_quota.attempted<${final?VISIT_ALERT_LIMIT:60} RETURNING day,attempted
  ), reference AS (
   INSERT INTO portfolio_analytics.session_email_refs(session_id,reference_day,visit_number)
   SELECT claim.session_id,quota.day,quota.attempted FROM claim CROSS JOIN quota
   ON CONFLICT(session_id) DO UPDATE SET visit_number=session_email_refs.visit_number
   RETURNING reference_day,visit_number
  ), recorded AS (
   INSERT INTO portfolio_analytics.session_email_reports(session_id,report_key,kind,checkpoint,observed_at,quota_day,status,completed_at)
   SELECT session_id,${key},${final?'final':'checkpoint'},${decision.checkpoint},${observed}::timestamptz,
    (SELECT day FROM quota),CASE WHEN EXISTS(SELECT 1 FROM quota) THEN 'pending' ELSE 'quota_skipped' END,
    CASE WHEN EXISTS(SELECT 1 FROM quota) THEN NULL ELSE now() END
   FROM claim RETURNING session_id
  )
  SELECT (SELECT count(*) FROM recorded) AS claimed,(SELECT day::text FROM quota) AS day,
   (SELECT attempted FROM quota) AS report_number,(SELECT reference_day::text FROM reference) AS reference_day,
   (SELECT visit_number FROM reference) AS visit_number
 `
 if(!Number(reservation[0]?.claimed))return 15_000
 if(!reservation[0]?.day)return final?null:decision.nextMs
 let status:EmailReportStatus='failed'
 let subject:string|null=null,httpStatus:number|null=null
 let contactedProvider=false
 try{
  const events=(typeof v.events==='string'?JSON.parse(v.events):v.events) as {time:string;kind:'view'|'action';page:PublicPage;action:Action|null}[]
  const entry=events.find(e=>e.kind==='view')?.page??'/'
  const location=(typeof v.location_detail==='string'?JSON.parse(v.location_detail):v.location_detail) as LocationEstimate|null
  const message=visitEmail({
   startedAt:new Date(v.started_at),city:typeof v.city==='string'?v.city:null,country:String(v.country),region:location?location.region:v.region??null,locationStatus:location?.status,locationEstimate:location,
   device:String(v.device),browser:String(v.browser),os:String(v.os),page:entry,source:v.source as Source,todaySessions:Number(v.today_sessions),
   summary:{final,checkpoint:decision.checkpoint,lastActivity:observed,visibleSeconds:Number(v.visible_seconds),events,activity:(typeof v.activity==='string'?JSON.parse(v.activity):v.activity) as RecordedActivity[],activityCapped:Number(v.activity_count)>=477}
  },id,{
   visit:{day:String(reservation[0].reference_day),number:Number(reservation[0].visit_number)},
   report:{day:String(reservation[0].day),number:Number(reservation[0].report_number)}
  })
  subject=message.subject
  contactedProvider=true
  const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'portfolio-summary-'+id+'-'+key},body:JSON.stringify({from:analyticsSender(process.env.ANALYTICS_RESET_FROM!),to:[process.env.ANALYTICS_OWNER_EMAIL],...message}),cache:'no-store',signal:AbortSignal.timeout(10000)})
  httpStatus=result.status
  status=providerReportStatus(result.status)
 }catch{if(contactedProvider)status='unconfirmed'}
 // One completion can increment the existing daily counters. A lost response
 // leaves an honest pending audit record; do not resend it and risk duplicates.
 await sql`
  WITH completed AS (
   UPDATE portfolio_analytics.session_email_reports SET status=${status},subject=${subject},http_status=${httpStatus},completed_at=now()
   WHERE session_id=${id}::uuid AND report_key=${key} AND status='pending' RETURNING quota_day
  )
  UPDATE portfolio_analytics.visit_alert_quota q SET sent=sent+${status==='accepted'?1:0},failed=failed+${status==='accepted'?0:1}
  FROM completed c WHERE q.day=c.quota_day
 `
 return final?null:decision.nextMs
}
