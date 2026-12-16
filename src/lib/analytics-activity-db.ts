import {neon} from '@neondatabase/serverless'
import {ACTIVITY_CAP,type ActivityEntry,type RecordedActivity} from './analytics-activity'
import type {PublicPage} from './analytics-model'
const db=()=>neon(process.env.ANALYTICS_DATABASE_URL!)
export async function recordActivity(id:string,page:PublicPage,events:ActivityEntry[],receivedAt:string){
  // No session creation from an activity packet; only an existing, fresh session can receive it.
  // Serializing the counter update on the session row makes the cap concurrency-safe.
  const sql=db()
  const result=await sql`
    WITH claimed AS (
      UPDATE portfolio_analytics.sessions SET activity_count=activity_count+${events.length},
        last_seen=GREATEST(last_seen,${receivedAt}::timestamptz)
      WHERE session_id=${id}::uuid AND started_at>now()-interval '24 hours'
        AND last_seen>now()-interval '30 minutes' AND activity_count+${events.length}<=${ACTIVITY_CAP}
      RETURNING session_id
    )
    INSERT INTO portfolio_analytics.session_activity(session_id,occurred_at,page,detail)
    SELECT claimed.session_id,${receivedAt}::timestamptz-make_interval(secs=>(e.value->>'agoMs')::double precision/1000),
      ${page},e.value-'agoMs'
    FROM claimed CROSS JOIN jsonb_array_elements(${JSON.stringify(events)}::jsonb) e
    RETURNING event_id
  `
  return result.length>0
}
export async function getActivity(sessionIds:string[]):Promise<Record<string,RecordedActivity[]>>{
  if(!sessionIds.length)return {}
  const rows=await db()`SELECT session_id::text AS session_id,event_id::text AS id,occurred_at,page,detail
    FROM portfolio_analytics.session_activity WHERE session_id IN (SELECT value::uuid FROM jsonb_array_elements_text(${JSON.stringify(sessionIds)}::jsonb))
    ORDER BY occurred_at,event_id`
  const result:Record<string,RecordedActivity[]>={}
  for(const row of rows){
    (result[String(row.session_id)]??=[]).push({id:String(row.id),time:new Date(row.occurred_at).toISOString(),page:String(row.page),activity:row.detail})
  }
  return result
}
