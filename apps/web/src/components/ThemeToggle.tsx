'use client'

import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

export default function ThemeToggle() {
  const [mounted, setMounted] = useState(false)
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    setMounted(true)
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = () => {
      const stored = localStorage.getItem('tob-theme')
      const nextDark = stored === 'dark' || (!stored && mediaQuery.matches)
      setIsDark(nextDark)
      if (nextDark) {
        document.documentElement.classList.add('dark')
      } else {
        document.documentElement.classList.remove('dark')
      }
    }

    applyTheme()

    const handleSystemChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('tob-theme')) {
        setIsDark(e.matches)
        if (e.matches) {
          document.documentElement.classList.add('dark')
        } else {
          document.documentElement.classList.remove('dark')
        }
      }
    }

    mediaQuery.addEventListener('change', handleSystemChange)
    return () => mediaQuery.removeEventListener('change', handleSystemChange)
  }, [])

  const applyNextTheme = (nextDark: boolean) => {
    setIsDark(nextDark)
    if (nextDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('tob-theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('tob-theme', 'light')
    }
  }

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextDark = !isDark
    const rect = e.currentTarget.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2

    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => {
        ready: Promise<void>
        finished: Promise<void>
      }
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!doc.startViewTransition || prefersReducedMotion) {
      applyNextTheme(nextDark)
      return
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    )

    document.documentElement.classList.add('theme-transitioning')

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        applyNextTheme(nextDark)
      })
    })

    transition.ready
      .then(() => {
        requestAnimationFrame(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 650,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'both',
              pseudoElement: '::view-transition-new(root)',
            }
          )
        })
      })
      .catch(() => { })

    transition.finished.finally(() => {
      document.documentElement.classList.remove('theme-transitioning')
    })
  }

  if (!mounted) {
    return <div className="w-9 h-9 shrink-0" />
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="group relative w-9 h-9 rounded-full flex items-center justify-center bg-[#1B4332] text-[#D4AF37] hover:bg-[#143326] dark:bg-[#1B2621] dark:text-[#F3EFE6] dark:hover:bg-[#24332C] transition-transform duration-200 ease-out hover:scale-105 active:scale-90 shrink-0 shadow-xs border border-[#B08938]/70 overflow-hidden"
    >
      <span className="relative w-[18px] h-[18px] flex items-center justify-center">
        {/* Warm Gold 4-Point North Star (Light Mode -> switch to Dark) */}
        <svg
          className={`w-[18px] h-[18px] absolute transition-all duration-300 ease-out ${
            isDark
              ? 'opacity-0 scale-50 -rotate-45'
              : 'opacity-100 scale-100 rotate-0 group-hover:scale-110'
          }`}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
        </svg>

        {/* Warm Candle Icon (Dark Mode -> switch to Light) */}
        <svg
          className={`w-[18px] h-[18px] absolute transition-all duration-300 ease-out ${
            isDark
              ? 'opacity-100 scale-100 rotate-0 group-hover:scale-110'
              : 'opacity-0 scale-50 rotate-45'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3c1.2 1.6 1.8 2.9 1.8 4a1.8 1.8 0 0 1-3.6 0c0-1.1.6-2.4 1.8-4Z" fill="#D4AF37" stroke="#D4AF37" />
          <rect x="8.5" y="10.5" width="7" height="9.5" rx="1" />
          <line x1="6.5" y1="20" x2="17.5" y2="20" />
        </svg>
      </span>
    </button>
  )
}
