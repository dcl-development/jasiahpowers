import { notFound } from 'next/navigation'
import BookCheckout from '@/components/book/BookCheckout'
import BookDescription from '@/components/book/BookDescription'
import BookMedia from '@/components/book/BookMedia'
import Reveal from '@/components/motion/Reveal'
import { getBookInventoryState, quantityLimit } from '@/lib/bookInventory'
import { bookPageQuery } from '@/lib/queries'
import { sanityFetch, urlFor } from '@/lib/sanity'
import { bookStripeConfigured } from '@/lib/stripe'
import { contactHref } from '@/lib/site'

export const dynamic = 'force-dynamic'

export async function generateMetadata() {
  let page = null
  try {
    page = await sanityFetch(bookPageQuery)
  } catch {
    page = null
  }
  if (!page?.title) return {}
  const description = page.seoDescription?.trim()
  const cover = (page.photos || []).find((item) => item?.image?.asset)
  const image = cover
    ? urlFor(cover.image).width(1200).height(630).fit('crop').url()
    : null
  return {
    title: page.title,
    ...(description ? { description } : {}),
    alternates: { canonical: '/shop' },
    openGraph: {
      title: page.title,
      url: '/shop',
      ...(description ? { description } : {}),
      ...(image ? { images: [{ url: image, width: 1200, height: 630 }] } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title: page.title,
      ...(description ? { description } : {}),
      ...(image ? { images: [image] } : {}),
    },
  }
}

function detailLines(page) {
  const lines = []
  const shipping = page.shippingSummary?.trim()
  const refund = page.refundSummary?.trim()
  const email = page.supportEmail?.trim()
  if (shipping) lines.push({ key: 'shipping', label: 'Shipping', text: shipping })
  if (refund) lines.push({ key: 'refund', label: 'Refunds', text: refund })
  if (email) {
    lines.push({
      key: 'support',
      label: 'Support',
      node: (
        <a className="motion-link" href={contactHref(email)}>
          {email}
        </a>
      ),
    })
  }
  return lines
}

function availabilityNote(inventory, pauseMessage) {
  if (inventory.paused && inventory.remaining > 0) {
    return pauseMessage
  }
  if (inventory.soldOut) {
    return 'Sold out'
  }
  if (inventory.showRemaining) {
    const n = inventory.remaining
    return `${n} ${n === 1 ? 'copy' : 'copies'} left`
  }
  return null
}

export default async function ShopPage(props) {
  const searchParams = await props.searchParams
  const ordered = searchParams?.ordered === '1'

  let page = null
  try {
    page = await sanityFetch(bookPageQuery)
  } catch {
    page = null
  }

  if (!page?.title?.trim()) {
    notFound()
  }

  const inventory = await getBookInventoryState()
  const maxQuantity = quantityLimit(inventory.remaining)
  const details = detailLines(page)
  const availability = availabilityNote(inventory, page.pauseSalesMessage?.trim())

  return (
    <article className="book-page">
      <div className="book-product">
        <Reveal className="book-product__media" delay={1}>
          <BookMedia
            photos={page.photos}
            initialOpen={searchParams?.open === '1'}
            viewer={{
              mediaViewerRegionLabel: page.mediaViewerRegionLabel,
              mediaViewerPreviousLabel: page.mediaViewerPreviousLabel,
              mediaViewerNextLabel: page.mediaViewerNextLabel,
              mediaViewerOpenCoverLabel: page.mediaViewerOpenCoverLabel,
              mediaViewerThumbLabel: page.mediaViewerThumbLabel,
              mediaViewerPageStatus: page.mediaViewerPageStatus,
            }}
          />
        </Reveal>

        <div className="book-product__info">
          <div className="book-product__stack">
            <Reveal delay={1}>
              <p className="kicker book-product__kicker">Book</p>
              <h1 className="book-product__title">{page.title}</h1>
              {page.priceLabel?.trim() ? (
                <p className="book-product__price">{page.priceLabel.trim()}</p>
              ) : null}
              {availability ? (
                <p className="book-product__availability" role="status">
                  {availability}
                </p>
              ) : null}
            </Reveal>

            <Reveal delay={2}>
              <BookDescription value={page.description} />
            </Reveal>

            {details.length ? (
              <Reveal delay={2}>
                <dl className="book-product__meta">
                  {details.map((item) => (
                    <div key={item.key} className="book-product__meta-row">
                      <dt>{item.label}</dt>
                      <dd>{item.node ?? item.text}</dd>
                    </div>
                  ))}
                </dl>
              </Reveal>
            ) : null}

            <Reveal delay={3}>
              <div className="book-product__buy">
                {ordered ? (
                  <p className="form-status" role="status">
                    Thanks — watch your email for Stripe’s receipt.
                  </p>
                ) : null}
                <BookCheckout
                  soldOut={inventory.soldOut}
                  paused={inventory.paused}
                  maxQuantity={maxQuantity}
                  checkoutReady={bookStripeConfigured()}
                  quantityLabel={page.mediaViewerQuantityLabel}
                  shippingSummary={page.shippingSummary}
                />
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </article>
  )
}
