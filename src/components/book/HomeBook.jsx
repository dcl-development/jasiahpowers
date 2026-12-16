'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import BookSculpture from '@/components/book/BookSculpture'

function scheduleCoverFlip(setBack) {
  if (typeof window === 'undefined') return () => {}
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}

  let openTimer
  let closeTimer

  const run = () => {
    openTimer = window.setTimeout(() => setBack(true), 450)
    closeTimer = window.setTimeout(() => setBack(false), 1350)
  }

  if (document.documentElement.classList.contains('intro-pending')) {
    const observer = new MutationObserver(() => {
      if (!document.documentElement.classList.contains('intro-pending')) {
        observer.disconnect()
        run()
      }
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    return () => {
      observer.disconnect()
      window.clearTimeout(openTimer)
      window.clearTimeout(closeTimer)
    }
  }

  run()
  return () => {
    window.clearTimeout(openTimer)
    window.clearTimeout(closeTimer)
  }
}

export default function HomeBook() {
  const [back, setBack] = useState(false)
  const flipped = useRef(false)

  useEffect(() => {
    if (flipped.current) return
    flipped.current = true
    return scheduleCoverFlip(setBack)
  }, [])

  return (
    <>
      <h2 className="visually-hidden">Let’s Figure It Out by Jasiah Powers</h2>
      <button
        type="button"
        className="book-turn"
        aria-label={back ? 'Show front cover of Let’s Figure It Out' : 'Show back cover of Let’s Figure It Out'}
        onClick={() => setBack((value) => !value)}
      >
        <BookSculpture back={back} />
      </button>
      <Link href="/shop" className="book-burst" aria-label="Shop Let’s Figure It Out, book out now">
        <span className="book-burst__bob">
          <span className="book-burst__tilt">
            <span className="book-burst__plaque">
              <span className="book-burst__shadow" aria-hidden="true" />
              <span className="book-burst__edge book-burst__edge--left" aria-hidden="true" />
              <span className="book-burst__edge book-burst__edge--right" aria-hidden="true" />
              <span className="book-burst__edge book-burst__edge--top" aria-hidden="true" />
              <span className="book-burst__edge book-burst__edge--bottom" aria-hidden="true" />
              <span className="book-burst__face">
                <span className="book-burst__label">
                  Book
                  <br />
                  out&nbsp;now!
                </span>
              </span>
            </span>
          </span>
        </span>
      </Link>
    </>
  )
}