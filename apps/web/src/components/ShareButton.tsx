'use client'

import { useEffect, useRef, useState } from 'react'

interface ShareButtonProps {
  title: string
  slug: string
  excerpt?: string
}

export default function ShareButton({ title, slug, excerpt }: ShareButtonProps) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [canNativeShare, setCanNativeShare] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const articleUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://theopenbrief.app/articles/${slug}`

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function')
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const copyTitleAndCardLink = async () => {
    const textToCopy = `${title}\n${articleUrl}`
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea')
      textarea.value = textToCopy
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleMainClick = async () => {
    await copyTitleAndCardLink()
    setOpen((prev) => !prev)
  }

  const handleNativeShare = async () => {
    if (!canNativeShare) return
    try {
      await navigator.share({
        title,
        text: excerpt ? `${title} — ${excerpt}` : title,
        url: articleUrl,
      })
      setOpen(false)
    } catch {
      // User cancelled native share
    }
  }

  const handleMouseEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    setOpen(true)
  }

  const handleMouseLeave = () => {
    closeTimerRef.current = setTimeout(() => {
      setOpen(false)
    }, 180)
  }

  const encodedUrl = encodeURIComponent(articleUrl)
  const encodedTitle = encodeURIComponent(title)
  const encodedShareText = encodeURIComponent(`${title}\n${articleUrl}`)

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative inline-flex items-center"
    >
      {/* Floating Facebook-style Pop-Up Share Tray */}
      <div
        role="menu"
        aria-label="Share options"
        className={`absolute bottom-full left-0 sm:left-auto sm:right-0 mb-2.5 z-30 max-w-[calc(100vw-2rem)] flex items-center gap-1.5 p-1.5 rounded-xl bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-700 shadow-xl transition-all duration-200 ease-out origin-bottom-left sm:origin-bottom-right ${
          open
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-2 scale-95 pointer-events-none'
        }`}
      >
        {/* 1. Copy Title + Link (Default Card Copy) */}
        <button
          type="button"
          onClick={copyTitleAndCardLink}
          title="Copy title and link"
          aria-label="Copy title and link"
          style={{ transitionDelay: open ? '0ms' : '0ms' }}
          className={`group w-9 h-9 rounded-lg border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:border-red-600 hover:text-red-600 dark:hover:border-red-400 dark:hover:text-red-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-all duration-200 ease-out ${
            open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
          }`}
        >
          {copied ? (
            <svg className="w-4 h-4 text-emerald-600 dark:text-emerald-400 transition-transform duration-150 ease-out group-hover:-translate-y-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <svg className="w-4 h-4 transition-transform duration-150 ease-out group-hover:-translate-y-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          )}
        </button>

        {/* 2. X / Twitter */}
        <a
          href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on X"
          aria-label="Share on X"
          style={{ transitionDelay: open ? '50ms' : '0ms' }}
          className={`group w-9 h-9 rounded-lg border border-neutral-800 dark:border-neutral-600 flex items-center justify-center text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition-all duration-200 ease-out ${
            open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
          }`}
        >
          <svg className="w-4 h-4 fill-current transition-transform duration-150 ease-out group-hover:-translate-y-0.5" viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>

        {/* 3. LinkedIn */}
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on LinkedIn"
          aria-label="Share on LinkedIn"
          style={{ transitionDelay: open ? '100ms' : '0ms' }}
          className={`group w-9 h-9 rounded-lg border border-[#0A66C2] flex items-center justify-center text-[#0A66C2] hover:bg-[#0A66C2]/10 transition-all duration-200 ease-out ${
            open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
          }`}
        >
          <svg className="w-4 h-4 fill-current transition-transform duration-150 ease-out group-hover:-translate-y-0.5" viewBox="0 0 24 24">
            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
          </svg>
        </a>

        {/* 4. WhatsApp */}
        <a
          href={`https://wa.me/?text=${encodedShareText}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on WhatsApp"
          aria-label="Share on WhatsApp"
          style={{ transitionDelay: open ? '150ms' : '0ms' }}
          className={`group w-9 h-9 rounded-lg border border-[#25D366] flex items-center justify-center text-[#16A34A] dark:text-[#25D366] hover:bg-[#25D366]/10 transition-all duration-200 ease-out ${
            open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
          }`}
        >
          <svg className="w-4 h-4 fill-current transition-transform duration-150 ease-out group-hover:-translate-y-0.5" viewBox="0 0 24 24">
            <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.391c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.828 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.188.109-1.922-.125-.453-.141-1.031-.328-1.766-.656-3.094-1.344-5.109-4.484-5.266-4.688-.156-.203-1.25-1.672-1.25-3.188 0-1.516.797-2.266 1.078-2.578.281-.313.609-.391.813-.391.203 0 .406.016.578.016.188 0 .438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.328.391-.469.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.656 2.047 1.141 1.016 2.094 1.328 2.391 1.484.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.141.266.109 1.719.813 2.016.953.297.141.484.219.563.344.078.125.078.719-.172 1.422z" />
          </svg>
        </a>

        {/* 5. Email */}
        <a
          href={`mailto:?subject=${encodedTitle}&body=${encodedShareText}`}
          title="Share via Email"
          aria-label="Share via Email"
          style={{ transitionDelay: open ? '200ms' : '0ms' }}
          className={`group w-9 h-9 rounded-lg border border-orange-500 flex items-center justify-center text-orange-600 dark:text-orange-400 hover:bg-orange-500/10 transition-all duration-200 ease-out ${
            open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
          }`}
        >
          <svg className="w-4 h-4 transition-transform duration-150 ease-out group-hover:-translate-y-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
        </a>

        {/* 6. Native OS Share Sheet (when supported) */}
        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            title="More share options"
            aria-label="More share options"
            style={{ transitionDelay: open ? '250ms' : '0ms' }}
            className={`group w-9 h-9 rounded-lg border border-neutral-300 dark:border-neutral-600 flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:border-neutral-900 dark:hover:border-white hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-all duration-200 ease-out ${
              open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
            }`}
          >
            <svg className="w-4 h-4 transition-transform duration-150 ease-out group-hover:-translate-y-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
          </button>
        )}
      </div>

      {/* Main Share Pill Button */}
      <button
        type="button"
        onClick={handleMainClick}
        aria-expanded={open}
        aria-label="Share article (copies title and link)"
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D1320] text-neutral-700 dark:text-neutral-200 hover:border-neutral-900 dark:hover:border-neutral-400 hover:text-black dark:hover:text-white active:scale-95 transition-all text-xs font-sans font-semibold"
      >
        {copied ? (
          <>
            <svg className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
          </>
        ) : (
          <>
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            <span>Share</span>
          </>
        )}
      </button>
    </div>
  )
}
