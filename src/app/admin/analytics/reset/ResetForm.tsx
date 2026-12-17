'use client'
import {useEffect,useState} from 'react'
import styles from '../analytics.module.css'
export default function ResetForm({ready,status}:{ready:boolean;status?:string}){
  const [token,setToken]=useState('')
  const [localError,setLocalError]=useState('')
  const [pending,setPending]=useState(false)
  useEffect(()=>{
    const value=new URLSearchParams(location.hash.slice(1)).get('token')??''
    if(/^[a-f0-9]{64}$/.test(value)){setToken(value);history.replaceState(null,'',location.pathname)}
  },[])
  const messages:Record<string,string>={sent:'Reset email accepted for delivery. Check your inbox and spam folder. The link expires in 15 minutes.',delivery_failed:'The email could not be delivered. Please check the recovery email setup.',recovery_unavailable:'Email recovery is not configured yet.',limited:'Too many attempts. Reset link requests are limited to 3 per hour. Please wait before trying again.',expired:'This link is expired or already used. Request a new one.',invalid_password:'Passwords must match and contain at least 15 characters. Request a fresh reset link.',unavailable:'Recovery is temporarily unavailable. Please try again later.'}
  return <>
    <h1>{token?'Set new password':'Password recovery'}<span>.</span></h1>
    <p>{token?'Use at least 15 characters. Resetting signs out all devices.':'A one-time link will be sent only to your configured owner email.'}</p>
    {!!status&&messages[status]&&<p role="status" className={styles.alert} style={{marginTop:12}}>{messages[status]}</p>}
    {token?<form method="post" action="/admin/analytics/auth" className={styles.form} onSubmit={e=>{
      const form=new FormData(e.currentTarget)
      if(pending){e.preventDefault();return}
      if(form.get('password')!==form.get('confirm')){e.preventDefault();setLocalError('Passwords must match.');return}
      setLocalError('');setPending(true)
    }}>
      <input type="hidden" name="action" value="reset"/><input type="hidden" name="token" value={token}/>
      <label htmlFor="password">New password</label><input id="password" name="password" type="password" minLength={15} maxLength={256} required autoComplete="new-password"/>
      <label htmlFor="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" minLength={15} maxLength={256} required autoComplete="new-password"/>
      {localError&&<p className={styles.alert} role="alert">{localError}</p>}<button type="submit" disabled={pending}>{pending?'Resetting…':'Reset password'}</button>
    </form>:<form method="post" action="/admin/analytics/auth" className={styles.form} onSubmit={e=>{if(pending){e.preventDefault();return}setPending(true)}}><input type="hidden" name="action" value="reset_request"/>{!ready&&<p>Email delivery setup is still pending.</p>}<button type="submit" disabled={!ready||pending}>{pending?'Sending…':'Send reset link'}</button></form>}
  </>
}
