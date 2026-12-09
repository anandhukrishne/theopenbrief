'use client'
import { useEffect, useRef, useState } from 'react'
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
  const menuContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onMouseDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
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

  return (
    <nav className="relative border-y-2 border-[#1B4332] dark:border-[#2D6A4F] py-[2px] bg-[#FAF7F2] dark:bg-[#101714] select-none">
      <div className="border-y border-[#B08938]/80 dark:border-[#B08938]/60">
      {/* Desktop nav (>= 1100px) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-center gap-4 text-xs sm:text-sm font-bold tracking-wider uppercase text-[#1A1916] dark:text-[#F3EFE6]">
        <div className="hidden min-[1100px]:flex items-center gap-2 sm:gap-3">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="px-[18px] py-2 rounded-full hover:bg-[#F2ECE1] dark:hover:bg-[#1B2822] hover:text-[#1B4332] dark:hover:text-[#F3EFE6] transition-colors whitespace-nowrap"
            >
              {l.label}
            </Link>
          ))}
        </div>

        {/* Mobile / Tablet (< 1100px): Hamburger menu button on left, ThemeToggle on right */}
        <div ref={menuContainerRef} className="min-[1100px]:hidden relative w-full flex items-center justify-between">
          <button
            type="button"
            className="p-2 rounded-full text-[#1A1916] dark:text-[#F3EFE6] hover:bg-[#F2ECE1] dark:hover:bg-[#1B2822] transition-colors active:scale-95"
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

          <ThemeToggle />

          {/* Compact Rounded Popover Menu */}
          {open && (
            <div className="absolute left-0 top-full mt-2 w-56 rounded-2xl border border-[#B08938]/60 dark:border-[#B08938]/40 bg-[#FAF7F2] dark:bg-[#141D19] shadow-xl p-1.5 z-40 flex flex-col gap-0.5 text-left">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="text-xs font-bold tracking-wider uppercase px-3.5 py-2 rounded-xl bg-[#1B4332] dark:bg-[#2D6A4F] text-[#F3EFE6] shadow-xs transition-colors"
              >
                HOME
              </Link>
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="text-xs font-bold tracking-wider uppercase px-3.5 py-2 rounded-xl text-[#1A1916] dark:text-[#F3EFE6] hover:bg-[#F2ECE1] dark:hover:bg-[#1B2822] transition-colors"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
    </nav>
  )
}
