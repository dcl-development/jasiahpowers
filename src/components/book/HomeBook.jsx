'use client'

import Link from 'next/link'
import { useState } from 'react'
import BookSculpture from '@/components/book/BookSculpture'

export default function HomeBook() {
  const [back, setBack] = useState(false)
  return (
    <>
      <h2 className="visually-hidden">Let’s Figure It Out by Jasiah Powers</h2>
      <div className="book-turn">
        <BookSculpture back={back} />
        <button
          type="button"
          className="book-flip"
          aria-label={
            back ? 'Show front cover of Let’s Figure It Out' : 'Show back cover of Let’s Figure It Out'
          }
          onClick={() => setBack((value) => !value)}
        />
      </div>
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
              <span className="book-burst__label">Book<br />out&nbsp;now!</span>
            </span>
          </span>
          </Link>
        </span>
      </span>
    </>
  )
}