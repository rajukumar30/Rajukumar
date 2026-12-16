import { authenticated } from '@/lib/analytics-owner'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { configured, COOKIE } from '@/lib/analytics-auth'
import { getAnalytics } from '@/lib/analytics-db'
import { parsePeriod } from '@/lib/analytics-range'
import OverviewView from './OverviewView'
import styles from './analytics.module.css'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const metadata: Metadata = {
  title:'Private Analytics | byraju.',
  robots:{index:false,follow:false,nocache:true},
}
type Props = {searchParams: Promise<{days?: string; from?: string; to?: string; error?: string; status?:string}>}
function Logo() {
  return <a className={styles.logo} href="/">byraju<span>.</span></a>
}
function Login({error}:{error?:string}) {
  const errors: Record<string,string> = {invalid:'Incorrect password. Try again.',limited:'Too many login attempts. Please wait 10 minutes.',unavailable:'Analytics is temporarily unavailable.',reset_success:'Password reset. Sign in with your new password.',changed:'Password updated. Sign in again.',signed_out:'All devices were signed out.'}
  return <main className={styles.loginPage}>
    <Logo/>
    <section className={styles.login}>
      <div className={styles.lock} aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></svg>
      </div>
      <h1>Private analytics<span>.</span></h1>
      <p>Enter your owner password to view portfolio traffic.</p>
      {!configured() ? <p role="status" className={styles.alert}>Owner login is not configured.</p> :
      <form action="/admin/analytics/auth" method="post" className={styles.form}>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required maxLength={256} autoComplete="current-password" placeholder="Enter your password"/>
        {error && errors[error] && <p role="alert" className={styles.alert}>{errors[error]}</p>}
        <label className={styles.remember}><input type="checkbox" name="remember"/> Remember this device for 30 days</label><button type="submit">Sign in</button>
      </form>}
      <a className={styles.back} href="/admin/analytics/reset">Forgot password?</a><br/><a className={styles.back} href="/">Back to portfolio</a>
    </section>
  </main>
}
export default async function AnalyticsPage({searchParams}:Props){
  const query=await searchParams
  const cookieStore=await cookies()
  if(!await authenticated(cookieStore.get(COOKIE)?.value))return <Login error={query.status??query.error}/>
  const p=parsePeriod(query)
  const today=new Date().toISOString().slice(0,10)
  let data:Awaited<ReturnType<typeof getAnalytics>>|null=null
  try{data=await getAnalytics(p)}catch{}
  return <OverviewView period={p} data={data} today={today} updatedAt={new Date().toISOString()}/>
}
