'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import BookSculpture from '@/components/book/BookSculpture'
import MotionImage from '@/components/motion/MotionImage'
import { imageMeta, imageSrc } from '@/lib/image'

const TURN_MS = 780
const FLAT_FADE_MS = 320
const LANDSCAPE_RATIO = 1.18

function formatViewerLabel(template, { index, total }) {
  return String(template ?? '')
    .replace(/\{index\}/g, String(index))
    .replace(/\{total\}/g, String(total))
}

function compositeBaseDuringTurn(fromLayout, toLayout, dir) {
  if (!fromLayout || !toLayout) return toLayout
  if (dir === 'forward') {
    return {
      mode: 'pair',
      left: fromLayout.mode === 'panorama' ? null : fromLayout.left,
      right: toLayout.right,
      endpaper: fromLayout.endpaper && !fromLayout.left,
    }
  }
  return {
    mode: 'pair',
    left: toLayout.left,
    right: fromLayout.right,
    endpaper: toLayout.endpaper && !toLayout.left,
  }
}

function spreadLayout(items, index) {
  const right = items[index]
  if (!right) return null
  const meta = imageMeta(right.image)
  const landscape = meta.width / meta.height >= LANDSCAPE_RATIO
  if (landscape) {
    return { mode: 'panorama', panorama: right, right, left: null, endpaper: false }
  }
  return {
    mode: 'pair',
    left: index > 0 ? items[index - 1] : null,
    right,
    endpaper: index === 0,
  }
}

function preloadUrl(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve()
      return
    }
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => resolve()
    img.src = url
  })
}

