'use client'

import { useEffect, useState } from 'react'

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
        document.documentElement.style.colorScheme = 'dark'
      } else {
        document.documentElement.classList.remove('dark')
        document.documentElement.style.colorScheme = 'light'
      }
    }

    applyTheme()

    const handleSystemChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('tob-theme')) {
        setIsDark(e.matches)
        if (e.matches) {
          document.documentElement.classList.add('dark')
          document.documentElement.style.colorScheme = 'dark'
        } else {
          document.documentElement.classList.remove('dark')
          document.documentElement.style.colorScheme = 'light'
        }
      }
    }

    mediaQuery.addEventListener('change', handleSystemChange)
    return () => {
      mediaQuery.removeEventListener('change', handleSystemChange)
    }
  }, [])

  const toggleTheme = () => {
    const nextDark = !isDark
    setIsDark(nextDark)
    if (nextDark) {
      document.documentElement.classList.add('dark')
      document.documentElement.style.colorScheme = 'dark'
      localStorage.setItem('tob-theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      document.documentElement.style.colorScheme = 'light'
      localStorage.setItem('tob-theme', 'light')
    }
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
      className="group relative w-9 h-9 rounded-full flex items-center justify-center bg-[#1B4332] text-[#D4AF37] hover:bg-[#143326] dark:bg-white dark:text-[#D97706] dark:hover:bg-[#FAF7F2] transition-transform duration-200 ease-out hover:scale-105 active:scale-90 shrink-0 shadow-xs border border-[#B08938]/70 overflow-hidden cursor-pointer"
    >
      <span className="relative w-[18px] h-[18px] flex items-center justify-center">
        {/* Warm Gold Christmas Tree (Light Mode -> switch to Dark) */}
        <svg
          className={`w-[19px] h-[19px] absolute transition-all duration-300 ease-out ${
            isDark
              ? 'opacity-0 scale-50 -rotate-45'
              : 'opacity-100 scale-100 rotate-0 group-hover:scale-110'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path d="M12 2L16.5 8.5H13.8L18 14H14.5L19 19.5H5L9.5 14H6L10.2 8.5H7.5L12 2Z" fill="currentColor" />
          <rect x="10.7" y="19.5" width="2.6" height="2.7" rx="0.6" fill="currentColor" opacity="0.9" />
        </svg>

        {/* Warm Sun Icon (Dark Mode -> switch to Light) */}
        <svg
          className={`w-[18px] h-[18px] absolute transition-all duration-300 ease-out ${
            isDark
              ? 'opacity-100 scale-100 rotate-0 group-hover:scale-110'
              : 'opacity-0 scale-50 rotate-45'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
          <line x1="12" y1="2.5" x2="12" y2="5" />
          <line x1="12" y1="19" x2="12" y2="21.5" />
          <line x1="5.28" y1="5.28" x2="7.05" y2="7.05" />
          <line x1="16.95" y1="16.95" x2="18.72" y2="18.72" />
          <line x1="2.5" y1="12" x2="5" y2="12" />
          <line x1="19" y1="12" x2="21.5" y2="12" />
          <line x1="5.28" y1="18.72" x2="7.05" y2="16.95" />
          <line x1="16.95" y1="7.05" x2="18.72" y2="5.28" />
        </svg>
      </span>
    </button>
  )
}
