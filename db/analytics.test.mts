import assert from 'node:assert/strict'
import { createHash, randomBytes, scryptSync } from 'node:crypto'
import { aggregateRows, allowedOrigin, isTrackEvent, referrerSource } from '../src/lib/analytics-model.ts'
import { configured, newSession, verifyPassword, verifySession } from '../src/lib/analytics-auth.ts'
const event={page:'/resume',visit:true,source:'LinkedIn'} as const
assert(isTrackEvent(event))
assert(!isTrackEvent({...event,page:'/admin/analytics'}))
assert(!isTrackEvent({...event,source:'https://example.com/secret'}))
assert(!isTrackEvent({...event,visit:'yes'}))
assert.equal(referrerSource('https://www.linkedin.com/jobs/view/1?secret=abc','www.byraju.in'),'LinkedIn')
assert.equal(referrerSource('https://notlinkedin.com/?private=1','www.byraju.in'),'Other external')
assert.equal(referrerSource('https://www.byraju.in/projects','www.byraju.in'),'Direct / unknown')
assert.equal(referrerSource('https://www.google.co.in/search?q=secret','www.byraju.in'),'Google')
const geo=aggregateRows(event,new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-country-region':'UP','x-vercel-ip-city':'Greater%20Noida','x-forwarded-for':'192.0.2.123'}))
assert.equal(geo.find(row=>row.kind==='city')?.label,'Greater Noida, UP, IN')
assert(!JSON.stringify(geo).includes('192.0.2.123'))
assert.equal(aggregateRows({...event,visit:false},new Headers()).some(r=>r.kind==='source'),false)
assert.equal(aggregateRows(event,new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-city':'<script>hello</script>'})).find(r=>r.kind==='city')?.label,'Unknown city')
assert(allowedOrigin(new Request('https://www.byraju.in/api',{headers:{origin:'https://www.byraju.in','sec-fetch-site':'same-origin'}})))
assert(!allowedOrigin(new Request('https://www.byraju.in/api',{headers:{origin:'https://other.example'}})))
const password='test-only-password-for-unit-tests'
const salt=randomBytes(16)
process.env.ANALYTICS_ADMIN_PASSWORD_HASH=salt.toString('hex')+':'+scryptSync(password,salt,32).toString('hex')
process.env.ANALYTICS_SESSION_SECRET=randomBytes(48).toString('hex')
process.env.ANALYTICS_DATABASE_URL='postgresql://test-only'
assert(configured())
assert(verifyPassword(password))
assert(!verifyPassword('wrong'))
const session=newSession()
assert(verifySession(session))
assert(!verifySession(undefined))
assert(!verifySession(session.slice(0,-1)+(session.endsWith('0')?'1':'0')))
assert(!verifySession('9999999999.'+'0'.repeat(32)+'.'+'0'.repeat(64)))
delete process.env.ANALYTICS_SESSION_SECRET
assert(!verifySession(session))
console.log('PASS: event validation, referrer minimization, location sanitization, no IP data, origin checks and password/session integrity.')