async function preloadSpread(items, index) {
  const layout = spreadLayout(items, index)
  if (!layout) return
  const urls = []
  if (layout.mode === 'panorama') {
    urls.push(imageSrc(layout.panorama.image, 1600))
  } else {
    if (layout.left) urls.push(imageSrc(layout.left.image, 1400))
    urls.push(imageSrc(layout.right.image, 1400))
  }
  await Promise.all(urls.map(preloadUrl))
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

function useNarrowViewport() {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 919px)')
    const sync = () => setNarrow(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return narrow
}

export default function BookMedia({ photos, viewer }) {
  const items = (photos || []).filter((item) => item?.image?.asset)
  const reducedMotion = usePrefersReducedMotion()
  const narrow = useNarrowViewport()
  const [viewIndex, setViewIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [turn, setTurn] = useState(null)
  const [flatFade, setFlatFade] = useState(null)
  const [busy, setBusy] = useState(false)
  const touchRef = useRef({ x: 0, y: 0 })
  const turnTimerRef = useRef(null)

  const total = items.length
  const safeIndex = total ? Math.min(viewIndex, total - 1) : 0
  const labels = viewer || {}

  const clearTurnTimer = useCallback(() => {
    if (turnTimerRef.current) {
      window.clearTimeout(turnTimerRef.current)
      turnTimerRef.current = null
    }
  }, [])

  useEffect(() => clearTurnTimer, [clearTurnTimer])

  const goTo = useCallback(
    async (index, { openBook = false } = {}) => {
      if (!total || busy) return
      const next = ((index % total) + total) % total

      if (!open && !openBook) {
        setViewIndex(next)
        return
      }

      if (!open && openBook) {
        setViewIndex(next)
        setOpen(true)
        return
      }

      if (next === safeIndex) return

      const fromLayout = spreadLayout(items, safeIndex)
      const toLayout = spreadLayout(items, next)
      const usePanoramaFade =
        reducedMotion ||
        fromLayout?.mode === 'panorama' ||
        toLayout?.mode === 'panorama'

      setBusy(true)
      await preloadSpread(items, next)

      if (usePanoramaFade) {
        setFlatFade({ from: safeIndex, to: next, show: 'from' })
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setFlatFade((f) => (f ? { ...f, show: 'to' } : f)))
        })
        clearTurnTimer()
        turnTimerRef.current = window.setTimeout(() => {
          setViewIndex(next)
          setFlatFade(null)
          setBusy(false)
          turnTimerRef.current = null
        }, FLAT_FADE_MS)
        return
      }

      const delta = (next - safeIndex + total) % total
      const dir = delta <= total / 2 ? 'forward' : 'back'
      setTurn({ from: safeIndex, to: next, dir })
      clearTurnTimer()
      turnTimerRef.current = window.setTimeout(() => {
        setViewIndex(next)
        setTurn(null)
        setBusy(false)
        turnTimerRef.current = null
      }, TURN_MS)
    },
    [busy, clearTurnTimer, items, open, reducedMotion, safeIndex, total]
  )

  const step = useCallback(
    (delta) => {
      goTo(safeIndex + delta, { openBook: open })
    },
    [goTo, open, safeIndex]
  )

  const openBook = useCallback(() => {
    if (!total) return
    setOpen(true)
  }, [total])

  const onKeyDown = useCallback(
    (event) => {
      if (!total || busy) return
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
        setTurn(null)
        setFlatFade(null)
        setBusy(false)
        clearTurnTimer()
      }
    },
    [busy, clearTurnTimer, open, openBook, step, total]
  )

  const onTouchStart = useCallback((event) => {
    const touch = event.touches[0]
    if (!touch) return
    touchRef.current = { x: touch.clientX, y: touch.clientY }
  }, [])

  const onTouchEnd = useCallback(
    (event) => {
      if (!total || busy) return
      const touch = event.changedTouches[0]
      if (!touch) return
      const dx = touch.clientX - touchRef.current.x
      const dy = touch.clientY - touchRef.current.y
      if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy)) return
      if (dx < 0) step(1)
      else step(-1)
    },
    [busy, step, total]
  )

  if (!total) {
    return (
      <div className="book-media book-media--empty" aria-hidden="true">
        <div className="book-media__world">
          <BookSculpture className="book-media__sculpture" />
        </div>
        <span className="visually-hidden">{labels.mediaViewerRegionLabel}</span>
      </div>
    )
  }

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

  const displayIndex = turn ? turn.from : safeIndex
  const ariaImage = items[safeIndex]
  const ariaAlt = String(ariaImage?.alt ?? '').trim()

  const useFlatSpread = (reducedMotion && open) || Boolean(flatFade)

  return (
    <div
      className={`book-media${useFlatSpread ? ' book-media--flat' : ''}${narrow ? ' book-media--narrow' : ''}`}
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
            disabled={busy}
            onClick={() => step(-1)}
          />
        ) : null}

        <div
          className="book-media__stage"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {useFlatSpread ? (
            <FlatSpread
              items={items}
              index={safeIndex}
              fade={flatFade}
              ariaAlt={ariaAlt}
            />
          ) : (
            <div
              className={`book-media__world${open ? ' book-media__world--open' : ''}`}
            >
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
              <OpenBookSpread
                open={open}
                turn={turn}
                items={items}
                viewIndex={displayIndex}
                ariaAlt={ariaAlt}
              />
            </div>
          )}
        </div>

        {total > 1 ? (
          <button
            type="button"
            className="book-media__nav book-media__nav--next"
            aria-label={labels.mediaViewerNextLabel}
            disabled={busy}
            onClick={() => step(1)}
          />
        ) : null}
      </div>

      <p className="visually-hidden" aria-live="polite">
        {pageStatus}
      </p>

      <div className="book-media__thumbs-track">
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
                  disabled={busy}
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
    </div>
  )
}

function FlatSpread({ items, index, fade, ariaAlt }) {
  if (!fade) {
    const layout = spreadLayout(items, index)
    if (!layout) return null
    return (
      <figure className="book-media__flat">
        <SpreadPages
          layout={layout}
          priority
          ariaAlt={ariaAlt}
          sizes="(max-width: 919px) 96vw, 44rem"
        />
      </figure>
    )
  }
  return (
    <figure className="book-media__flat book-media__flat--fading">
      <div
        className={`book-media__flat-layer${fade.show === 'from' ? ' book-media__flat-layer--top' : ''}`}
      >
        <SpreadPages
          layout={spreadLayout(items, fade.from)}
          ariaAlt={ariaAlt}
          sizes="(max-width: 919px) 96vw, 44rem"
        />
      </div>
      <div
        className={`book-media__flat-layer${fade.show === 'to' ? ' book-media__flat-layer--top' : ''}`}
      >
        <SpreadPages
          layout={spreadLayout(items, fade.to)}
          ariaAlt={ariaAlt}
          sizes="(max-width: 919px) 96vw, 44rem"
        />
      </div>
    </figure>
  )
}

