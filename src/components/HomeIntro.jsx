'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import { claimHomeIntroRun } from '@/lib/homeIntroSession'
import { MOTION } from '@/lib/motion'

const SEEN = 'jp-intro-seen'
const HOLD_MS = 2000
const MOVE_MS = 960

function shouldPlay() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    if (sessionStorage.getItem(SEEN)) return false
  } catch {
    return false
  }
  return true
}

function markSeen() {
  try {
    sessionStorage.setItem(SEEN, '1')
  } catch {
    /* private mode */
  }
}

function clearFlyStyles(el) {
  if (!el) return
  el.style.transition = ''
  el.style.transform = ''
  el.style.transformOrigin = ''
  el.style.willChange = ''
  el.style.width = ''
  el.style.height = ''
  el.style.left = ''
  el.style.top = ''
  el.style.right = ''
  el.style.bottom = ''
  el.classList.remove('intro-measure')
}

function measureSeat(book) {
  book.classList.add('intro-measure')
  const rect = book.getBoundingClientRect()
  book.classList.remove('intro-measure')
  return rect
}

function pinAtRect(book, rect) {
  book.style.left = `${rect.left}px`
  book.style.top = `${rect.top}px`
  book.style.width = `${rect.width}px`
  book.style.height = `${rect.height}px`
  book.style.right = 'auto'
  book.style.bottom = 'auto'
  book.style.transform = 'none'
}

function applyFlip(book, from, to, { animate, onDone }) {
  if (!to?.width || !from?.width) {
    onDone?.(false)
    return
  }

  const sx = to.width / from.width
  const sy = to.height / from.height
  const dx = to.left - from.left
  const dy = to.top - from.top

  pinAtRect(book, from)
  book.style.transformOrigin = 'top left'
  book.style.willChange = 'transform'

  if (!animate) {
    clearFlyStyles(book)
    onDone?.(false)
    return
  }

  book.style.transition = 'none'
  book.style.transform = 'none'
  book.offsetHeight

  book.style.transition = `transform ${MOVE_MS}ms ${MOTION.easing.out}`
  book.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`

  let settled = false
  const complete = (ok) => {
    if (settled) return
    settled = true
    book.removeEventListener('transitionend', onEnd)
    onDone?.(ok)
  }
  const onEnd = (event) => {
    if (event.propertyName !== 'transform') return
    complete(true)
  }
  book.addEventListener('transitionend', onEnd)
  window.setTimeout(() => complete(true), MOVE_MS + 160)
}

export default function HomeIntro() {
  const overlayRef = useRef(null)
  const finished = useRef(false)
  const flying = useRef(false)
  const flyToken = useRef(0)

  useLayoutEffect(() => {
    if (shouldPlay()) {
      document.documentElement.classList.add('intro-pending')
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (!root.classList.contains('intro-pending')) return undefined
    if (process.env.NODE_ENV === 'production' && !claimHomeIntroRun()) {
      return undefined
    }

    const overlay = overlayRef.current

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finished.current = true
      markSeen()
      root.classList.remove('intro-pending')
      if (overlay) overlay.hidden = true
      return undefined
    }

    let hold
    let safety
    let targetWait
    let resizeFrame

    const resolveBook = () => document.querySelector('.home-book')

    const teardownListeners = () => {
      window.removeEventListener('click', skip)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchmove', skip)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('resize', onResize)
    }

    const landPage = (animated) => {
      if (finished.current) return
      finished.current = true
      flying.current = false
      flyToken.current += 1
      markSeen()
      window.clearTimeout(hold)
      window.clearTimeout(safety)
      window.clearTimeout(targetWait)
      cancelAnimationFrame(resizeFrame)
      teardownListeners()

      const book = resolveBook()
      root.classList.remove('intro-reveal', 'intro-flying')

      const motionOk = animated && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (motionOk) {
        root.classList.add('intro-landing', 'intro-settled')
        root.classList.remove('intro-pending')
        requestAnimationFrame(() => {
          clearFlyStyles(book)
        })
        if (overlay) {
          overlay.style.transition = 'opacity 420ms var(--motion-ease)'
          overlay.style.opacity = '0'
          window.setTimeout(() => {
            overlay.hidden = true
            overlay.style.transition = ''
            overlay.style.opacity = ''
          }, 440)
        }
        window.setTimeout(() => {
          root.classList.remove('intro-settled', 'intro-landing')
        }, 1700)
      } else {
        root.classList.remove('intro-pending')
        clearFlyStyles(book)
        if (overlay) overlay.hidden = true
      }
    }

    const finish = () => landPage(true)
    const skip = () => landPage(false)

    const onResize = () => {
      if (!flying.current || finished.current) return
      const book = resolveBook()
      if (!book) return
      const token = flyToken.current + 1
      flyToken.current = token
      book.style.transition = 'none'
      const from = book.getBoundingClientRect()
      pinAtRect(book, from)
      const to = measureSeat(book)
      requestAnimationFrame(() => {
        if (flyToken.current !== token || finished.current) return
        applyFlip(book, from, to, {
          animate: true,
          onDone: (ok) => {
            if (flyToken.current !== token || finished.current) return
            if (ok) finish()
          },
        })
      })
    }

    const play = () => {
      if (finished.current) return
      const book = resolveBook()
      if (!book) {
        landPage(false)
        return
      }

      flying.current = true
      root.classList.add('intro-reveal', 'intro-flying')

      const from = book.getBoundingClientRect()
      const to = measureSeat(book)
      if (!to?.width || !from.width) {
        landPage(false)
        return
      }

      applyFlip(book, from, to, {
        animate: true,
        onDone: (ok) => {
          if (finished.current) return
          if (ok) finish()
          else landPage(false)
        },
      })
    }

    const scheduleFly = () => {
      hold = window.setTimeout(() => {
        resizeFrame = requestAnimationFrame(() => {
          requestAnimationFrame(play)
        })
      }, HOLD_MS)
    }

    const waitForTarget = (attempt = 0) => {
      if (finished.current) return
      const book = resolveBook()
      const turnWidth = book?.querySelector('.book-turn')?.getBoundingClientRect().width ?? 0
      if (turnWidth > 80) {
        scheduleFly()
        return
      }
      if (attempt > 80) {
        landPage(false)
        return
      }
      targetWait = window.setTimeout(() => waitForTarget(attempt + 1), 50)
    }

    waitForTarget(0)

    window.addEventListener('click', skip)
    window.addEventListener('wheel', skip, { passive: true })
    window.addEventListener('touchmove', skip, { passive: true })
    window.addEventListener('keydown', skip)
    window.addEventListener('resize', onResize)

    return () => {
      teardownListeners()
    }
  }, [])

  return <div className="intro" ref={overlayRef} aria-hidden="true" />
}