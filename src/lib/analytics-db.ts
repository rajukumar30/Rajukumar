import { neon } from '@neondatabase/serverless'
import type { Count, Engagement } from './analytics-model'
import { dateShift, type Period } from './analytics-range'

function database() {
  const url = process.env.ANALYTICS_DATABASE_URL
  if (!url) throw new Error('Analytics database is not configured')
  return neon(url)
}

export async function recordCounts(rows: Count[], engagement: Engagement[]) {
  const sql = database()
  const statements = []
  if (rows.length) statements.push(sql`
    INSERT INTO portfolio_analytics.daily_counts (day,kind,bucket,label,views,visits)
    SELECT (now() AT TIME ZONE 'UTC')::date, r.kind, r.bucket, r.label, r.views, r.visits
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
      AS r(kind text,bucket text,label text,views bigint,visits bigint)
    ON CONFLICT (day,kind,bucket) DO UPDATE
      SET views = daily_counts.views + EXCLUDED.views,
          visits = daily_counts.visits + EXCLUDED.visits
  `)
  if (engagement.length) statements.push(sql`
    INSERT INTO portfolio_analytics.daily_engagement (day,kind,bucket,label,value,samples)
    SELECT (now() AT TIME ZONE 'UTC')::date,r.kind,r.bucket,r.label,r.value,r.samples
    FROM jsonb_to_recordset(${JSON.stringify(engagement)}::jsonb) AS r(kind text,bucket text,label text,value bigint,samples bigint)
    ON CONFLICT (day,kind,bucket) DO UPDATE SET value=daily_engagement.value+EXCLUDED.value,samples=daily_engagement.samples+EXCLUDED.samples
  `)
  await sql.transaction(statements)
}

// No IP storage for login attempts: a global, short, bounded attempt window.
export async function allowLoginAttempt() {
  const sql = database()
  const rows = await sql`
    INSERT INTO portfolio_analytics.login_window (singleton, started_at, attempts)
    VALUES (true, now(), 1)
    ON CONFLICT (singleton) DO UPDATE SET
      attempts = CASE WHEN login_window.started_at < now() - interval '10 minutes' THEN 1
        ELSE LEAST(login_window.attempts + 1, 21) END,
      started_at = CASE WHEN login_window.started_at < now() - interval '10 minutes'
        THEN now() ELSE login_window.started_at END
    RETURNING attempts
  `
  return Number(rows[0]?.attempts) <= 20
}

export type Bucket = {name:string;views:number;visits:number}
export async function getAnalytics(p:Period) {
  const sql=database()
  const [daily,groups,engagement]=await Promise.all([
    sql`SELECT to_char(day,'YYYY-MM-DD') AS date,views,visits FROM portfolio_analytics.daily_counts WHERE kind='total' AND day BETWEEN ${p.previousFrom}::date AND ${p.to}::date ORDER BY day`,
    sql`SELECT kind,bucket,label,sum(views) AS views,sum(visits) AS visits FROM portfolio_analytics.daily_counts WHERE day BETWEEN ${p.from}::date AND ${p.to}::date GROUP BY kind,bucket,label ORDER BY sum(views) DESC,sum(visits) DESC`,
    sql`SELECT CASE WHEN day >= ${p.from}::date THEN 'current' ELSE 'previous' END AS period,kind,bucket,label,sum(value) AS value,sum(samples) AS samples FROM portfolio_analytics.daily_engagement WHERE day BETWEEN ${p.previousFrom}::date AND ${p.to}::date GROUP BY 1,kind,bucket,label ORDER BY sum(value) DESC`,
  ])
  const dailyMap=new Map(daily.map(r=>[String(r.date),r]))
  const timeline=Array.from({length:p.days},(_,i)=>{
    const date=dateShift(p.from,i)
    return {date,views:Number(dailyMap.get(date)?.views??0),visits:Number(dailyMap.get(date)?.visits??0)}
  })
  const previousDaily=daily.filter(r=>String(r.date)<p.from)
  const counts=(rows:{views:unknown;visits:unknown}[])=>({views:rows.reduce((s,r)=>s+Number(r.views),0),visits:rows.reduce((s,r)=>s+Number(r.visits),0)})
  const breakdown=(kind:string):Bucket[]=>groups.filter(r=>r.kind===kind).map(r=>({name:String(r.label),views:Number(r.views),visits:Number(r.visits)}))
  const newBreakdown=(kind:string):Bucket[]=>engagement.filter(r=>r.period==='current'&&r.kind===kind).map(r=>({name:String(r.label),views:Number(r.value),visits:0})).sort((a,b)=>b.views-a.views)
  function privacyGroup(items:Bucket[],unknown:string,other:string){
    const result:Bucket[]=[]
    const small={name:other,views:0,visits:0}
    for(const c of items){if(c.views<3&&c.name!==unknown){small.views+=c.views;small.visits+=c.visits}else result.push(c)}
    if(small.views)result.push(small)
    return result.sort((a,b)=>b.views-a.views)
  }
  const names=new Intl.DisplayNames(['en'],{type:'region'})
  const countries=breakdown('country').map(c=>{let name=c.name;try{if(name!=='Unknown')name=names.of(name)??name}catch{};return {...c,name}})
  function metric(period:string,kind:string,bucket:string){
    const r=engagement.find(r=>r.period===period&&r.kind===kind&&r.bucket===bucket)
    return {value:Number(r?.value??0),samples:Number(r?.samples??0)}
  }
  function activity(period:string){
    const duration=metric(period,'duration','all')
    return {downloads:metric(period,'action','resume_download').value,hire:metric(period,'action','hire_me').value,avgSeconds:duration.samples?duration.value/duration.samples:null,durationSamples:duration.samples}
  }
  return {
    ...counts(timeline),...activity('current'),
    previous:{...counts(previousDaily.map(r=>({views:r.views,visits:r.visits}))),...activity('previous')},
    timeline,countries,cities:privacyGroup(breakdown('city'),'Unknown city','Other / low-volume cities'),pages:breakdown('page'),
    sources:breakdown('source').sort((a,b)=>b.visits-a.visits),regions:privacyGroup(newBreakdown('region'),'Unknown region','Other / low-volume regions'),
    devices:newBreakdown('device'),browsers:newBreakdown('browser'),os:newBreakdown('os'),actions:newBreakdown('action'),
  }
}
