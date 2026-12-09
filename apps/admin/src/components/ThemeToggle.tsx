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
      const stored = localStorage.getItem('openbrief_admin_theme')
      const nextDark = stored === 'dark' || (!stored && mediaQuery.matches)
      setIsDark(nextDark)
      document.documentElement.classList.toggle('dark', nextDark)
      document.documentElement.style.colorScheme = nextDark ? 'dark' : 'light'
    }

    applyTheme()

    const handleSystemChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('openbrief_admin_theme')) {
        setIsDark(e.matches)
        document.documentElement.classList.toggle('dark', e.matches)
        document.documentElement.style.colorScheme = e.matches ? 'dark' : 'light'
      }
    }

    mediaQuery.addEventListener('change', handleSystemChange)
    return () => mediaQuery.removeEventListener('change', handleSystemChange)
  }, [])

  const applyNextTheme = (nextDark: boolean) => {
    setIsDark(nextDark)
    document.documentElement.classList.toggle('dark', nextDark)
    document.documentElement.style.colorScheme = nextDark ? 'dark' : 'light'
    localStorage.setItem('openbrief_admin_theme', nextDark ? 'dark' : 'light')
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
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 380,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        )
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
      className="group relative w-9 h-9 rounded-full flex items-center justify-center bg-[#262522] text-[#FAF7F2] hover:bg-[#383632] dark:bg-[#EDE9DF] dark:text-[#1E1D1B] dark:hover:bg-[#E0DBD0] transition-transform duration-200 ease-out hover:scale-105 active:scale-90 shrink-0 shadow-xs border border-[#383632] dark:border-[#D9D4C8] overflow-hidden"
    >
      <span className="relative w-[18px] h-[18px] flex items-center justify-center">
        <svg
          className={`absolute inset-0 w-[18px] h-[18px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 rotate-90 scale-75'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>

        <svg
          className={`absolute inset-0 w-[18px] h-[18px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark ? 'opacity-0 -rotate-90 scale-75' : 'opacity-100 rotate-0 scale-100'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      </span>
    </button>
  )
}
