'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

const NAV = [
  { href: '/projects', label: 'Projects' },
  { href: '/photos', label: 'Photos' },
  { href: '/shop', label: 'Shop' },
  { href: '/video', label: 'Video' },
  { href: '/contact', label: 'Contact' },
]

function NavLinks({ pathname, musicLink, linkClassName, onNavigate }) {
  return (
    <>
      {NAV.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.href}
            href={item.href}
            className={linkClassName}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
          >
            {item.label}
          </Link>
        )
      })}
      <a
        className={linkClassName}
        href={musicLink}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onNavigate}
      >
        Music
      </a>
    </>
  )
}

export default function Header({ title, musicLink }) {
  const pathname = usePathname()
  const menuId = useId()
  const barRef = useRef(null)
  const measureRef = useRef(null)
  const toggleRef = useRef(null)
  const menuRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [compactNav, setCompactNav] = useState(false)
  const [headerHeight, setHeaderHeight] = useState(0)

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
  }, [])

  const openMenu = useCallback(() => {
    setMenuOpen(true)
  }, [])

  useLayoutEffect(() => {
    const header = barRef.current?.closest('header')
    const bar = barRef.current
    const measure = measureRef.current
    if (!bar || !measure) return

  const updateHeaderHeight = () => {
      if (header) {
        setHeaderHeight(header.getBoundingClientRect().height)
      }
    }

    const update = () => {
      updateHeaderHeight()
      const barStyles = getComputedStyle(bar)
      const gap = parseFloat(barStyles.columnGap || barStyles.gap) || 16
      const logo = bar.querySelector('.wordmark')
      const logoWidth = logo?.getBoundingClientRect().width ?? 0
      const navWidth = measure.scrollWidth
      const toggleReserve = 44
      const available = bar.clientWidth - logoWidth - gap - toggleReserve - 4
      const nextCompact = available < navWidth
      setCompactNav(nextCompact)
      if (!nextCompact) {
        setMenuOpen(false)
      }
    }

    const observer = new ResizeObserver(update)
    observer.observe(bar)
    observer.observe(measure)
    const logo = bar.querySelector('.wordmark')
    if (logo) observer.observe(logo)
    if (header) observer.observe(header)

    update()
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  useEffect(() => {
    const onPopState = () => setMenuOpen(false)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMenu()
        toggleRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen, closeMenu])

  useEffect(() => {
    if (!menuOpen || !menuRef.current) return
    const firstLink = menuRef.current.querySelector('a')
    firstLink?.focus()
  }, [menuOpen])

  const headerClass = ['site-header', compactNav ? 'is-compact-nav' : '']
    .filter(Boolean)
    .join(' ')

  const linkClass = 'motion-link'

  const headerStyle =
    headerHeight > 0
      ? { '--site-header-h': `${headerHeight}px` }
      : undefined

  return (
    <header className={headerClass} style={headerStyle}>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <div className="site-header__bar" ref={barRef}>
        <Link href="/" className="wordmark" aria-label={title}>
          <Image
            src="/brand/logo-wordmark-black.png"
            alt=""
            width={417}
            height={305}
            priority
            className="wordmark__logo"
          />
          <span className="visually-hidden">{title}</span>
        </Link>

        <nav
          className="site-nav site-nav--inline"
          aria-label="Primary"
          hidden={compactNav}
        >
          <div className="site-nav__group">
            <NavLinks
              pathname={pathname}
              musicLink={musicLink}
              linkClassName={linkClass}
            />
          </div>
        </nav>

        <button
          type="button"
          ref={toggleRef}
          className="site-nav-toggle"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => (menuOpen ? closeMenu() : openMenu())}
          hidden={!compactNav}
        >
          <span className="visually-hidden">
            {menuOpen ? 'Close menu' : 'Open menu'}
          </span>
          <span className="site-nav-toggle__bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
      </div>

      <nav
        ref={measureRef}
        className="site-nav site-nav--measure"
        aria-hidden="true"
        tabIndex={-1}
      >
        <div className="site-nav__group">
          <NavLinks
            pathname={pathname}
            musicLink={musicLink}
            linkClassName={linkClass}
          />
        </div>
      </nav>

      {compactNav ? (
        <div
          id={menuId}
          ref={menuRef}
          className={menuOpen ? 'site-nav-menu is-open' : 'site-nav-menu'}
          role="dialog"
          aria-modal="true"
          aria-label="Primary navigation"
          hidden={!menuOpen}
        >
          <button
            type="button"
            className="site-nav-menu__backdrop"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={closeMenu}
          />
          <div className="site-nav-menu__panel">
            <button
              type="button"
              className="site-nav-menu__close motion-link"
              onClick={closeMenu}
            >
              Close
            </button>
            <nav className="site-nav site-nav--overlay" aria-label="Primary">
              <div className="site-nav__group site-nav__group--stack">
                <NavLinks
                  pathname={pathname}
                  musicLink={musicLink}
                  linkClassName={linkClass}
                  onNavigate={closeMenu}
                />
              </div>
            </nav>
          </div>
        </div>
      ) : null}
    </header>
  )
}