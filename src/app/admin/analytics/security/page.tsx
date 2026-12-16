import {getVisitAlerts,VISIT_ALERT_LIMIT} from '@/lib/analytics-visit-alert'
import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'
import {COOKIE} from '@/lib/analytics-auth'
import {authenticated,recoveryConfigured} from '@/lib/analytics-owner'
import AnalyticsHeader from '../AnalyticsHeader'
import s from '../overview.module.css'
import styles from '../analytics.module.css'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export const metadata={title:'Security | byraju.',robots:{index:false,follow:false,nocache:true}}
export default async function Security({searchParams}:{searchParams:Promise<{status?:string}>}){
  if(!await authenticated((await cookies()).get(COOKIE)?.value))redirect('/admin/analytics')
  const {status}=await searchParams
  const alerts=await getVisitAlerts().catch(()=>null)
  const messages:Record<string,string>={invalid_current:'Incorrect current password.',invalid_password:'Use at least 15 characters and matching passwords.',limited:'Too many attempts. Try again later.',unavailable:'Unable to complete this action.'}
  return <main className={s.page}><div className={s.shell}><AnalyticsHeader active="security" updatedAt={new Date().toISOString()}/>
    <section className={styles.card} style={{maxWidth:520,marginBottom:14}}><h2>Change password</h2><p className={styles.note}>Changing your password signs out all devices. Use at least 15 characters.</p>
    <form className={styles.form} method="post" action="/admin/analytics/auth">
      <input type="hidden" name="action" value="change"/>
      <label htmlFor="current">Current password</label><input id="current" type="password" name="current" autoComplete="current-password" required maxLength={256}/>
      <label htmlFor="password">New password</label><input id="password" type="password" name="password" autoComplete="new-password" required minLength={15} maxLength={256}/>
      <label htmlFor="confirm">Confirm new password</label><input id="confirm" type="password" name="confirm" autoComplete="new-password" required minLength={15} maxLength={256}/>
      {status&&messages[status]&&<p role="alert" className={styles.alert}>{messages[status]}</p>}
      <button type="submit">Change password</button>
    </form></section>
    <section className={styles.card} style={{maxWidth:520,marginBottom:14}}><h2>Recovery email</h2><p className={styles.note}>{recoveryConfigured()?'Password reset email is configured for your owner inbox.':'Email recovery setup is pending.'}</p><a className={styles.back} href="/admin/analytics/reset">Password recovery</a></section>
    <section className={styles.card} style={{maxWidth:520,marginBottom:14}}>
      <h2>Visit emails</h2>
      {alerts?<><p className={styles.note}>{alerts.enabled?(alerts.configured?'Enabled · email provider configured':'Enabled · email provider setup pending'):'Paused'}</p>
        <p className={styles.note}>Full session updates every 10 minutes while active, plus a final summary after a departure hint or about 2 minutes of inactivity. Up to {VISIT_ALERT_LIMIT} attempts per UTC day (updates stop at 60 to reserve room for final summaries). Sent to your owner inbox.</p>
        <p className={styles.note}>Today: {alerts.sent} accepted · {alerts.failed} failed/unconfirmed · {alerts.attempted}/{VISIT_ALERT_LIMIT} attempted</p>
        <p className={styles.note}><a className={styles.back} href="/admin/analytics/sessions">View per-visit email report history</a></p>
        {status==='alerts_saved'&&<p role="status" className={styles.note}>Notification preference saved.</p>}
        {status==='alerts_error'&&<p role="alert" className={styles.alert}>Unable to save notification preference.</p>}
        <form method="post" action="/admin/analytics/auth"><input type="hidden" name="action" value="visit_alerts"/><input type="hidden" name="enabled" value={String(!alerts.enabled)}/><button className={styles.logout} type="submit">{alerts.enabled?'Pause visit emails':'Enable visit emails'}</button></form>
      </>:<p className={styles.note}>Notification settings are unavailable.</p>}
    </section>
    <section className={styles.card} style={{maxWidth:520}}><h2>Devices</h2><p className={styles.note}>Revoke every signed-in device, including this one.</p><form method="post" action="/admin/analytics/auth"><input type="hidden" name="action" value="logout_all"/><button className={styles.logout} type="submit">Sign out all devices</button></form></section>
  </div></main>
}
