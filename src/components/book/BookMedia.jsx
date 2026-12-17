'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { imageMeta, imageSrc } from '@/lib/image'
import { alignBook, captureBookPose, BOOK_ALIGN_MS, BOOK_OPEN_MS } from './bookMotion'

const TURN = 780
const PHOTO_WIDTH = 1200
const spread = (items, i) => ({ left: i ? items[i * 2 - 1] : null, right: items[i * 2] })
const spreadForPhoto = (i) => Math.ceil(i / 2)

function Photo({ item, thumb = false }) {
  if (!item) return <span className="reader-endpaper" aria-hidden="true" />
  const meta = imageMeta(item.image)
  return <Image src={imageSrc(item.image, thumb ? 240 : PHOTO_WIDTH)} unoptimized
    width={meta.width} height={meta.height} alt={thumb ? '' : item.alt || 'Photograph by Jasiah Powers'}
    loading={thumb ? 'lazy' : 'eager'} draggable={false}
    className={thumb ? 'reader-thumb-img' : 'reader-page-img'} />
}

function preload(layout) {
  return Promise.all([layout.left, layout.right].filter(Boolean).map(item => new Promise(resolve => {
    const image = new window.Image()
    const finish = () => { clearTimeout(timeout); image.onload = null; image.onerror = null; resolve() }
    const timeout = setTimeout(finish, 1200)
    image.onload = finish
    image.onerror = finish
    image.src = imageSrc(item.image, PHOTO_WIDTH)
  })))
}

function Leaf({ turn }) {
  if (!turn) return null
  const forward = turn.dir > 0
  return <div className={`reader-leaf reader-leaf--${forward ? 'next' : 'prev'}`} aria-hidden="true">
    <div className="reader-leaf-face"><Photo item={forward ? turn.from.right : turn.from.left} /></div>
    <div className="reader-leaf-face reader-leaf-face--back"><Photo item={forward ? turn.to.left : turn.to.right} /></div>
  </div>
}

