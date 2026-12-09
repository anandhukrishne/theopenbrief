'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { HistoryEntry } from '@/lib/api'
import { getAuthorSlug } from '@/lib/utils'
import ShareButton from '@/components/ShareButton'
import LocalDate from '@/components/LocalDate'
import { renderCaption, renderHistoryBody } from '@/lib/historyMarkup'

interface HistoryModalProps {
  entry: HistoryEntry | null
  onClose: () => void
}

export default function HistoryModal({ entry, onClose }: HistoryModalProps) {
  useEffect(() => {
    if (!entry) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [entry, onClose])

  if (!entry) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={entry.title}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs px-0 sm:px-6 flex items-stretch justify-center"
    >
      <article
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-7xl h-full max-h-screen flex flex-col bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border-x border-neutral-200 dark:border-neutral-800 shadow-2xl"
      >
        {/* Fixed Modal Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 sm:gap-4 px-3.5 sm:px-8 py-2.5 sm:py-3.5 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] z-30">
          <div className="flex items-center gap-1.5 sm:gap-2 font-sans text-[10px] sm:text-xs uppercase tracking-wider font-bold text-red-600 dark:text-red-400 min-w-0 whitespace-nowrap truncate">
            <span className="truncate">This Day in History</span>
            {entry.yearLabel && (
              <>
                <span className="text-neutral-400 shrink-0">/</span>
                <span className="text-neutral-600 dark:text-neutral-300 shrink-0">{entry.yearLabel}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ShareButton
              title={entry.title}
              slug={entry.slug}
              excerpt={entry.summary}
              placement="bottom"
              compactMobile
              url={
                typeof window !== 'undefined'
                  ? `${window.location.origin}/history/${entry.slug}`
                  : `https://theopenbrief.app/history/${entry.slug}`
              }
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:border-neutral-400 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable Article Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 sm:py-8">
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.1] text-neutral-900 dark:text-neutral-50 tracking-tight mb-3">
            {entry.title}
          </h1>

          {entry.summary && (
            <p className="text-lg sm:text-xl text-neutral-600 dark:text-neutral-300 font-serif italic leading-relaxed mb-3 border-l-2 border-red-600 dark:border-red-400 pl-4">
              {entry.summary}
            </p>
          )}

          {/* Byline Strip (matches article pages) */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-2 mb-4 border-y border-neutral-200 dark:border-neutral-800 text-xs font-sans text-neutral-500 dark:text-neutral-400 font-medium">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <span className="inline-flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-neutral-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <Link
                  href={`/authors/${getAuthorSlug(entry.authorName)}`}
                  onClick={onClose}
                  className="font-medium text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:underline transition-colors"
                >
                  {entry.authorName}
                </Link>
                {entry.authorBadgeLabel && (
                  <span className="px-1.5 py-0.5 text-[10px] font-sans font-semibold rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                    {entry.authorBadgeLabel}
                  </span>
                )}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-neutral-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <LocalDate date={entry.publishedDate} format="long" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-neutral-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>{entry.readTime} min read</span>
              </span>
            </div>
          </div>

          {entry.imageUrl && (
            <figure className="mb-6 w-full">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-sm border border-neutral-200 dark:border-neutral-800">
                <img
                  src={entry.imageUrl}
                  alt={entry.title}
                  className="w-full h-full object-cover"
                />
              </div>
              {entry.imageCaption && (
                <figcaption className="mt-2 text-xs font-sans text-neutral-500 dark:text-neutral-400 text-center font-medium">
                  {renderCaption(entry.imageCaption)}
                </figcaption>
              )}
            </figure>
          )}

          {entry.content && (
            <div className="text-neutral-800 dark:text-neutral-200 leading-[1.8] sm:leading-[1.9] text-base sm:text-lg space-y-5">
              {renderHistoryBody(entry.content)}
            </div>
          )}

          {entry.linkUrl && (
            <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
              <span className="text-xs font-sans uppercase tracking-wider text-neutral-400 font-semibold">
                Reference
              </span>
              {entry.linkUrl.startsWith('/') ? (
                <Link
                  href={entry.linkUrl}
                  onClick={onClose}
                  className="text-xs font-sans font-bold text-red-600 dark:text-red-400 hover:underline"
                >
                  Read Full Dispatch →
                </Link>
              ) : (
                <a
                  href={entry.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-sans font-bold text-red-600 dark:text-red-400 hover:underline"
                >
                  Open Reference ↗
                </a>
              )}
            </div>
          )}
        </div>
      </article>
    </div>
  )
}
