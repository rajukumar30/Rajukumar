import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

export const COOKIE = 'byraju_analytics_admin'
const LIFETIME = 12 * 60 * 60

export function configured() {
  return !!(process.env.ANALYTICS_ADMIN_PASSWORD_HASH && process.env.ANALYTICS_SESSION_SECRET && process.env.ANALYTICS_DATABASE_URL)
}

export function verifyPassword(password: string) {
  const [salt, hash] = (process.env.ANALYTICS_ADMIN_PASSWORD_HASH ?? '').split(':')
  if (!salt || !hash || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{64}$/.test(hash) || password.length > 256) return false
  const candidate = scryptSync(password, Buffer.from(salt,'hex'),32)
  return timingSafeEqual(candidate,Buffer.from(hash,'hex'))
}

function signature(payload: string) {
  return createHmac('sha256',process.env.ANALYTICS_SESSION_SECRET ?? '').update(payload).digest('hex')
}

export function newSession() {
  if (!configured()) throw new Error('Analytics login disabled')
  const payload = `${Math.floor(Date.now()/1000)+LIFETIME}.${randomBytes(16).toString('hex')}`
  return payload + '.' + signature(payload)
}

export function verifySession(token: string | undefined) {
  if (!configured() || !token || token.length > 150) return false
  const [expiry,nonce,mac,...rest] = token.split('.')
  if (rest.length || !/^\d{10}$/.test(expiry) || !/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(mac)) return false
  const now = Math.floor(Date.now()/1000)
  if (Number(expiry) <= now || Number(expiry) > now + LIFETIME + 5) return false
  return timingSafeEqual(Buffer.from(mac,'hex'),Buffer.from(signature(expiry+'.'+nonce),'hex'))
}

export function cookieOptions(maxAge: number) {
  return {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/admin/analytics',maxAge}
}

export const sessionLifetime = LIFETIME
