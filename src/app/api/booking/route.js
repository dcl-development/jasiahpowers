import { Resend } from 'resend'
import { sanityFetch } from '@/lib/sanity'
import { siteSettingsQuery } from '@/lib/queries'
import { bookingTypes } from '@/lib/site'
import {
  BOOKING_MAX_BODY_BYTES,
  HONEYPOT_FIELD,
  clientIp,
  isRateLimited,
  isSameOrigin,
  submittedTooFast,
  turnstileEnabled,
  validateBookingDate,
  verifyTurnstile,
} from '@/lib/bookingGuard'

const DEFAULT_TO = 'jasiahsteez@gmail.com'
const DEFAULT_FROM = 'onboarding@resend.dev'

function clean(value, max) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max)
}

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: 'Invalid request.' }, { status: 403 })
  }

  const declaredLength = Number(request.headers.get('content-length') || 0)
  if (declaredLength > BOOKING_MAX_BODY_BYTES) {
    return Response.json({ error: 'That request is too large.' }, { status: 413 })
  }

  let body
  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).length > BOOKING_MAX_BODY_BYTES) {
      return Response.json({ error: 'That request is too large.' }, { status: 413 })
    }
    body = JSON.parse(raw)
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 })
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Invalid request.' }, { status: 400 })
  }

  // Only bots fill the hidden field. Answer like a success so they don't learn to skip it.
  if (clean(body[HONEYPOT_FIELD], 200)) {
    return Response.json({ ok: true })
  }

  const name = clean(body.name, 120)
  const email = clean(body.email, 200)
  const phone = clean(body.phone, 40)
  const projectType = clean(body.projectType, 40)
  const date = clean(body.date, 20)
  const budget = clean(body.budget, 80)
  const details = String(body.details || '').trim().slice(0, 4000)

  const fields = {}
  if (name.length < 2) fields.name = 'Name is required.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fields.email = 'A valid email is required.'
  }
  if (phone && !/^[0-9+().\-\s]{7,40}$/.test(phone)) {
    fields.phone = 'Check the phone number.'
  }
  let settings = null
  try {
    settings = await sanityFetch(siteSettingsQuery)
  } catch {
    settings = null
  }
  const types = bookingTypes(settings)
  if (!types.includes(projectType)) {
    fields.projectType = 'Choose a booking type.'
  }
  const dateError = validateBookingDate(date)
  if (dateError) fields.date = dateError
  if (details.length < 10) fields.details = 'Add a few details.'

  if (Object.keys(fields).length) {
    return Response.json({ error: 'Check the form.', fields }, { status: 400 })
  }

  // Rate limit and Turnstile run after the field checks: a person fixing a typo shouldn't use
  // up their attempts, and a Turnstile token only works once.
  const ip = clientIp(request)
  if (isRateLimited(ip)) {
    return Response.json(
      { error: 'Too many requests. Try again later.', fallback: true },
      { status: 429 }
    )
  }

  if (turnstileEnabled()) {
    const result = await verifyTurnstile(body.turnstileToken, ip)
    if (result === 'failed') {
      return Response.json(
        {
          error: 'Could not verify the request. Reload the page and try again.',
          fallback: true,
        },
        { status: 400 }
      )
    }
    if (result === 'unavailable') {
      return Response.json(
        { error: 'Could not send the request.', fallback: true },
        { status: 503 }
      )
    }
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    return Response.json(
      { error: 'Booking email is not configured.', fallback: true },
      { status: 503 }
    )
  }

  // Sent faster than a person can type. Still delivered, just marked so it stands out.
  const flagged = submittedTooFast(body.startedAt)

  const lines = [`Name: ${name}`, `Email: ${email}`]
  if (phone) lines.push(`Phone: ${phone}`)
  lines.push(`Booking: ${projectType}`)
  if (date) lines.push(`Date: ${date}`)
  if (budget) lines.push(`Budget: ${budget}`)
  lines.push('', details)

  try {
    const resend = new Resend(apiKey)
    const { error } = await resend.emails.send({
      from: process.env.BOOKING_FROM_EMAIL || DEFAULT_FROM,
      to: settings?.contactEmail || process.env.BOOKING_TO_EMAIL || DEFAULT_TO,
      replyTo: email,
      subject: `${flagged ? 'Check this one: ' : ''}Booking request: ${projectType} from ${name}`,
      text: lines.join('\n'),
    })
    if (error) {
      return Response.json(
        { error: 'Could not send the request.', fallback: true },
        { status: 502 }
      )
    }
  } catch {
    return Response.json(
      { error: 'Could not send the request.', fallback: true },
      { status: 502 }
    )
  }

  return Response.json({ ok: true })
}
