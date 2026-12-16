let introRunClaimed = false

/** One intro sequence per full page load (survives Strict Mode remounts). */
export function claimHomeIntroRun() {
  if (introRunClaimed) return false
  introRunClaimed = true
  return true
}