function OpenBookSpread({ open, turn, items, viewIndex, ariaAlt }) {
  const spreadClass = [
    'book-media__open',
    open ? 'book-media__open--visible' : '',
    turn ? `book-media__open--turn-${turn.dir}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  const fromLayout = turn ? spreadLayout(items, turn.from) : null
  const toLayout = turn ? spreadLayout(items, turn.to) : null
  const baseLayout = turn
    ? compositeBaseDuringTurn(fromLayout, toLayout, turn.dir)
    : spreadLayout(items, viewIndex)

  return (
    <div className={spreadClass} aria-hidden={!open}>
      <div className="book-media__open-scene">
        <div className="book-media__open-volume">
          <span className="book-media__open-shadow" aria-hidden="true" />
          <span className="book-media__open-board book-media__open-board--left" aria-hidden="true" />
          <span className="book-media__open-board book-media__open-board--right" aria-hidden="true" />
          <span className="book-media__open-fore-edge" aria-hidden="true" />
          <span className="book-media__open-head-edge" aria-hidden="true" />
          <span className="book-media__open-foot-edge" aria-hidden="true" />

          <div className="book-media__open-sheets">
            <span className="book-media__open-gutter" aria-hidden="true" />

            {baseLayout ? (
              <>
                <h2 className="visually-hidden">{ariaAlt || 'Book spread'}</h2>
                <div className="book-media__open-base">
                  <SpreadPages
                    layout={baseLayout}
                    priority={!turn && viewIndex === 0}
                    sizes="(max-width: 919px) 46vw, 21rem"
                  />
                </div>
              </>
            ) : null}

            {turn && fromLayout && toLayout ? (
              <TurningLeaf
                dir={turn.dir}
                fromLayout={fromLayout}
                toLayout={toLayout}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

function TurningLeaf({ dir, fromLayout, toLayout }) {
  const side = dir === 'forward' ? 'right' : 'left'
  return (
    <div
      className={`book-media__open-leaf book-media__open-leaf--${side} book-media__open-leaf--active`}
      aria-hidden="true"
    >
      <span className="book-media__open-leaf-shade" />
      <span className="book-media__open-leaf-face book-media__open-leaf-face--front">
        <LeafFace layout={fromLayout} side={dir === 'forward' ? 'right' : 'left'} />
      </span>
      <span className="book-media__open-leaf-face book-media__open-leaf-face--back">
        <LeafFace layout={toLayout} side={dir === 'forward' ? 'left' : 'left'} />
      </span>
    </div>
  )
}

function LeafFace({ layout, side }) {
  if (layout.mode === 'panorama') {
    return <PagePhoto item={layout.panorama} className="book-media__open-photo" sizes="21rem" />
  }
  if (side === 'right') {
    return <PagePhoto item={layout.right} className="book-media__open-photo" sizes="21rem" />
  }
  if (layout.left) {
    return <PagePhoto item={layout.left} className="book-media__open-photo" sizes="21rem" />
  }
  return <Endpaper className="book-media__open-photo" />
}

function SpreadPages({ layout, priority, ariaAlt, sizes = '21rem' }) {
  if (layout.mode === 'panorama') {
    return (
      <div className="book-media__open-panorama">
        <PagePhoto
          item={layout.panorama}
          className="book-media__open-photo book-media__open-photo--panorama"
          priority={priority}
          sizes={`(max-width: 919px) 92vw, 44rem`}
          alt={ariaAlt}
        />
      </div>
    )
  }
  return (
    <>
      <div className="book-media__open-page book-media__open-page--left">
        {layout.left ? (
          <PagePhoto item={layout.left} className="book-media__open-photo" priority={priority} sizes={sizes} />
        ) : (
          <Endpaper className="book-media__open-photo" />
        )}
      </div>
      <div className="book-media__open-page book-media__open-page--right">
        <PagePhoto
          item={layout.right}
          className="book-media__open-photo"
          priority={priority}
          sizes={sizes}
          alt={ariaAlt}
        />
      </div>
    </>
  )
}

function Endpaper({ className = '' }) {
  return <span className={`book-media__open-endpaper ${className}`.trim()} aria-hidden="true" />
}

function PagePhoto({ item, className, priority, sizes, alt }) {
  const meta = imageMeta(item.image)
  const resolvedAlt = alt !== undefined ? alt : String(item.alt ?? '').trim()
  return (
    <MotionImage
      src={imageSrc(item.image, 1600)}
      alt={resolvedAlt}
      width={meta.width}
      height={meta.height}
      sizes={sizes}
      priority={priority}
      loading={priority ? undefined : 'lazy'}
      className={className}
    />
  )
}