export default function BookMedia({ photos, viewer, compact = false, initialOpen = false }) {
  const items = (photos || []).filter(item => item?.image?.asset)
  const count = Math.max(1, Math.ceil((items.length + 1) / 2))
  const [phase, setPhase] = useState(initialOpen ? 'open' : 'closed')
  const [index, setIndex] = useState(0)
  const [turn, setTurn] = useState(null)
  const [loading, setLoading] = useState(false)
  const [visible, setVisible] = useState(false)
  const region = useRef(null)
  const pose = useRef(null)
  const spin = useRef(null)
  const openButton = useRef(null)
  const closeButton = useRef(null)
  const timer = useRef(null)
  const busy = useRef(false)
  const mounted = useRef(false)
  const gesture = useRef(null)
  const lastSwipe = useRef(0)
  const animations = useRef([])
  const labels = viewer || {}

  useEffect(() => {
    mounted.current = true
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    if (region.current) observer.observe(region.current)
    return () => {
      mounted.current = false
      observer.disconnect()
      clearTimeout(timer.current)
      animations.current.forEach(animation => animation.cancel())
    }
  }, [])

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const focus = ref => requestAnimationFrame(() => ref.current?.focus({ preventScroll: true }))

  function openAt(target = 0) {
    if (busy.current || phase !== 'closed') return
    setIndex(target)
    void preload(spread(items, target))
    if (target + 1 < count) void preload(spread(items, target + 1))
    if (reduced()) { setPhase('open'); focus(closeButton); return }
    busy.current = true
    // Capture the current animated matrices before stopping idle motion.
    const elements = [pose.current, spin.current]
    const matrices = captureBookPose(...elements)
    setPhase('aligning')
    animations.current = alignBook(...elements, matrices)
    timer.current = setTimeout(() => {
      setPhase('opening')
      animations.current.forEach(animation => animation.cancel())
      animations.current = []
      timer.current = setTimeout(() => {
        busy.current = false
        setPhase('open')
        focus(closeButton)
      }, BOOK_OPEN_MS)
    }, BOOK_ALIGN_MS)
  }

  function close() {
    if (busy.current || phase !== 'open') return
    if (reduced()) { setPhase('closed'); focus(openButton); return }
    busy.current = true
    setPhase('closing')
    timer.current = setTimeout(() => {
      busy.current = false
      setPhase('closed')
      focus(openButton)
    }, BOOK_OPEN_MS)
  }

  async function goTo(target) {
    const next = Math.max(0, Math.min(count - 1, target))
    if (busy.current) return
    if (phase === 'closed') return openAt(next)
    if (phase !== 'open' || next === index) return
    if (reduced()) { setIndex(next); return }
    busy.current = true
    setLoading(true)
    const to = spread(items, next)
    await preload(to)
    if (!mounted.current) return
    setLoading(false)
    setTurn({ from: spread(items, index), to, dir: next > index ? 1 : -1 })
    timer.current = setTimeout(() => {
      setIndex(next)
      setTurn(null)
      busy.current = false
      if (next + 1 < count) void preload(spread(items, next + 1))
      if (next > 0) void preload(spread(items, next - 1))
    }, TURN)
  }

  const expanded = phase === 'opening' || phase === 'open'
  const ready = phase === 'open' && !turn && !loading
  const current = spread(items, index)
  const left = turn?.dir === -1 ? turn.to.left : current.left
  const right = turn?.dir === 1 ? turn.to.right : current.right
  const first = index === 0 ? 1 : index * 2
  const last = Math.min(items.length, index * 2 + 1)
  const status = items.length ? `Photos ${first === last ? first : `${first}–${last}`} of ${items.length}` : 'Book preview'

  return <div ref={region} role={compact ? undefined : "region"} aria-hidden={compact || undefined}
    aria-label={compact ? undefined : labels.mediaViewerRegionLabel || 'Interactive photo book'}
    data-book-arrival={initialOpen ? "true" : undefined} tabIndex={initialOpen ? -1 : undefined}
    className={`book-reader book-reader--${phase}${compact ? ' book-reader--compact' : ''}${visible ? '' : ' book-reader--paused'}`}
    onKeyDown={event => {
      if (phase !== 'open') return
      if (event.key === 'Escape') { event.preventDefault(); close() }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); goTo(index + (event.key === 'ArrowRight' ? 1 : -1))
      }
    }}>
    <div className="reader-stage"
      onTouchStart={event => { const t = event.touches[0]; gesture.current = t ? [t.clientX, t.clientY] : null }}
      onTouchEnd={event => {
        const t = event.changedTouches[0]
        if (!t || !gesture.current || !ready) return
        const dx = t.clientX - gesture.current[0], dy = t.clientY - gesture.current[1]
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          lastSwipe.current = Date.now(); goTo(index + (dx < 0 ? 1 : -1))
        }
      }}>
      <div className="reader-shadow" aria-hidden="true" />
      <div className="reader-perspective" aria-hidden={!expanded}>
        <div className="reader-center">
          <div className="reader-pose" ref={pose}>
            <div className="reader-spin" ref={spin}>
              <div className="reader-assembly">
                <div className="reader-block">
                  <span className="reader-back-board" />
                  <span className="reader-block-spine" /><span className="reader-block-edge" />
                  <span className="reader-block-head" /><span className="reader-block-foot" />
                  <div className="reader-paper"><Photo item={right} /></div>
                </div>
                <div className="reader-hinged-cover">
                  <span className="reader-cover-outside" />
                  <div className="reader-cover-inside"><Photo item={left} /></div>
                </div>
                <Leaf turn={turn} />
              </div>
            </div>
          </div>
        </div>
      </div>
      {!compact && phase === 'closed' && <button ref={openButton} type="button" className="reader-hit"
        aria-label="Open Let’s Figure It Out" title="Open book" onClick={() => openAt()} />}
      {!compact && expanded && <div className="reader-page-hits">
        <button type="button" aria-label="Turn to previous spread" disabled={!ready || index === 0}
          onClick={() => { if (Date.now() - lastSwipe.current > 450) goTo(index - 1) }} />
        <button type="button" aria-label="Turn to next spread" disabled={!ready || index === count - 1}
          onClick={() => { if (Date.now() - lastSwipe.current > 450) goTo(index + 1) }} />
      </div>}
    </div>
    {!compact && <div className="reader-controls">
      {phase === 'closed' ? <button type="button" className="reader-open-label" onClick={() => openAt()}>Open book <span aria-hidden="true">↗</span></button> : <>
        <button type="button" aria-label={labels.mediaViewerPreviousLabel || 'Previous spread'} disabled={!ready || index === 0} onClick={() => goTo(index - 1)}>←</button>
        <span className="reader-status" aria-live="polite">{loading ? 'Loading…' : status}</span>
        <button type="button" aria-label={labels.mediaViewerNextLabel || 'Next spread'} disabled={!ready || index === count - 1} onClick={() => goTo(index + 1)}>→</button>
        <button type="button" ref={closeButton} disabled={!ready} onClick={close}>Close</button>
      </>}
    </div>}
    {(!compact || expanded) && items.length > 0 && <ul className="reader-thumbs" aria-label="Jump to photo">
      {items.map((item, i) => <li key={`${item.image.asset._ref || 'photo'}-${i}`}>
        <button type="button" aria-label={item.alt || `Photo ${i + 1}`} aria-pressed={expanded && spreadForPhoto(i) === index}
          disabled={phase !== 'closed' && !ready} onClick={() => goTo(spreadForPhoto(i))}>
          <Photo item={item} thumb />
        </button>
      </li>)}
    </ul>}
  </div>
}
