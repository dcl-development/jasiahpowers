'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

const NAV_BREAKPOINT_PX = 960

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
  const headerRef = useRef(null)
  const toggleRef = useRef(null)
  const menuRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [headerHeight, setHeaderHeight] = useState(0)
  const [desktopNav, setDesktopNav] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia(`(min-width: ${NAV_BREAKPOINT_PX}px)`).matches
  })

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
  }, [])

  const toggleMenu = useCallback(() => {
    setMenuOpen((open) => !open)
  }, [])

  useLayoutEffect(() => {
    const header = headerRef.current
    if (!header) return

    const updateHeaderHeight = () => {
      setHeaderHeight(header.getBoundingClientRect().height)
    }

    updateHeaderHeight()
    const observer = new ResizeObserver(updateHeaderHeight)
    observer.observe(header)
    window.addEventListener('resize', updateHeaderHeight)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateHeaderHeight)
    }
  }, [])

  useEffect(() => {
    const media = window.matchMedia(`(min-width: ${NAV_BREAKPOINT_PX}px)`)
    const onChange = () => {
      setDesktopNav(media.matches)
      if (media.matches) setMenuOpen(false)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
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

  const linkClass = 'motion-link'

  const headerStyle =
    headerHeight > 0
      ? { '--site-header-h': `${headerHeight}px` }
      : undefined

  const toggleClass = menuOpen
    ? 'site-nav-toggle is-open'
    : 'site-nav-toggle'

  const mobileMenu = !desktopNav ? (
      <div
        id={menuId}
        ref={menuRef}
        className={menuOpen ? 'site-nav-menu is-open' : 'site-nav-menu'}
        role="dialog"
        aria-modal="true"
        aria-label="Primary navigation"
        hidden={!menuOpen}
        style={{ '--site-header-h': `${headerHeight}px` }}
      >
        <button
          type="button"
          className="site-nav-menu__backdrop"
          aria-label="Close menu"
          tabIndex={-1}
          onClick={closeMenu}
        />
        <div className="site-nav-menu__panel">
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
    ) : null

  return (
    <>
      <header className="site-header" ref={headerRef} style={headerStyle}>
        <a className="skip" href="#content">
          Skip to content
        </a>
        <div className="site-header__bar">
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
            aria-hidden={desktopNav ? undefined : true}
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
            className={toggleClass}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={toggleMenu}
            hidden={desktopNav ? true : undefined}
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
      </header>
      {typeof document !== 'undefined' && mobileMenu
        ? createPortal(mobileMenu, document.body)
        : null}
    </>
  )
}