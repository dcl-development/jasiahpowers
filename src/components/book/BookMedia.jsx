'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import BookSculpture from '@/components/book/BookSculpture'
import MotionImage from '@/components/motion/MotionImage'
import { imageMeta, imageSrc } from '@/lib/image'

function formatViewerLabel(template, { index, total }) {
  return String(template ?? '')
    .replace(/\{index\}/g, String(index))
    .replace(/\{total\}/g, String(total))
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return reduced
}

export default function BookMedia({ photos, viewer }) {
  const items = (photos || []).filter((item) => item?.image?.asset)
  const reducedMotion = usePrefersReducedMotion()
  const [selected, setSelected] = useState(0)
  const [open, setOpen] = useState(false)
  const [turning, setTurning] = useState(null)
  const touchRef = useRef({ x: 0, y: 0 })
  const turnTimerRef = useRef(null)

  const total = items.length
  const safeIndex = total ? Math.min(selected, total - 1) : 0
  const current = total ? items[safeIndex] : null
  const labels = viewer || {}

  const clearTurnTimer = useCallback(() => {
    if (turnTimerRef.current) {
      window.clearTimeout(turnTimerRef.current)
      turnTimerRef.current = null
    }
  }, [])

  useEffect(() => clearTurnTimer, [clearTurnTimer])

  const goTo = useCallback(
    (index, { openBook = false } = {}) => {
      if (!total) return
      const next = ((index % total) + total) % total

      if (!open && !openBook) {
        setSelected(next)
        return
      }

      if (!open && openBook) {
        setSelected(next)
        setOpen(true)
        return
      }

      if (next === safeIndex) return

      if (reducedMotion) {
        setSelected(next)
        return
      }

      const delta = (next - safeIndex + total) % total
      const direction = delta <= total / 2 ? 'forward' : 'back'
      setTurning(direction)
      clearTurnTimer()
      turnTimerRef.current = window.setTimeout(() => {
        setSelected(next)
        setTurning(null)
        turnTimerRef.current = null
      }, 420)
    },
    [clearTurnTimer, open, reducedMotion, safeIndex, total]
  )

  const step = useCallback(
    (delta) => {
      goTo(safeIndex + delta, { openBook: open })
    },
    [goTo, open, safeIndex]
  )

  const openBook = useCallback(() => {
    if (!total) return
    if (reducedMotion) {
      setOpen(true)
      return
    }
    setOpen(true)
  }, [reducedMotion, total])

  const onKeyDown = useCallback(
    (event) => {
      if (!total) return
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        step(-1)
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        step(1)
      }
      if ((event.key === 'Enter' || event.key === ' ') && !open) {
        const target = event.target
        if (target?.closest?.('.book-media__thumb')) return
        event.preventDefault()
        openBook()
      }
      if (event.key === 'Escape' && open) {
        event.preventDefault()
        setOpen(false)
        setTurning(null)
        clearTurnTimer()
      }
    },
    [clearTurnTimer, open, openBook, step, total]
  )

  const onTouchStart = useCallback((event) => {
    const touch = event.touches[0]
    if (!touch) return
    touchRef.current = { x: touch.clientX, y: touch.clientY }
  }, [])

  const onTouchEnd = useCallback(
    (event) => {
      if (!total) return
      const touch = event.changedTouches[0]
      if (!touch) return
      const dx = touch.clientX - touchRef.current.x
      const dy = touch.clientY - touchRef.current.y
      if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy)) return
      if (dx < 0) step(1)
      else step(-1)
    },
    [step, total]
  )

  if (!total) {
    return (
      <div className="book-media book-media--empty" aria-hidden="true">
        <motionBookPlaceholder />
        <span className="visually-hidden">{labels.mediaViewerRegionLabel}</span>
      </div>
    )
  }

  const meta = imageMeta(current.image)
  const alt = String(current.alt ?? '').trim()
  const thumbTemplate = labels.mediaViewerThumbLabel
  const thumbLabel = (index) => {
    const item = items[index]
    const itemAlt = String(item?.alt ?? '').trim()
    if (itemAlt) return itemAlt
    return formatViewerLabel(thumbTemplate, { index: index + 1, total })
  }
  const pageStatus = formatViewerLabel(labels.mediaViewerPageStatus, {
    index: safeIndex + 1,
    total,
  })
  const openCoverLabel = formatViewerLabel(labels.mediaViewerOpenCoverLabel, {
    index: safeIndex + 1,
    total,
  })
  const spreadClass = [
    'book-media__spread',
    open ? 'book-media__spread--open' : '',
    turning ? `book-media__spread--turn-${turning}` : '',
  ]
    .filter(Boolean)
    .join(' ')
  const flat = reducedMotion

  return (
    <div
      className={`book-media${flat ? ' book-media--flat' : ''}`}
      role="region"
      aria-label={labels.mediaViewerRegionLabel}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <div className="book-media__shell">
        {total > 1 ? (
          <button
            type="button"
            className="book-media__nav book-media__nav--prev"
            aria-label={labels.mediaViewerPreviousLabel}
            onClick={() => step(-1)}
          />
        ) : null}

        <div
          className="book-media__stage"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {flat ? (
            <figure className="book-media__flat">
              <MotionImage
                key={`flat-${current.image.asset._ref || safeIndex}-${safeIndex}`}
                src={imageSrc(current.image, 1400)}
                alt={alt}
                width={meta.width}
                height={meta.height}
                sizes="(max-width: 919px) 100vw, min(40rem, 46vw)"
                priority={safeIndex === 0}
                className="book-media__flat-img"
              />
            </figure>
          ) : (
            <div className={`book-media__world${open ? ' book-media__world--open' : ''}`}>
              <div className="book-media__closed" aria-hidden={open}>
                <button
                  type="button"
                  className="book-media__cover-open"
                  aria-label={openCoverLabel}
                  onClick={openBook}
                >
                  <BookSculpture className="book-media__sculpture" />
                </button>
              </div>
              <div className={spreadClass} aria-hidden={!open}>
                <MotionSpread
                  current={current}
                  safeIndex={safeIndex}
                  alt={alt}
                  meta={meta}
                  open={open}
                />
              </div>
            </div>
          )}
        </div>

        {total > 1 ? (
          <button
            type="button"
            className="book-media__nav book-media__nav--next"
            aria-label={labels.mediaViewerNextLabel}
            onClick={() => step(1)}
          />
        ) : null}
      </div>

      <p className="visually-hidden" aria-live="polite">
        {pageStatus}
      </p>

      <ul className="book-media__thumbs" role="list">
        {items.map((item, index) => {
          const thumbMeta = imageMeta(item.image)
          const isSelected = index === safeIndex
          return (
            <li key={`${item.image.asset._ref || 'photo'}-${index}`}>
              <button
                type="button"
                className={`book-media__thumb${isSelected ? ' book-media__thumb--selected' : ''}`}
                aria-pressed={isSelected}
                aria-label={thumbLabel(index)}
                onClick={() => goTo(index, { openBook: true })}
              >
                <MotionImage
                  src={imageSrc(item.image, 240)}
                  alt=""
                  width={thumbMeta.width}
                  height={thumbMeta.height}
                  sizes="72px"
                  loading={index > 3 ? 'lazy' : undefined}
                  aria-hidden
                  className="book-media__thumb-img"
                />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function motionBookPlaceholder() {
  return (
    <div className="book-media__world">
      <BookSculpture className="book-media__sculpture" />
    </div>
  )
}

function MotionSpread({ current, safeIndex, alt, meta, open }) {
  return (
    <>
      <span className="book-media__spread-shadow" aria-hidden="true" />
      <div className="book-media__spread-body">
        <span className="book-media__page book-media__page--left" aria-hidden="true" />
        <span className="book-media__page book-media__page--right">
          <span className="book-media__page-sheet">
            <MotionImage
              key={`spread-${current.image.asset._ref || safeIndex}-${safeIndex}`}
              src={imageSrc(current.image, 1400)}
              alt={alt}
              width={meta.width}
              height={meta.height}
              sizes="(max-width: 919px) 84vw, 22rem"
              priority={safeIndex === 0 && open}
              loading={safeIndex === 0 ? undefined : 'lazy'}
              className="book-media__page-img"
            />
          </span>
        </span>
        <span className="book-media__spread-spine" aria-hidden="true" />
        <span className="book-media__spread-top" aria-hidden="true" />
        <span className="book-media__spread-bottom" aria-hidden="true" />
      </div>
    </>
  )
}