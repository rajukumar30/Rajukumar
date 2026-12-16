import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

export const COOKIE = 'byraju_analytics_admin'
const LIFETIME = 12 * 60 * 60

export function configured() {
  return !!(process.env.ANALYTICS_ADMIN_PASSWORD_HASH && process.env.ANALYTICS_SESSION_SECRET && process.env.ANALYTICS_DATABASE_URL)
}

export function verifyPassword(password: string, stored=process.env.ANALYTICS_ADMIN_PASSWORD_HASH ?? '') {
  const modern=stored.startsWith('scrypt2:')
  const [salt, hash] = (modern?stored.slice(8):stored).split(':')
  if (!salt || !hash || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{64}$/.test(hash) || password.length > 256) return false
  const candidate = modern?scryptSync(password,Buffer.from(salt,'hex'),32,{N:32768,r:8,p:3,maxmem:64*1024*1024}):scryptSync(password, Buffer.from(salt,'hex'),32)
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

export const rememberedLifetime=30*24*60*60
export function validNewPassword(password:string){
  return password.length>=15&&password.length<=256
}
export function hashPassword(password:string){
  if(!validNewPassword(password))throw new Error('Invalid password length')
  const salt=randomBytes(16)
  const hash=scryptSync(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})
  return 'scrypt2:'+salt.toString('hex')+':'+hash.toString('hex')
}
export function opaqueToken(){return randomBytes(32).toString('hex')}
export function validOpaqueToken(value:unknown):value is string{return typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)}
export function tokenDigest(token:string,purpose:'session'|'reset'){
  if(!process.env.ANALYTICS_SESSION_SECRET)throw new Error('Authentication is not configured')
  return createHmac('sha256',process.env.ANALYTICS_SESSION_SECRET).update(purpose+':'+token).digest('hex')
}
