'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { HistoryEntry } from '@/lib/api'
import ShareButton from '@/components/ShareButton'
import CoverImage from '@/components/CoverImage'
import { renderCaption, renderHistoryBody } from '@/lib/historyMarkup'

export default function ThisDayInHistory({ entry }: { entry: HistoryEntry | null }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!entry) return null

  return (
    <>
      {/* ── Compact Homepage Trigger Card (matches Top Picks aesthetic) ── */}
      <div className="pt-3 mt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-xs font-sans font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
            This Day in History
          </h2>
          {entry.yearLabel && (
            <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
              {entry.yearLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group w-full text-left flex gap-3.5 items-start py-1 cursor-pointer"
        >
          {entry.imageUrl && (
            <div className="w-24 sm:w-28 aspect-[4/3] shrink-0 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
              <CoverImage
                src={entry.imageUrl}
                alt={entry.title}
                monogramSize="sm"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              />
            </div>
          )}

          <div className="flex-1 min-w-0 space-y-1">
            <h3 className="text-sm sm:text-base font-bold leading-tight text-neutral-900 dark:text-neutral-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2">
              {entry.title}
            </h3>
            <div className="space-y-0.5">
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-tight line-clamp-2">
                {entry.summary}
              </p>
              <span className="inline-block text-[11px] font-sans font-semibold text-red-600 dark:text-red-400 group-hover:underline leading-none">
                Open article →
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* ── Pop-up Article Card (fixed header + scrollable body) ── */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={entry.title}
          onClick={() => setOpen(false)}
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
                  onClick={() => setOpen(false)}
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
                <p className="text-lg sm:text-xl text-neutral-600 dark:text-neutral-300 font-serif italic leading-relaxed mb-5 border-l-2 border-red-600 dark:border-red-400 pl-4">
                  {entry.summary}
                </p>
              )}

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
                      onClick={() => setOpen(false)}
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
      )}
    </>
  )
}
