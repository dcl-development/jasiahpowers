// Spam defenses for POST /api/booking. Each check is small and separate so the route reads
// top to bottom: same-site, size, honeypot, rate limit, Turnstile, then field checks.

export const BOOKING_MAX_BODY_BYTES = 16_384
export const BOOKING_MIN_SUBMIT_MS = 3_000

export { HONEYPOT_FIELD } from './booking.js'

/**
 * True when the request came from this site. Browsers always send Origin on a fetch POST,
 * so a different host means another site is posting the form. No Origin (curl, server
 * scripts) is left to the honeypot, rate limit and Turnstile.
 */
export function isSameOrigin(request) {
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
  try {
    return Boolean(host) && new URL(origin).host === host
  } catch {
    return false
  }
}

/** Vercel sets x-real-ip to the caller's address; x-forwarded-for is the fallback. */
export function clientIp(request) {
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return 'unknown'
}

// Best effort: this lives in one server instance's memory, so it resets on a cold start and
// isn't shared between instances. It still stops one script from looping on a warm instance.
const RATE_WINDOWS = [
  { ms: 10 * 60 * 1000, max: 5 },
  { ms: 24 * 60 * 60 * 1000, max: 20 },
]
const MAX_TRACKED_IPS = 5_000
const hits = new Map()

/** Records one attempt for this IP and returns whether it is over a limit. */
export function isRateLimited(ip, now = Date.now()) {
  const longest = RATE_WINDOWS[RATE_WINDOWS.length - 1].ms
  const recent = (hits.get(ip) || []).filter((t) => now - t < longest)
  const limited = RATE_WINDOWS.some(
    ({ ms, max }) => recent.filter((t) => now - t < ms).length >= max
  )
  if (!limited) recent.push(now)
  hits.delete(ip)
  hits.set(ip, recent)
  // Drop the least recently seen IPs so the map can't grow without bound.
  while (hits.size > MAX_TRACKED_IPS) hits.delete(hits.keys().next().value)
  return limited
}

export function resetRateLimitForTests() {
  hits.clear()
}

/** Too fast to be a person typing. A soft sign only: it flags the email, never drops it. */
export function submittedTooFast(startedAt, now = Date.now()) {
  const ts = Number(startedAt)
  if (!Number.isFinite(ts) || ts <= 0) return false
  return now - ts < BOOKING_MIN_SUBMIT_MS
}

/**
 * Checks the optional date. It must be a real calendar day (2026-02-31 is rejected, not rolled
 * over to March 3) and not in the past. The server runs in UTC, so yesterday's UTC date is the
 * earliest allowed; that keeps "today" valid for someone in the US late in the evening.
 */
export function validateBookingDate(date, now = Date.now()) {
  if (!date) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Use a valid date.'
  const [year, month, day] = date.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    return 'Use a valid date.'
  }
  const min = new Date(now - 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  if (date < min) return 'Pick today or a future date.'
  return null
}

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/** Turnstile is on only when both keys are set, so the form keeps working before setup. */
export function turnstileEnabled() {
  return Boolean(
    process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  )
}

/**
 * 'ok', 'failed' (Cloudflare says no, or no token was sent) or 'unavailable' (Cloudflare
 * couldn't be reached). The route treats 'unavailable' differently so a Cloudflare outage
 * sends real people to the email fallback instead of silently losing them.
 */
export async function verifyTurnstile(token, ip, fetchImpl = fetch) {
  if (typeof token !== 'string' || !token || token.length > 2048) return 'failed'
  const form = new URLSearchParams({
    secret: process.env.TURNSTILE_SECRET_KEY || '',
    response: token,
  })
  if (ip && ip !== 'unknown') form.set('remoteip', ip)
  try {
    const res = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(8_000),
    })
    if (!res.ok) return 'unavailable'
    const data = await res.json()
    return data && data.success === true ? 'ok' : 'failed'
  } catch {
    return 'unavailable'
  }
}
