'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'

const NAV_LINKS = [
  { label: 'OPENBRIEF PLUS', href: '/journal' },
  { label: 'TOB EXPLAINERS', href: '/explainers' },
  { label: 'TECHNOBRIEF', href: '/tech' },
  { label: 'CINĒBRIEF', href: '/cinebrief' },
  { label: 'GENERAL', href: '/general' },
  { label: 'ABOUT', href: '/about' },
]

export default function HomeNav() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      sessionStorage.removeItem('tob-nav-pill')
    } catch { }
  }, [])

  return (
    <nav className="border-b border-neutral-300 dark:border-neutral-800 bg-white dark:bg-[#141414]">
      {/* Desktop nav */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-center gap-4 text-xs sm:text-sm font-bold tracking-wider uppercase text-neutral-800 dark:text-neutral-200">
        {/* Desktop links:hidden on mobile */}
        <div className="hidden md:flex items-center gap-2 sm:gap-3">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="px-[18px] py-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800/70 hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {l.label}
            </Link>
          ))}
        </div>

        {/* Mobile: Hamburger menu button on left, ThemeToggle on right */}
        <div className="md:hidden w-full flex items-center justify-between">
          <button
            type="button"
            className="p-2 rounded-full text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            <span className="w-5 h-3.5 relative flex flex-col justify-between">
              <span
                className={`block h-[2px] w-full bg-current rounded-full origin-center transition-all duration-300 ease-in-out ${open ? 'translate-y-[6px] rotate-45' : ''
                  }`}
              />
              <span
                className={`block h-[2px] w-full bg-current rounded-full transition-all duration-200 ease-in-out ${open ? 'opacity-0 scale-x-0' : 'opacity-100 scale-x-100'
                  }`}
              />
              <span
                className={`block h-[2px] w-full bg-current rounded-full origin-center transition-all duration-300 ease-in-out ${open ? '-translate-y-[6px] -rotate-45' : ''
                  }`}
              />
            </span>
          </button>

          <ThemeToggle />
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] px-3 py-2 flex flex-col gap-0.5">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="text-sm font-bold tracking-wider uppercase px-4 py-2 rounded-full bg-red-600 text-white shadow-xs transition-colors"
          >
            HOME
          </Link>
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="text-sm font-bold tracking-wider uppercase px-4 py-2 rounded-full text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  )
}
