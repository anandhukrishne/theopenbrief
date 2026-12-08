'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ThemeToggle from '@/components/ThemeToggle'

const NAV_LINKS = [
  { label: 'OPENBRIEF PLUS', href: '/journal', section: 'journal' },
  { label: 'TOB EXPLAINERS', href: '/explainers', section: 'explainers' },
  { label: 'TECHNOBRIEF', href: '/tech', section: 'tech' },
  { label: 'CINĒBRIEF', href: '/cinebrief', section: 'cinebrief' },
  { label: 'GENERAL', href: '/general', section: 'general' },
  { label: 'ABOUT', href: '/about', section: 'about' },
]

function getSectionFromPathname(pathname: string): string | null {
  if (pathname.startsWith('/journal')) return 'journal'
  if (pathname.startsWith('/explainers')) return 'explainers'
  if (pathname.startsWith('/tech')) return 'tech'
  if (pathname.startsWith('/cinebrief')) return 'cinebrief'
  if (pathname.startsWith('/general')) return 'general'
  if (pathname.startsWith('/about')) return 'about'
  return null
}

function shouldHideSiteHeader(pathname: string): boolean {
  if (pathname === '/') return true
  if (pathname.startsWith('/articles/')) return true
  if (pathname.startsWith('/history/')) return true
  return false
}

export default function SiteHeader() {
  const pathname = usePathname() || '/'
  const hidden = shouldHideSiteHeader(pathname)
  const routeSection = getSectionFromPathname(pathname)

  const [open, setOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<string | null>(routeSection)
  const navRef = useRef<HTMLElement>(null)
  const mobileMenuRef = useRef<HTMLDivElement>(null)
  const hasPositionedRef = useRef(false)
  const [pill, setPill] = useState<{ left: number; width: number; visible: boolean; animate: boolean }>({
    left: 0,
    width: 0,
    visible: false,
    animate: false,
  })

  useEffect(() => {
    setActiveSection(routeSection)
    setOpen(false)
  }, [routeSection, pathname])

  useEffect(() => {
    if (!open) return
    const onMouseDown = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onMouseDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (hidden) {
      hasPositionedRef.current = false
      setPill((prev) => ({ ...prev, visible: false, animate: false }))
      return
    }

    const updateIndicator = () => {
      const navEl = navRef.current
      if (!navEl) return
      const targetLink = activeSection
        ? (navEl.querySelector(`[data-section="${activeSection}"]`) as HTMLElement | null)
        : null

      if (!targetLink) {
        hasPositionedRef.current = false
        setPill((prev) => ({ ...prev, visible: false, animate: false }))
        return
      }

      const shouldAnimate = hasPositionedRef.current
      hasPositionedRef.current = true
      setPill({
        left: targetLink.offsetLeft,
        width: targetLink.offsetWidth,
        visible: true,
        animate: shouldAnimate,
      })
    }

    const frame = requestAnimationFrame(updateIndicator)
    window.addEventListener('resize', updateIndicator)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', updateIndicator)
    }
  }, [activeSection, hidden])

  if (hidden) return null

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-300 dark:border-neutral-800 bg-white/95 dark:bg-[#141414]/95 backdrop-blur select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        {/* Brand Logo: always the main logo, never section-specific */}
        <Link href="/" className="shrink-0 flex items-center">
          <img
            src="/logo.png"
            alt="TheOpenBrief.app"
            width={180}
            height={32}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="h-7 sm:h-8 w-auto object-contain dark:hidden"
          />
          <img
            src="/logo-white.png"
            alt="TheOpenBrief.app"
            width={180}
            height={32}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="h-7 sm:h-8 w-auto object-contain hidden dark:block"
          />
        </Link>

        {/* Desktop Nav with Persistent Sliding Red Pill (>= 1100px) */}
        <nav
          ref={navRef}
          className="relative hidden min-[1100px]:flex items-center gap-0.5 lg:gap-1 text-xs font-bold tracking-wider uppercase"
        >
          <span
            aria-hidden="true"
            style={{
              transform: `translate3d(${pill.left}px, 0, 0)`,
              width: `${pill.width}px`,
            }}
            className={`pointer-events-none absolute top-0 bottom-0 left-0 z-0 rounded-full bg-red-600 shadow-xs ${
              pill.animate ? 'transition-[transform,width,opacity] duration-300 ease-out' : 'transition-none'
            } ${
              pill.visible ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {NAV_LINKS.map((l) => {
            const isActive = activeSection === l.section
            return (
              <Link
                key={l.href}
                href={l.href}
                data-section={l.section}
                onClick={() => setActiveSection(l.section)}
                className={`relative z-10 px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-white font-bold'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {l.label}
              </Link>
            )
          })}
        </nav>

        {/* Right Controls: ThemeToggle + Compact Hamburger Popover (< 1100px) */}
        <div ref={mobileMenuRef} className="relative flex items-center gap-3">
          <ThemeToggle />
          <button
            type="button"
            className="min-[1100px]:hidden p-2 rounded-full text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            <span className="w-5 h-3.5 relative flex flex-col justify-between">
              <span
                className={`block h-[2px] w-full bg-current rounded-full origin-center transition-all duration-300 ease-in-out ${
                  open ? 'translate-y-[6px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-[2px] w-full bg-current rounded-full transition-all duration-200 ease-in-out ${
                  open ? 'opacity-0 scale-x-0' : 'opacity-100 scale-x-100'
                }`}
              />
              <span
                className={`block h-[2px] w-full bg-current rounded-full origin-center transition-all duration-300 ease-in-out ${
                  open ? '-translate-y-[6px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>

          {/* Compact Rounded Popover Menu */}
          {open && (
            <div className="min-[1100px]:hidden absolute right-0 top-full mt-2 w-56 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161616] shadow-xl p-1.5 z-40 flex flex-col gap-0.5">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="text-xs font-bold tracking-wider uppercase px-3.5 py-2 rounded-xl text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 transition-colors"
              >
                HOME
              </Link>
              {NAV_LINKS.map((l) => {
                const isActive = activeSection === l.section
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={`text-xs font-bold tracking-wider uppercase px-3.5 py-2 rounded-xl transition-colors ${
                      isActive
                        ? 'bg-red-600 text-white font-bold shadow-xs'
                        : 'text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
                    }`}
                  >
                    {l.label}
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
