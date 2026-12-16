'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import BookSculpture from '@/components/book/BookSculpture'
import { MOTION } from '@/lib/motion'

const SEEN = 'jp-intro-seen'
const HOLD_MS = 2000
const MOVE_MS = 960
let introRun = 0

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
}

export default function HomeIntro() {
  const overlayRef = useRef(null)
  const bookRef = useRef(null)
  const finished = useRef(false)
  const flying = useRef(false)

  useLayoutEffect(() => {
    if (!shouldPlay()) return
    document.documentElement.classList.add('intro-pending')
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const runId = ++introRun
    if (!root.classList.contains('intro-pending')) return

    const overlay = overlayRef.current
    const book = bookRef.current
    const target = document.querySelector('.home-book .book-turn')

    let hold
    let safety
    let resizeFrame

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
      markSeen()
      window.clearTimeout(hold)
      window.clearTimeout(safety)
      cancelAnimationFrame(resizeFrame)
      teardownListeners()
      clearFlyStyles(book)
      root.classList.remove('intro-reveal')

      const motionOk = animated && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (motionOk) {
        root.classList.add('intro-landing', 'intro-settled')
        root.classList.remove('intro-pending')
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
        if (overlay) overlay.hidden = true
      }
    }

    const finish = () => landPage(true)

    const skip = () => landPage(false)

    const onResize = () => {
      if (!flying.current) return
      landPage(false)
    }

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !book ||
      !target
    ) {
      landPage(false)
      return
    }

    const play = () => {
      if (finished.current) return
      const from = book.getBoundingClientRect()
      const to = target.getBoundingClientRect()
      if (!from.width || !to.width) {
        landPage(false)
        return
      }

      flying.current = true

      const sx = to.width / from.width
      const sy = to.height / from.height
      const dx = to.left - from.left
      const dy = to.top - from.top

      book.style.transformOrigin = 'top left'
      book.style.willChange = 'transform'
      book.style.transition = `transform ${MOVE_MS}ms ${MOTION.easing.out}`
      book.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`

      const onEnd = (event) => {
        if (event.propertyName !== 'transform') return
        book.removeEventListener('transitionend', onEnd)
        finish()
      }
      book.addEventListener('transitionend', onEnd)
      safety = window.setTimeout(() => {
        book.removeEventListener('transitionend', onEnd)
        finish()
      }, MOVE_MS + 120)
    }

    hold = window.setTimeout(() => {
      resizeFrame = requestAnimationFrame(() => {
        requestAnimationFrame(play)
      })
    }, HOLD_MS)

    window.addEventListener('click', skip)
    window.addEventListener('wheel', skip, { passive: true })
    window.addEventListener('touchmove', skip, { passive: true })
    window.addEventListener('keydown', skip)
    window.addEventListener('resize', onResize)

    return () => {
      window.clearTimeout(hold)
      window.clearTimeout(safety)
      cancelAnimationFrame(resizeFrame)
      teardownListeners()
      queueMicrotask(() => {
        if (introRun === runId && !finished.current) {
          clearFlyStyles(book)
          root.classList.remove('intro-pending', 'intro-reveal')
        }
      })
    }
  }, [])

  return (
    <div className="intro" ref={overlayRef} aria-hidden="true">
      <div className="intro__book-stage" ref={bookRef}>
        <BookSculpture className="intro__book" />
      </div>
    </div>
  )
}