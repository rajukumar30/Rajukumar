import AutoRefresh from './AutoRefresh'
import styles from './header.module.css'
const timeFmt=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',hour12:true})
export default function AnalyticsHeader({active,updatedAt}:{active:'overview'|'sessions'|'security';updatedAt:string}){
  return <>
    <div className={styles.topbar}>
      <a href="/" className={styles.brand}>byraju<span>.</span></a>
      <nav aria-label="Analytics navigation" className={styles.navigation}>
        <a href="/admin/analytics" aria-current={active==='overview'?'page':undefined}>Overview</a>
        <a href="/admin/analytics/sessions" aria-current={active==='sessions'?'page':undefined}>Sessions</a>
      <a href="/admin/analytics/security" aria-current={active==='security'?'page':undefined}>Security</a></nav>
      <form action="/admin/analytics/auth" method="post"><input type="hidden" name="action" value="logout"/><button className={styles.signout} type="submit">Sign out</button></form>
    </div>
    <div className={styles.heading}><h1>{active==='overview'?'Analytics':active==='sessions'?'Visitor sessions':'Security'}<span>.</span></h1>{active!=='security'&&<AutoRefresh updated={timeFmt.format(new Date(updatedAt))} zone="IST" compact/>}</div>
  </>
}
