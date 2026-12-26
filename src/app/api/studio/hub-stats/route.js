import {getBookInventoryState} from '@/lib/bookInventory'
import {verifySanityStudioToken} from '@/lib/verifySanityStudioToken'

function bearerToken(request) {
  const header = request.headers.get('authorization') || ''
  if (!header.toLowerCase().startsWith('bearer ')) return null
  const token = header.slice(7).trim()
  return token || null
}

export async function GET(request) {
  const token = bearerToken(request)
  if (!token || !(await verifySanityStudioToken(token))) {
    return Response.json({error: 'Unauthorized'}, {status: 401})
  }

  const inventory = await getBookInventoryState({live: true})
  const known = inventory.sold !== null && inventory.record

  return Response.json({
    starting: inventory.starting,
    sold: known ? inventory.sold : null,
    remaining: known ? inventory.remaining : null,
    paused: inventory.paused,
    inventoryKnown: known,
  })
}