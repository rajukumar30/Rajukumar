import { neon } from '@neondatabase/serverless'
import { tokenDigest } from './analytics-auth'
import { type ViewEvent, type approximateRegion } from './analytics-model'
import { analyticsSender, visitEmail } from './analytics-visit-email'

export const VISIT_ALERT_LIMIT=80
const db=()=>neon(process.env.ANALYTICS_DATABASE_URL!)
export function visitDeliveryConfigured(){
  return Boolean(process.env.RESEND_API_KEY&&process.env.ANALYTICS_OWNER_EMAIL&&process.env.ANALYTICS_RESET_FROM)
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
export async function notifyNewVisit(id:string,event:ViewEvent,context:{region:ReturnType<typeof approximateRegion>;browser:string;os:string}){
  if(!visitDeliveryConfigured())return
  const sql=db()
  // Claim once per session and reserve a global daily slot in one statement.
  // Old sessions are not replayed, including while paused or above the cap.
  const rows=await sql`
    WITH claim AS (
      INSERT INTO portfolio_analytics.visit_alert_claims(session_id)
      SELECT s.session_id FROM portfolio_analytics.sessions s
      JOIN portfolio_analytics.visit_alert_settings p ON p.singleton AND p.enabled
      WHERE s.session_id=${id}::uuid AND s.started_at>=p.enabled_at
        AND s.started_at>now()-interval '5 minutes'
        AND EXISTS(SELECT 1 FROM portfolio_analytics.session_events e WHERE e.session_id=s.session_id AND e.kind='view')
      ON CONFLICT DO NOTHING RETURNING session_id
    ), reservation AS (
      INSERT INTO portfolio_analytics.visit_alert_quota(day,attempted)
      SELECT (now() AT TIME ZONE 'UTC')::date,1 FROM claim
      ON CONFLICT(day) DO UPDATE SET attempted=visit_alert_quota.attempted+1
      WHERE visit_alert_quota.attempted<${VISIT_ALERT_LIMIT} RETURNING day
    )
    SELECT r.day::text AS day,s.city,s.country,s.device,s.started_at,
      (SELECT count(*) FROM portfolio_analytics.sessions t
       WHERE t.started_at>=date_trunc('day',s.started_at AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'
         AND t.started_at<(date_trunc('day',s.started_at AT TIME ZONE 'Asia/Kolkata')+interval '1 day') AT TIME ZONE 'Asia/Kolkata'
         AND EXISTS(SELECT 1 FROM portfolio_analytics.session_events e WHERE e.session_id=t.session_id AND e.kind='view')
      ) AS today_sessions
    FROM reservation r CROSS JOIN claim c JOIN portfolio_analytics.sessions s ON s.session_id=c.session_id
  `
  const visit=rows[0]
  if(!visit)return
  let sent=false
  try{
    const country=String(visit.country)
    const message=visitEmail({
      startedAt:new Date(visit.started_at),city:typeof visit.city==='string'?visit.city:null,country,
      region:context.region.country===country?context.region.label:null,
      device:String(visit.device),browser:context.browser,os:context.os,
      page:event.page,source:event.source,todaySessions:Number(visit.today_sessions),
    })
    const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'portfolio-visit-'+id},body:JSON.stringify({from:analyticsSender(process.env.ANALYTICS_RESET_FROM!),to:[process.env.ANALYTICS_OWNER_EMAIL],...message}),cache:'no-store',signal:AbortSignal.timeout(10000)})
    sent=result.ok
  }catch{}
  // Best effort, no retries and no secret/payload logging.
  await sql`UPDATE portfolio_analytics.visit_alert_quota SET sent=sent+${sent?1:0},failed=failed+${sent?0:1} WHERE day=${String(visit.day)}::date`
}
