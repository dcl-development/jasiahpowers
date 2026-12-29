import { client, sanityFetch } from '@/lib/sanity'
import { bookPageInventoryQuery } from '@/lib/queries'
import { MAX_COPIES_PER_ORDER } from '@/lib/bookConstants'
import {
  BOOK_CHECKOUT_METADATA,
  getStripe,
  LOW_STOCK_THRESHOLD,
} from '@/lib/stripe'

/*
 * Stripe is the source of truth for copies sold: we add up the quantity of every
 * paid book checkout, skipping fully refunded ones. Sanity only holds the starting
 * inventory and the pause switch. If a count can't be read, the sale goes through.
 */

const DISPLAY_CACHE_MS = 5000
let displayCache = { at: 0, sold: null, reserved: null }

function sessionQuantity(session) {
  const fromMeta = Number(session?.metadata?.quantity)
  if (Number.isFinite(fromMeta) && fromMeta > 0) return fromMeta
  return 1
}

function isFullyRefunded(session) {
  const charge = session?.payment_intent?.latest_charge
  return Boolean(charge && typeof charge === 'object' && charge.refunded)
}

export async function paidCopiesFromStripe(stripe) {
  let sold = 0
  let startingAfter
  for (let page = 0; page < 30; page += 1) {
    const list = await stripe.checkout.sessions.list({
      status: 'complete',
      limit: 100,
      expand: ['data.payment_intent.latest_charge'],
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    })
    for (const session of list.data) {
      if (
        session.metadata?.product === BOOK_CHECKOUT_METADATA &&
        session.payment_status === 'paid' &&
        !isFullyRefunded(session)
      ) {
        sold += sessionQuantity(session)
      }
    }
    if (!list.has_more) break
    startingAfter = list.data[list.data.length - 1]?.id
  }
  return sold
}

export async function reservedCopiesFromStripe(stripe) {
  const now = Math.floor(Date.now() / 1000)
  let reserved = 0
  let startingAfter
  for (let page = 0; page < 30; page += 1) {
    const list = await stripe.checkout.sessions.list({
      status: 'open',
      limit: 100,
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    })
    for (const session of list.data) {
      if (session.metadata?.product !== BOOK_CHECKOUT_METADATA) continue
      const expiresAt = session.expires_at
      if (expiresAt != null && expiresAt <= now) continue
      reserved += sessionQuantity(session)
    }
    if (!list.has_more) break
    startingAfter = list.data[list.data.length - 1]?.id
  }
  return reserved
}

async function stripeCopyCounts({ live }) {
  const stripe = getStripe()
  if (!stripe) return { sold: null, reserved: null }
  if (
    !live &&
    displayCache.sold !== null &&
    displayCache.reserved !== null &&
    Date.now() - displayCache.at < DISPLAY_CACHE_MS
  ) {
    return { sold: displayCache.sold, reserved: displayCache.reserved }
  }
  try {
    const [sold, reserved] = await Promise.all([
      paidCopiesFromStripe(stripe),
      reservedCopiesFromStripe(stripe),
    ])
    displayCache = { at: Date.now(), sold, reserved }
    return { sold, reserved }
  } catch {
    return { sold: null, reserved: null }
  }
}

/* live: skip caches (used by checkout). Page display may be up to a few seconds old. */
export async function getBookInventoryState({ live = false } = {}) {
  let record = null
  try {
    record = live
      ? await client.withConfig({ useCdn: false }).fetch(bookPageInventoryQuery)
      : await sanityFetch(bookPageInventoryQuery)
  } catch {
    record = null
  }

  const { sold, reserved } = await stripeCopyCounts({ live })
  const known = Boolean(record) && sold !== null && reserved !== null

  const starting = Number(record?.startingInventory ?? 0)
  const paused = Boolean(record?.pauseSales)
  const reservedCopies = known ? reserved : 0
  const remaining = known
    ? Math.max(0, starting - sold - reservedCopies)
    : MAX_COPIES_PER_ORDER
  const soldOut = paused || (known && remaining <= 0)
  const showRemaining = known && !soldOut && remaining <= LOW_STOCK_THRESHOLD

  return { starting, sold, remaining, soldOut, showRemaining, paused, record }
}

export function quantityLimit(remaining) {
  return Math.min(Math.max(0, remaining), MAX_COPIES_PER_ORDER)
}
