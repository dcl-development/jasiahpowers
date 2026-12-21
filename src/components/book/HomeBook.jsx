'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import BookSculpture from '@/components/book/BookSculpture'

const SHOP_PATH = '/shop'
const NAV_DELAY_MS = 1000
const EXIT_FADE_MS = 280

export default function HomeBook() {
  const router = useRouter()
  const [back, setBack] = useState(false)
  const [exiting, setExiting] = useState(false)
  const navPendingRef = useRef(false)
  const navigatingRef = useRef(false)
  const exitTimerRef = useRef(null)
  const navTimerRef = useRef(null)

  const flipLabel = back
    ? 'Show front cover of Let’s Figure It Out'
    : 'Show back cover of Let’s Figure It Out'

  useEffect(() => {
    router.prefetch(SHOP_PATH)
  }, [router])

  useEffect(() => {
    return () => {
      clearTimeout(exitTimerRef.current)
      clearTimeout(navTimerRef.current)
    }
  }, [])

  function clearShopNavTimers() {
    clearTimeout(exitTimerRef.current)
    clearTimeout(navTimerRef.current)
    exitTimerRef.current = null
    navTimerRef.current = null
  }

  function scheduleShopNavigation() {
    if (navPendingRef.current || navigatingRef.current) return
    navPendingRef.current = true

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const fadeLead = reducedMotion ? 0 : Math.min(EXIT_FADE_MS, NAV_DELAY_MS)

    if (fadeLead > 0) {
      exitTimerRef.current = setTimeout(() => {
        setExiting(true)
      }, NAV_DELAY_MS - fadeLead)
    }

    navTimerRef.current = setTimeout(() => {
      navigatingRef.current = true
      clearShopNavTimers()
      router.push(SHOP_PATH)
    }, NAV_DELAY_MS)
  }

  function handleBookClick() {
    setBack((value) => !value)
    scheduleShopNavigation()
  }

  function handleBadgeClick(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    handleBookClick()
  }

  const exitClass = exiting ? ' home-book-exit' : ''

  return (
    <>
      <h2 className="visually-hidden">Let’s Figure It Out by Jasiah Powers</h2>
      <button
        type="button"
        className={`book-turn${exitClass}`}
        aria-label={flipLabel}
        onClick={handleBookClick}
      >
        <BookSculpture back={back} />
      </button>
      <span className={`book-burst-sync${exitClass}`}>
        <span className="book-burst-motion book-idle">
          <Link
            href={SHOP_PATH}
            className="book-burst"
            aria-label="Shop Let’s Figure It Out, book out now"
            onClick={handleBadgeClick}
          >
            <span className="book-burst__bob">
              {Array.from({ length: 10 }, (_, index) => (
                <span
                  key={index}
                  className="book-burst__layer"
                  style={{ '--depth-layer': index + 1 }}
                  aria-hidden="true"
                />
              ))}
              <span className="book-burst__face">
                <span className="book-burst__label">
                  Book
                  <br />
                  out&nbsp;now!
                </span>
              </span>
            </span>
          </Link>
        </span>
      </span>
    </>
  )
}