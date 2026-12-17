import { neon } from '@neondatabase/serverless'
import { configured, opaqueToken, tokenDigest, validOpaqueToken, verifySession, verifyPassword, hashPassword, sessionLifetime, rememberedLifetime } from './analytics-auth'
const db=()=>neon(process.env.ANALYTICS_DATABASE_URL!)
type Purpose='login'|'reset_request'|'reset_submit'|'change'
export async function limit(purpose:Purpose){
  const bounds={login:[8,600],reset_request:[3,3600],reset_submit:[8,900],change:[6,600]} as const
  const [max,seconds]=bounds[purpose]
  const r=await db()`INSERT INTO portfolio_analytics.admin_rate_windows(purpose,started_at,attempts) VALUES(${purpose},now(),1)
    ON CONFLICT(purpose) DO UPDATE SET attempts=CASE WHEN admin_rate_windows.started_at<now()-make_interval(secs=>${seconds}::int) THEN 1 ELSE LEAST(admin_rate_windows.attempts+1,${max+1}) END,
    started_at=CASE WHEN admin_rate_windows.started_at<now()-make_interval(secs=>${seconds}::int) THEN now() ELSE admin_rate_windows.started_at END RETURNING attempts`
  return Number(r[0]?.attempts)<=max
}
async function pruneAuth(){
  const sql=db()
  try{await sql.transaction([sql`DELETE FROM portfolio_analytics.admin_sessions WHERE expires_at<now()`,sql`DELETE FROM portfolio_analytics.admin_resets WHERE expires_at<now()`])}catch{}
}
async function credentials(){
  const r=await db()`SELECT version,password_hash FROM portfolio_analytics.admin_credentials WHERE singleton=true`
  if(!r[0])throw new Error('Missing owner credentials')
  return {version:String(r[0].version),hash:r[0].password_hash?String(r[0].password_hash):process.env.ANALYTICS_ADMIN_PASSWORD_HASH??''}
}
export async function authenticated(token:string|undefined){
  if(!configured()||!token)return false
  try{
    const sql=db()
    const legacy=verifySession(token)
    if(!legacy&&!validOpaqueToken(token))return false
    const digest=tokenDigest(token,'session')
    // Import a still-valid legacy cookie only before any password change / global signout.
    if(legacy){
      const expiry=Number(token.split('.')[0])
      await sql`INSERT INTO portfolio_analytics.admin_sessions(token_hash,version,expires_at)
        SELECT ${digest},version,to_timestamp(${expiry}::double precision) FROM portfolio_analytics.admin_credentials WHERE singleton=true AND version=1
        ON CONFLICT(token_hash) DO NOTHING`
    }
    const r=await sql`SELECT 1 FROM portfolio_analytics.admin_sessions s JOIN portfolio_analytics.admin_credentials c ON c.singleton=true AND c.version=s.version
      WHERE s.token_hash=${digest} AND s.revoked_at IS NULL AND s.expires_at>now()`
    return r.length===1
  }catch{return false}
}
export async function signIn(password:string,remember:boolean){
  const c=await credentials()
  if(!verifyPassword(password,c.hash))return null
  const token=opaqueToken(),lifetime=remember?rememberedLifetime:sessionLifetime
  const r=await db()`INSERT INTO portfolio_analytics.admin_sessions(token_hash,version,expires_at)
    SELECT ${tokenDigest(token,'session')},version,now()+make_interval(secs=>${lifetime}::int) FROM portfolio_analytics.admin_credentials WHERE singleton=true AND version=${c.version}::bigint RETURNING token_hash`
  if(!r.length)return null
  await pruneAuth()
  return {token,lifetime}
}
export async function signOut(token:string|undefined){
  if(!token||!await authenticated(token))return
  await db()`UPDATE portfolio_analytics.admin_sessions SET revoked_at=now() WHERE token_hash=${tokenDigest(token,'session')}`
}
export async function signOutAll(token:string){
  const r=await db()`UPDATE portfolio_analytics.admin_credentials c SET version=version+1 WHERE singleton=true AND EXISTS(
    SELECT 1 FROM portfolio_analytics.admin_sessions s WHERE s.token_hash=${tokenDigest(token,'session')} AND s.version=c.version AND s.revoked_at IS NULL AND s.expires_at>now()) RETURNING version`
  return !!r.length
}
export async function changePassword(token:string,current:string,password:string){
  const c=await credentials()
  if(!verifyPassword(current,c.hash))return false
  const hash=hashPassword(password)
  const r=await db()`UPDATE portfolio_analytics.admin_credentials c SET password_hash=${hash},version=version+1
    WHERE singleton=true AND version=${c.version}::bigint AND EXISTS(SELECT 1 FROM portfolio_analytics.admin_sessions s WHERE s.token_hash=${tokenDigest(token,'session')} AND s.version=c.version AND s.revoked_at IS NULL AND s.expires_at>now()) RETURNING version`
  return !!r.length
}
export function recoveryConfigured(){return Boolean(process.env.RESEND_API_KEY&&process.env.ANALYTICS_OWNER_EMAIL&&process.env.ANALYTICS_RESET_FROM)}
export async function requestReset(){
  if(!recoveryConfigured())return false
  await pruneAuth()
  const token=opaqueToken(),digest=tokenDigest(token,'reset')
  const c=await credentials()
  const sql=db()
  const r=await sql`INSERT INTO portfolio_analytics.admin_resets(token_hash,version,expires_at)
    SELECT ${digest},version,now()+interval '15 minutes' FROM portfolio_analytics.admin_credentials WHERE singleton=true AND version=${c.version}::bigint RETURNING token_hash`
  if(!r.length)return false
  const url='https://www.byraju.in/admin/analytics/reset#token='+token
  try{
    const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.ANALYTICS_RESET_FROM,to:[process.env.ANALYTICS_OWNER_EMAIL],subject:'Reset your byraju analytics password',text:'A password reset was requested for your private byraju analytics dashboard. Open this link within 15 minutes: '+url+'\n\nIf you did not request this, ignore the email. Your password has not changed.'}),cache:'no-store',signal:AbortSignal.timeout(10000)})
    if(result.ok)return true
    console.warn('analytics reset email rejected', {httpStatus:result.status})
  }catch{console.warn('analytics reset email delivery unconfirmed')}
  // Invalidate only this unsent reset token. Never log its raw value or the email payload.
  await sql`UPDATE portfolio_analytics.admin_resets SET used_at=now() WHERE token_hash=${digest}`
  return false
}
export async function resetPassword(token:string,password:string){
  if(!validOpaqueToken(token))return false
  const digest=tokenDigest(token,'reset'),sql=db()
  const valid=await sql`SELECT 1 FROM portfolio_analytics.admin_resets r JOIN portfolio_analytics.admin_credentials c ON c.singleton=true AND c.version=r.version WHERE r.token_hash=${digest} AND r.used_at IS NULL AND r.expires_at>now()`
  if(!valid.length)return false
  const hash=hashPassword(password)
  const result=await sql`WITH consumed AS (
    UPDATE portfolio_analytics.admin_resets r SET used_at=now()
    WHERE r.token_hash=${digest} AND used_at IS NULL AND expires_at>now()
    AND EXISTS(SELECT 1 FROM portfolio_analytics.admin_credentials c WHERE c.singleton=true AND c.version=r.version)
    RETURNING version
  ) UPDATE portfolio_analytics.admin_credentials c SET password_hash=${hash},version=version+1
   WHERE singleton=true AND version=(SELECT version FROM consumed) RETURNING version`
  return !!result.length
}
