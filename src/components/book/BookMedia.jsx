'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { imageMeta, imageSrc } from '@/lib/image'
import CurvedBookPage from '@/components/book/CurvedBookPage'
import { primeSpinForOpen, settleSpinForClose, settleSpinForOpen, BOOK_OPEN_MS } from './bookMotion'

const TURN = 780
const STATIONARY_REVEAL_MS = Math.round(TURN * 0.58)
const PHOTO_WIDTH = 1200

function spreadIndexForPhoto(photoIndex) {
  return Math.floor(photoIndex / 2)
}

function spread(items, spreadIndex) {
  const leftIndex = spreadIndex * 2
  const rightIndex = Math.min(leftIndex + 1, items.length - 1)
  return { left: items[leftIndex], right: items[rightIndex] }
}

function wrapSpreadIndex(index, spreadCount, delta) {
  return (index + delta + spreadCount) % spreadCount
}

function turnDirection(from, to, spreadCount) {
  if (from === to) return 1
  const forward = (to - from + spreadCount) % spreadCount
  const backward = (from - to + spreadCount) % spreadCount
  return forward <= backward ? 1 : -1
}

/** Stationary pages under the leaf: destination where already exposed, source until the leaf covers the rest. */
function stationaryDuringTurn(turn) {
  if (!turn) return null
  const { from, to, dir, revealStationary } = turn
  if (dir > 0) {
    return {
      left: revealStationary ? to.left : from.left,
      right: to.right,
    }
  }
  return {
    left: to.left,
    right: revealStationary ? to.right : from.right,
  }
}

function Photo({ item, thumb = false }) {
  if (!item) return null
  const meta = imageMeta(item.image)
  return (
    <Image
      src={imageSrc(item.image, thumb ? 240 : PHOTO_WIDTH)}
      unoptimized
      width={meta.width}
      height={meta.height}
      alt={thumb ? '' : item.alt || 'Photograph by Jasiah Powers'}
      loading={thumb ? 'lazy' : 'eager'}
      draggable={false}
      className={thumb ? 'reader-thumb-img' : 'reader-page-img'}
    />
  )
}

function preload(layout) {
  return Promise.all(
    [layout.left, layout.right]
      .filter(Boolean)
      .map(
        (item) =>
          new Promise((resolve) => {
            const image = new window.Image()
            const finish = () => {
              clearTimeout(timeout)
              image.onload = null
              image.onerror = null
              resolve()
            }
            const timeout = setTimeout(finish, 1200)
            image.onload = finish
            image.onerror = finish
            image.src = imageSrc(item.image, PHOTO_WIDTH)
          })
      )
  )
}

function Leaf({ turn }) {
  if (!turn) return null
  const forward = turn.dir > 0
  return (
    <div className={`reader-leaf reader-leaf--${forward ? 'next' : 'prev'}`} aria-hidden="true">
      <div className="reader-leaf-face">
        <CurvedBookPage
          item={forward ? turn.from.right : turn.from.left}
          side={forward ? 'right' : 'left'}
          face="front"
          leaf
        />
      </div>
      <div className="reader-leaf-face reader-leaf-face--back">
        <CurvedBookPage
          item={forward ? turn.to.left : turn.to.right}
          side={forward ? 'left' : 'right'}
          face="back"
          leaf
        />
      </div>
    </div>
  )
}

