import { alignBook, captureBookPose, BOOK_ALIGN_MS, BOOK_OPEN_MS } from './bookMotion'

let activeFlight

// A presentation-only copy of the actual reader rig survives the route swap.
// The real shop reader mounts open at spread one underneath it.
export function startBookShopFlight(stage, navigate, keyboard = false) {
  if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof stage.animate !== 'function') {
    navigate(false)
    return
  }
  if (activeFlight) return

  const pose = stage.querySelector('.reader-pose')
  const spin = stage.querySelector('.reader-spin')
  if (!pose || !spin) { navigate(false); return }
  const root = document.documentElement
  const sourceRect = stage.getBoundingClientRect()
  if (!sourceRect.width || !sourceRect.height) { navigate(false); return }
  const viewportWidth = window.innerWidth
  const matrices = captureBookPose(pose, spin)
  const sourceStyle = getComputedStyle(stage)
  const shell = document.createElement('div')
  shell.className = 'book-reader book-reader--aligning book-shop-flight'
  shell.setAttribute('aria-hidden', 'true')
  shell.inert = true
  const copy = stage.cloneNode(true)
  copy.querySelectorAll('button').forEach(button => button.remove())
  copy.style.setProperty('--reader-scene-width', sourceStyle.getPropertyValue('--reader-scene-width').trim() || '90%')
  copy.style.setProperty('--reader-closed-offset', sourceStyle.getPropertyValue('--reader-closed-offset').trim() || '-25%')
  copy.style.setProperty('--reader-shadow-left', sourceStyle.getPropertyValue('--reader-shadow-left').trim() || '25%')
  copy.style.setProperty('--reader-shadow-right', sourceStyle.getPropertyValue('--reader-shadow-right').trim() || '25%')
  copy.style.setProperty('--reader-shadow-bottom', sourceStyle.getPropertyValue('--reader-shadow-bottom').trim() || '2%')
  shell.append(copy)

  function place(rect) {
    Object.assign(shell.style, {
      left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px',
    })
  }

  place(sourceRect)
  document.body.append(shell)
  root.dataset.bookFlight = 'loading'

  let ended = false
  let aligned = false
  let arrived = false
  let target = null
  let finishTimer
  let openingTimer
  let deadline
  let poll
  let animations
  try {
    animations = alignBook(copy.querySelector('.reader-pose'), copy.querySelector('.reader-spin'), matrices)
  } catch {
    shell.remove()
    delete root.dataset.bookFlight
    navigate(false)
    return
  }

  const cleanup = () => {
    if (ended) return
    ended = true
    clearTimeout(openingTimer)
    clearTimeout(finishTimer)
    clearTimeout(deadline)
    clearInterval(poll)
    animations.forEach(animation => animation.cancel())
    shell.remove()
    delete root.dataset.bookFlight
    window.removeEventListener('popstate', cleanup)
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('pagehide', cleanup)
    activeFlight = null
    if (arrived && keyboard) target?.closest('.book-reader')?.focus({ preventScroll: true })
  }
  // Mobile browser chrome can change viewport height while the route scrolls.
  // Only a real width/orientation change invalidates the cloned geometry.
  function handleResize() {
    if (Math.abs(window.innerWidth - viewportWidth) > 2) cleanup()
  }
  activeFlight = cleanup

  function provisionalRect() {
    const width = Math.min(window.innerWidth - 32, 700, window.innerHeight * .98)
    const height = width / 1.21
    return { width, height, left: (window.innerWidth - width) / 2, top: Math.max(72, (window.innerHeight - height) / 2) }
  }

  function land() {
    if (!aligned || !target || ended) return
    const rect = target.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    place(rect)
    clearTimeout(finishTimer)
    // Cover and stage use the same 920ms duration as an ordinary open.
    finishTimer = setTimeout(cleanup, BOOK_OPEN_MS + 80)
  }

  function findDestination() {
    if (ended) return
    if (!['/', '/shop'].includes(window.location.pathname)) { cleanup(); return }
    if (arrived) return
    // Only the explicit open-on-arrival reader is a valid landing target.
    const destination = document.querySelector('[data-book-arrival="true"] .reader-stage')
    if (!destination || !destination.getBoundingClientRect().width) return
    target = destination
    arrived = true
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    root.dataset.bookFlight = 'arriving'
    land()
  }

  openingTimer = setTimeout(() => {
    if (ended) return
    aligned = true
    animations.forEach(animation => animation.cancel())
    animations = []
    shell.classList.remove('book-reader--aligning')
    shell.classList.add('book-reader--opening')
    copy.style.setProperty('--reader-scene-width', '90%')
    copy.style.setProperty('--reader-shadow-bottom', '2%')
    shell.classList.add('book-shop-flight--moving')
    if (arrived) land()
    else place(provisionalRect())
  }, BOOK_ALIGN_MS)

  poll = setInterval(findDestination, 50)
  // A slow network, navigation error, or interrupted flight must never lock the page.
  deadline = setTimeout(cleanup, 10000)
  window.addEventListener('popstate', cleanup, { once: true })
  window.addEventListener('resize', handleResize)
  window.addEventListener('pagehide', cleanup, { once: true })
  try { navigate(true) } catch {
    cleanup()
    window.location.assign('/shop?open=1')
  }
}
