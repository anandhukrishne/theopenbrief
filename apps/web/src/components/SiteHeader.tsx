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

export default function SiteHeader({ section }: { section?: string | null }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [pendingSection, setPendingSection] = useState<string | null | undefined>(section)
  const navRef = useRef<HTMLElement>(null)
  const mobileMenuRef = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number; visible: boolean; animate: boolean }>({
    left: 0,
    width: 0,
    visible: false,
    animate: false,
  })

  useEffect(() => {
    setPendingSection(section)
  }, [section])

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
    const activeSec = pendingSection
    const navEl = navRef.current
    if (!navEl) return

    const targetLink = activeSec
      ? (navEl.querySelector(`[data-section="${activeSec}"]`) as HTMLElement | null)
      : null

    if (!targetLink) {
      setPill((prev) => ({ ...prev, visible: false, animate: false }))
      return
    }

    const nextRect = { left: targetLink.offsetLeft, width: targetLink.offsetWidth }

    // On route transition, snap instantly to the previous pill position (no transition from 0), then glide to nextRect
    try {
      const prevRaw = sessionStorage.getItem('tob-nav-pill')
      if (prevRaw) {
        const prev = JSON.parse(prevRaw)
        if (typeof prev.left === 'number' && typeof prev.width === 'number' && prev.left !== nextRect.left) {
          setPill({ left: prev.left, width: prev.width, visible: true, animate: false })
          let innerFrame = 0
          const outerFrame = requestAnimationFrame(() => {
            innerFrame = requestAnimationFrame(() => {
              setPill({ ...nextRect, visible: true, animate: true })
              try {
                sessionStorage.setItem('tob-nav-pill', JSON.stringify(nextRect))
              } catch { }
            })
          })
          return () => {
            cancelAnimationFrame(outerFrame)
            if (innerFrame) cancelAnimationFrame(innerFrame)
          }
        }
      }
    } catch { }

    setPill({ ...nextRect, visible: true, animate: false })
    try {
      sessionStorage.setItem('tob-nav-pill', JSON.stringify(nextRect))
    } catch { }
  }, [pendingSection])

  const handleDesktopNavClick = (sec: string, e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = e.currentTarget
    const current = pill.visible ? { left: pill.left, width: pill.width } : { left: el.offsetLeft, width: el.offsetWidth }
    try {
      sessionStorage.setItem('tob-nav-pill', JSON.stringify(current))
    } catch { }
    setPendingSection(sec)
    setPill({ left: el.offsetLeft, width: el.offsetWidth, visible: true, animate: true })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-300 dark:border-neutral-800 bg-white/95 dark:bg-[#141414]/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        {/* Brand Logo:always the main logo, never section-specific */}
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

        {/* Desktop Nav with Sliding Red Pill (>= 1100px) */}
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
            const isActive = pendingSection === l.section
            return (
              <Link
                key={l.href}
                href={l.href}
                data-section={l.section}
                onClick={(e) => handleDesktopNavClick(l.section, e)}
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
                className={`text-xs font-bold tracking-wider uppercase px-3.5 py-2 rounded-xl transition-colors ${
                  pathname === '/'
                    ? 'bg-red-600 text-white font-bold shadow-xs'
                    : 'text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
                }`}
              >
                HOME
              </Link>
              {NAV_LINKS.map((l) => {
                const isActive = section === l.section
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
