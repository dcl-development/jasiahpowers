const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID

/**
 * True when the bearer token is a signed-in Sanity user (studio editors).
 */
export async function verifySanityStudioToken(token) {
  if (!projectId || typeof token !== 'string' || !token.trim()) return false
  try {
    const res = await fetch(`https://${projectId}.api.sanity.io/v2021-06-07/users/me`, {
      headers: {Authorization: `Bearer ${token.trim()}`},
      cache: 'no-store',
    })
    return res.ok
  } catch {
    return false
  }
}