export default function BookMedia({ photos, viewer, initialOpen = false }) {
  const items = (photos || []).filter((item) => item?.image?.asset)
  const spreadCount = items.length ? Math.ceil(items.length / 2) : 0
  const [phase, setPhase] = useState(initialOpen ? 'open' : 'closed')
  const [index, setIndex] = useState(0)
  const [turn, setTurn] = useState(null)
  const [loading, setLoading] = useState(false)
  const [visible, setVisible] = useState(false)
  const [motionBusy, setMotionBusy] = useState(false)
  const region = useRef(null)
  const pose = useRef(null)
  const spin = useRef(null)
  const toggleButton = useRef(null)
  const timer = useRef(null)
  const revealTimer = useRef(null)
  const busy = useRef(false)
  const mounted = useRef(false)
  const gesture = useRef(null)
  const lastSwipe = useRef(0)
  const labels = viewer || {}

  useEffect(() => {
    mounted.current = true
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    if (region.current) observer.observe(region.current)
    if (initialOpen && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      requestAnimationFrame(() => primeSpinForOpen(spin.current))
    }
    return () => {
      mounted.current = false
      observer.disconnect()
      clearTimeout(timer.current)
      clearTimeout(revealTimer.current)
    }
  }, [initialOpen])

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const focus = (ref) => requestAnimationFrame(() => ref.current?.focus({ preventScroll: true }))

  function openAt(target = 0) {
    if (busy.current || phase !== 'closed' || !spreadCount) return
    setIndex(target)
    void preload(spread(items, target))
    if (target + 1 < spreadCount) void preload(spread(items, target + 1))
    if (reduced()) {
      primeSpinForOpen(spin.current)
      setPhase('open')
      return
    }
    busy.current = true
    setMotionBusy(true)
    setPhase('opening')
    void settleSpinForOpen(spin.current)
    timer.current = setTimeout(() => {
      busy.current = false
      setMotionBusy(false)
      setPhase('open')
    }, BOOK_OPEN_MS)
  }

  function close() {
    if (busy.current || phase !== 'open') return
    if (reduced()) {
      settleSpinForClose(spin.current).finally(() => setPhase('closed'))
      focus(toggleButton)
      return
    }
    busy.current = true
    setMotionBusy(true)
    setPhase('closing')
    void settleSpinForClose(spin.current)
    timer.current = setTimeout(() => {
      busy.current = false
      setMotionBusy(false)
      setPhase('closed')
      focus(toggleButton)
    }, BOOK_OPEN_MS)
  }

  async function turnToSpread(next, dir) {
    if (!spreadCount || busy.current) return
    if (phase === 'closed') return openAt(next)
    if (phase !== 'open') return
    if (next === index && spreadCount < 2) return
    if (reduced()) {
      setIndex(next)
      return
    }
    busy.current = true
    setLoading(true)
    const from = spread(items, index)
    const to = spread(items, next)
    await Promise.all([preload(from), preload(to)])
    if (!mounted.current) return
    setLoading(false)
    clearTimeout(revealTimer.current)
    setTurn({
      from: spread(items, index),
      to,
      dir,
      revealStationary: false,
    })
    revealTimer.current = setTimeout(() => {
      setTurn((current) =>
        current && !current.revealStationary
          ? { ...current, revealStationary: true }
          : current
      )
    }, STATIONARY_REVEAL_MS)
    timer.current = setTimeout(() => {
      clearTimeout(revealTimer.current)
      setIndex(next)
      setTurn(null)
      busy.current = false
      void preload(spread(items, wrapSpreadIndex(next, spreadCount, 1)))
      void preload(spread(items, wrapSpreadIndex(next, spreadCount, -1)))
    }, TURN)
  }

  function step(delta) {
    if (!spreadCount) return
    const next = wrapSpreadIndex(index, spreadCount, delta)
    if (phase === 'open' && next === index && spreadCount < 2) return
    void turnToSpread(next, delta > 0 ? 1 : -1)
  }

  function jumpToSpread(target) {
    if (!spreadCount) return
    const next = ((target % spreadCount) + spreadCount) % spreadCount
    if (phase === 'closed') return openAt(next)
    if (next === index) return
    void turnToSpread(next, turnDirection(index, next, spreadCount))
  }

  const expanded = phase === 'opening' || phase === 'open'
  const ready = phase === 'open' && !turn && !loading
  const resting = spread(items, index)
  const underTurn = stationaryDuringTurn(turn)
  const left = underTurn ? underTurn.left : resting.left
  const right = underTurn ? underTurn.right : resting.right
  const liveStatus = loading
    ? 'Loading photos'
    : spreadCount
      ? `Spread ${index + 1} of ${spreadCount}`
      : 'Book preview'

  return (
    <div
      ref={region}
      role="region"
      aria-label={labels.mediaViewerRegionLabel || 'Interactive photo book'}
      data-book-arrival={initialOpen ? 'true' : undefined}
      tabIndex={initialOpen ? -1 : undefined}
      className={`book-reader book-reader--${phase}${visible ? '' : ' book-reader--paused'}`}
      onKeyDown={(event) => {
        if (phase !== 'open') return
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          step(event.key === 'ArrowRight' ? 1 : -1)
        }
      }}
    >
      <div className={`reader-shell${expanded ? ' reader-shell--open' : ''}`}>
        {expanded && spreadCount > 1 ? (
          <button
            type="button"
            className="reader-nav reader-nav--prev"
            aria-label={labels.mediaViewerPreviousLabel || 'Previous spread'}
            disabled={!ready}
            onClick={() => step(-1)}
          />
        ) : null}
        <div
          className="reader-stage"
          onTouchStart={(event) => {
            const t = event.touches[0]
            gesture.current = t ? [t.clientX, t.clientY] : null
          }}
          onTouchEnd={(event) => {
            const t = event.changedTouches[0]
            if (!t || !gesture.current || !ready) return
            const dx = t.clientX - gesture.current[0]
            const dy = t.clientY - gesture.current[1]
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
              lastSwipe.current = Date.now()
              step(dx < 0 ? 1 : -1)
            }
          }}
        >
          <div className="reader-shadow" aria-hidden="true" />
          <div className="reader-perspective">
            <div className="reader-center">
              <div className="reader-pose" ref={pose}>
                <div className="reader-spin" ref={spin}>
                  <div className="reader-assembly">
                    <div className="reader-block">
                      <span className="reader-back-board" />
                      <span className="reader-block-spine" />
                      <span className="reader-block-edge" />
                      <span className="reader-block-head" />
                      <span className="reader-block-foot" />
                      <div className="reader-paper">
                        <CurvedBookPage key="stationary-right" item={right} side="right" />
                      </div>
                    </div>
                    <div className="reader-hinged-cover">
                      <span className="reader-cover-outside" />
                      <div className="reader-cover-inside">
                        <CurvedBookPage key="stationary-left" item={left} side="left" />
                      </div>
                    </div>
                    <Leaf turn={turn} />
                  </div>
                </div>
              </div>
            </div>
          </div>
          {phase === 'closed' && (
            <button
              type="button"
              className="reader-hit"
              aria-label="Open Let’s Figure It Out"
              title="Open book"
              onClick={() => openAt()}
            />
          )}
          {expanded && spreadCount > 1 && (
            <div className="reader-page-hits">
              <button
                type="button"
                aria-label="Turn to previous spread"
                disabled={!ready}
                onClick={() => {
                  if (Date.now() - lastSwipe.current > 450) step(-1)
                }}
              />
              <button
                type="button"
                aria-label="Turn to next spread"
                disabled={!ready}
                onClick={() => {
                  if (Date.now() - lastSwipe.current > 450) step(1)
                }}
              />
            </div>
          )}
        </div>
        {expanded && spreadCount > 1 ? (
          <button
            type="button"
            className="reader-nav reader-nav--next"
            aria-label={labels.mediaViewerNextLabel || 'Next spread'}
            disabled={!ready}
            onClick={() => step(1)}
          />
        ) : null}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {liveStatus}
      </p>
      {(items.length > 0 || spreadCount > 0) && (
        <div className="reader-footer">
          <div className="reader-footer__cluster">
            {items.length > 0 ? (
              <ul className="reader-thumbs" aria-label="Jump to photo">
                {items.map((item, i) => (
                  <li key={`${item.image.asset._ref || 'photo'}-${i}`}>
                    <button
                      type="button"
                      aria-label={item.alt || `Photo ${i + 1}`}
                      aria-pressed={expanded && spreadIndexForPhoto(i) === index}
                      disabled={phase !== 'closed' && !ready}
                      onClick={() => jumpToSpread(spreadIndexForPhoto(i))}
                    >
                      <Photo item={item} thumb />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {spreadCount > 0 ? (
              <button
                ref={toggleButton}
                type="button"
                className={`reader-toggle${expanded ? ' reader-toggle--close' : ' reader-toggle--open'}`}
                disabled={motionBusy || phase === 'opening' || phase === 'closing'}
                aria-label={expanded ? 'Close book' : labels.mediaViewerOpenCoverLabel || 'Open book'}
                onClick={() => (expanded ? close() : openAt())}
              >
                <span className="reader-toggle__burst" aria-hidden="true">
                  <span className="reader-toggle__face">{expanded ? 'Close' : 'Open'}</span>
                </span>
                <span className="reader-toggle__label">
                  {expanded ? 'Close book' : 'Open book'} <span aria-hidden="true">↗</span>
                </span>
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}