'use client'

import { useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import BookMedia from '@/components/book/BookMedia'
import { startBookShopFlight } from './bookShopFlight'

const SHOP_URL = '/shop?open=1'

export default function HomeBook({ photos }) {
  const link = useRef(null)
  const router = useRouter()

  return (
    <Link
      ref={link}
      href={SHOP_URL}
      prefetch={true}
      className="home-shop-card"
      aria-label="Open Let’s Figure It Out and visit the shop"
      onClick={event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        startBookShopFlight(link.current?.querySelector('.reader-stage'), animated => router.push(SHOP_URL, { scroll: !animated }), event.detail === 0)
      }}
    >
      <BookMedia photos={photos} compact />
      <div className="home-shop-copy">
        <span className="home-shop-burst" aria-hidden="true">
          <span className="book-burst__face"><span>Book<br />out&nbsp;now!</span></span>
        </span>
        <span className="home-shop-title">SHOP <span aria-hidden="true">↗</span></span>
      </div>
    </Link>
  )
}
