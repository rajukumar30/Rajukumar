import {recoveryConfigured} from '@/lib/analytics-owner'
import ResetForm from './ResetForm'
import styles from '../analytics.module.css'
export const dynamic='force-dynamic'
export const runtime='nodejs'
// Native form POSTs need the exact same-origin Origin header for CSRF validation.
// Same-origin still suppresses third-party referrers; fragments never enter Referer.
export const metadata={title:'Password recovery | byraju.',robots:{index:false,follow:false,nocache:true},referrer:'same-origin' as const}
export default async function ResetPage({searchParams}:{searchParams:Promise<{status?:string}>}){
  return <main className={styles.loginPage}><a className={styles.logo} href="/">byraju<span>.</span></a><section className={styles.login}><ResetForm ready={recoveryConfigured()} status={(await searchParams).status}/><a className={styles.back} href="/admin/analytics">Back to sign in</a></section></main>
}
