'use client'

import Link from 'next/link'
import { useState } from 'react'
import BookSculpture from '@/components/book/BookSculpture'

export default function HomeBook() {
  const [back, setBack] = useState(false)
  const flipLabel = back
    ? 'Show front cover of Let’s Figure It Out'
    : 'Show back cover of Let’s Figure It Out'

  return (
    <>
      <h2 className="visually-hidden">Let’s Figure It Out by Jasiah Powers</h2>
      <button type="button" className="book-turn" aria-label={flipLabel} onClick={() => setBack((value) => !value)}>
        <BookSculpture back={back} />
      </button>
      <span className="book-burst-sync">
        <span className="book-burst-motion book-idle">
          <Link href="/shop" className="book-burst" aria-label="Shop Let’s Figure It Out, book out now">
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