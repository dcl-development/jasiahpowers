'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function HomeBook() {
  const [back, setBack] = useState(false)

  return (
    <>
      <h2 className="visually-hidden">Let’s Figure It Out by Jasiah Powers</h2>
      <button
        type="button"
        className="book-turn"
        aria-label={back ? 'Show front cover of Let’s Figure It Out' : 'Show back cover of Let’s Figure It Out'}
        onClick={() => setBack((value) => !value)}
      >
        <span className="book-idle" aria-hidden="true">
          <span className={back ? 'book-solid book-solid--back' : 'book-solid'}>
            <span className="book-front" />
            <span className="book-back" />
            <span className="book-spine" />
            <span className="book-pages" />
            <span className="book-top" />
            <span className="book-bottom" />
          </span>
        </span>
      </button>
      <Link href="/shop" className="book-burst" aria-label="Shop Let’s Figure It Out, book out now">
        <span>Book<br />out&nbsp;now!</span>
      </Link>
    </>
  )
}
