import { neon } from '@neondatabase/serverless'
import type { Count } from './analytics-model'

function database() {
  const url = process.env.ANALYTICS_DATABASE_URL
  if (!url) throw new Error('Analytics database is not configured')
  return neon(url)
}

export async function recordCounts(rows: Count[]) {
  const sql = database()
  await sql`
    INSERT INTO portfolio_analytics.daily_counts (day,kind,bucket,label,views,visits)
    SELECT (now() AT TIME ZONE 'UTC')::date, r.kind, r.bucket, r.label, r.views, r.visits
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
      AS r(kind text,bucket text,label text,views bigint,visits bigint)
    ON CONFLICT (day,kind,bucket) DO UPDATE
      SET views = daily_counts.views + EXCLUDED.views,
          visits = daily_counts.visits + EXCLUDED.visits
  `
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

type Bucket = { name: string; views: number; visits: number }

export async function getAnalytics(days: 7 | 30 | 90) {
  const sql = database()
  const [daily, groups] = await Promise.all([
    sql`
      SELECT to_char(day, 'YYYY-MM-DD') AS date, views, visits
      FROM portfolio_analytics.daily_counts
      WHERE kind = 'total' AND day >= (now() AT TIME ZONE 'UTC')::date - (${days}::int - 1)
      ORDER BY day
    `,
    sql`
      SELECT kind, bucket, label, sum(views) AS views, sum(visits) AS visits
      FROM portfolio_analytics.daily_counts
      WHERE day >= (now() AT TIME ZONE 'UTC')::date - (${days}::int - 1)
      GROUP BY kind, bucket, label
      ORDER BY sum(views) DESC, sum(visits) DESC
    `,
  ])
  const dailyMap = new Map(daily.map(r => [String(r.date), r]))
  const now = new Date()
  const timeline = Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate() - days + 1 + index)).toISOString().slice(0,10)
    return { date, views:Number(dailyMap.get(date)?.views ?? 0), visits:Number(dailyMap.get(date)?.visits ?? 0) }
  })
  const breakdown = (kind: string): Bucket[] => groups.filter(r => r.kind === kind).map(r => ({
    name:String(r.label),views:Number(r.views),visits:Number(r.visits),
  }))
  const cities: Bucket[] = []
  const small: Bucket = {name:'Other / low-volume cities', views:0, visits:0}
  for (const c of breakdown('city')) {
    if (c.views < 3 && c.name !== 'Unknown city') { small.views += c.views; small.visits += c.visits }
    else cities.push(c)
  }
  if (small.views) cities.push(small)
  cities.sort((a,b)=>b.views-a.views)
  const regionNames = new Intl.DisplayNames(['en'], {type:'region'})
  const countries = breakdown('country').map(c => {
    let name = c.name
    if (name !== 'Unknown') { try { name = regionNames.of(name) ?? name } catch {} }
    return {...c,name}
  })
  return {
    views:timeline.reduce((s,d)=>s+d.views,0), visits:timeline.reduce((s,d)=>s+d.visits,0),
    timeline, countries, cities, pages:breakdown('page'),
    sources:breakdown('source').sort((a,b)=>b.visits-a.visits),
  }
}
