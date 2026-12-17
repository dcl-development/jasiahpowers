import Link from 'next/link'
import BookMedia from '@/components/book/BookMedia'

export default function HomeBook({ photos }) {
  return (
    <>
      <h2 className="visually-hidden">Let’s Figure It Out by Jasiah Powers</h2>
      <BookMedia photos={photos} compact />
      <Link href="/shop" className="book-reader-promo" aria-label="Shop Let’s Figure It Out, book out now">
        <span className="book-burst__face"><span>Book<br />out&nbsp;now!</span></span>
      </Link>
    </>
  )
}
