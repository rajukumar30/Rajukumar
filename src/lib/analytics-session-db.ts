import { neon } from '@neondatabase/serverless'
import { deviceCategories, type TrackEvent, type Action, type PublicPage } from './analytics-model'
import type { LocationEstimate } from './analytics-location-model'
import type { ShortVisitReference } from './analytics-visit-reference'
import type { EmailReport } from './analytics-email-report'
import type { RecordedActivity } from './analytics-activity'
import {getActivity} from './analytics-activity-db'
import type { SessionFilter } from './analytics-session'

function database(){
  const url=process.env.ANALYTICS_DATABASE_URL
  if(!url)throw new Error('Analytics database is not configured')
  return neon(url)
}

// Retention runs during analytics writes and authenticated session-report reads.
// The query is indexed and cascades only expired analytics session events.
let lastPruned=0
async function pruneExpiredSessions(sql:ReturnType<typeof database>){
  if(Date.now()-lastPruned<3600000)return
  await sql`DELETE FROM portfolio_analytics.sessions WHERE started_at < now()-interval '30 days'`
  lastPruned=Date.now()
}
export async function recordSession(id:string,event:TrackEvent,headers:Headers,receivedAt:string,location?:LocationEstimate){
  const sql=database()
  const duration=event.type==='duration'
  const kind=duration?'duration':event.type==='action'?'action':'view'
  const action=event.type==='action'?event.action:null
  const seconds=duration?event.seconds:0
  const count=duration?0:1
  const country=location?.country??'Unknown'
  const city=location?.city??null
  const detail=location?JSON.stringify(location):null
  const device=deviceCategories(headers.get('user-agent')??'').device
  // Server-side clock; upsert and insert are atomic, capped per session.
  // Heartbeats add visible time but are not stored as individual events.
  await sql`
    WITH s AS (
      INSERT INTO portfolio_analytics.sessions(session_id,started_at,last_seen,country,city,device,visible_seconds,event_count,location_detail)
      VALUES (${id}::uuid,${receivedAt}::timestamptz,${receivedAt}::timestamptz,${country},${city},${device},${seconds},${count},${detail}::jsonb)
      ON CONFLICT(session_id) DO UPDATE SET
        started_at=LEAST(sessions.started_at,EXCLUDED.started_at),
        last_seen=GREATEST(sessions.last_seen,EXCLUDED.last_seen),
        city=CASE WHEN sessions.location_detail IS NULL AND EXCLUDED.location_detail IS NOT NULL THEN EXCLUDED.city ELSE sessions.city END,
        country=CASE WHEN sessions.location_detail IS NULL AND EXCLUDED.location_detail IS NOT NULL THEN EXCLUDED.country ELSE sessions.country END,
        location_detail=CASE
          WHEN sessions.location_detail IS NULL THEN EXCLUDED.location_detail
          WHEN NOT (sessions.location_detail ? 'displayEstimate')
            AND EXCLUDED.location_detail ? 'displayEstimate'
            AND sessions.location_detail=(EXCLUDED.location_detail-ARRAY['displayEstimate','alternativeEstimate','metroArea'])
          THEN EXCLUDED.location_detail
          WHEN sessions.location_detail ? 'displayEstimate'
            AND NOT (sessions.location_detail ? 'alternativeEstimate')
            AND EXCLUDED.location_detail ? 'alternativeEstimate'
            AND sessions.location_detail=(EXCLUDED.location_detail-ARRAY['alternativeEstimate','metroArea'])
          THEN EXCLUDED.location_detail
          ELSE sessions.location_detail END,
        visible_seconds=LEAST(86400,sessions.visible_seconds+EXCLUDED.visible_seconds),
        event_count=sessions.event_count+EXCLUDED.event_count
      WHERE sessions.started_at>now()-interval '24 hours'
        AND sessions.last_seen>now()-interval '30 minutes'
        AND sessions.event_count+EXCLUDED.event_count<=100
      RETURNING session_id
    )
    INSERT INTO portfolio_analytics.session_events(session_id,occurred_at,kind,page,action)
    SELECT session_id,${receivedAt}::timestamptz,${kind},${event.page},${action} FROM s WHERE ${kind}<>'duration'
  `
  // Retention cleanup failure must never interfere with visitor activity.
  try{await pruneExpiredSessions(sql)}catch{}
}
export type SessionEvent={id:string;time:string;kind:'view'|'action';page:PublicPage;action:Action|null}
export type VisitorSession={id:string;started:string;lastSeen:string;country:string;city:string|null;device:string;seconds:number;events:SessionEvent[];eventCount:number;activity:RecordedActivity[];activityCount:number;location:LocationEstimate|null;emailReports:EmailReport[];emailReportCount:number;shortReference:ShortVisitReference|null}
export async function getSessions(hours:number,filter:SessionFilter,page:number){
  const sql=database()
  try{await pruneExpiredSessions(sql)}catch{}
  const rows=await sql`
    SELECT s.session_id,s.started_at,s.last_seen,s.country,s.city,s.device,s.visible_seconds,s.event_count,s.activity_count,s.location_detail,ref.reference_day::text AS reference_day,ref.visit_number,
      COALESCE((
        SELECT jsonb_agg(jsonb_build_object('id',e.event_id,'time',e.occurred_at,'kind',e.kind,'page',e.page,'action',e.action) ORDER BY e.occurred_at,e.event_id)
        FROM portfolio_analytics.session_events e WHERE e.session_id=s.session_id
      ),'[]'::jsonb) AS events,
      COALESCE((
        SELECT jsonb_agg(jsonb_build_object('key',r.report_key,'kind',r.kind,'checkpoint',r.checkpoint,'createdAt',r.created_at,'completedAt',r.completed_at,'subject',r.subject,'httpStatus',r.http_status,'status',r.status) ORDER BY r.created_at DESC,r.report_key)
        FROM (SELECT report_key,kind,checkpoint,created_at,completed_at,subject,http_status,status FROM portfolio_analytics.session_email_reports
              WHERE session_id=s.session_id ORDER BY created_at DESC,report_key LIMIT 200) r
      ),'[]'::jsonb) AS email_reports,
      (SELECT count(*) FROM portfolio_analytics.session_email_reports r WHERE r.session_id=s.session_id) AS email_report_count
    FROM portfolio_analytics.sessions s LEFT JOIN portfolio_analytics.session_email_refs ref ON ref.session_id=s.session_id
    WHERE s.started_at>=now()-interval '30 days' AND s.last_seen>=now()-make_interval(hours=>${hours}::int)
      AND s.event_count>0
      AND (${filter}='all' OR EXISTS (
        SELECT 1 FROM portfolio_analytics.session_events e
        WHERE e.session_id=s.session_id AND e.kind='action' AND (${filter}='engaged' OR e.action=${filter})
      ) OR (${filter} IN ('engaged','project_click') AND EXISTS (
        SELECT 1 FROM portfolio_analytics.session_activity a WHERE a.session_id=s.session_id
        AND (a.detail->>'kind'='project_click' OR (${filter}='engaged' AND a.detail->>'kind'='navigation'))
      )))
    ORDER BY s.last_seen DESC,s.session_id DESC
    LIMIT 21 OFFSET ${(page-1)*20}
  `
  const activity=await getActivity(rows.slice(0,20).map(r=>String(r.session_id)))
  const sessions:VisitorSession[]=rows.slice(0,20).map(r=>({
    shortReference:r.visit_number==null?null:{day:String(r.reference_day),number:Number(r.visit_number)},
    id:String(r.session_id),started:new Date(r.started_at).toISOString(),lastSeen:new Date(r.last_seen).toISOString(),
    country:String(r.country),city:typeof r.city==='string'?r.city:null,device:String(r.device),seconds:Number(r.visible_seconds),eventCount:Number(r.event_count),
    location:(typeof r.location_detail==='string'?JSON.parse(r.location_detail):r.location_detail) as LocationEstimate|null,
    emailReports:(typeof r.email_reports==='string'?JSON.parse(r.email_reports):r.email_reports) as EmailReport[],emailReportCount:Number(r.email_report_count),
    activity:activity[String(r.session_id)]??[],activityCount:Number(r.activity_count),
    events:(typeof r.events==='string'?JSON.parse(r.events):r.events) as SessionEvent[],
  }))
  return {sessions,hasMore:rows.length>20}
}
