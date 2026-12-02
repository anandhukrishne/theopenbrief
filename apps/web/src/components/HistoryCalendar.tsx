'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { HistoryEntry } from '@/lib/api'
import ShareButton from '@/components/ShareButton'
import CoverImage from '@/components/CoverImage'
import { renderCaption, renderHistoryBody } from '@/components/ThisDayInHistory'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function HistoryCalendar({ entries }: { entries: HistoryEntry[] }) {
  const initialDate = useMemo(() => {
    if (entries.length > 0 && entries[0].entryDate) {
      const [y, m] = entries[0].entryDate.split('-').map(Number)
      if (y && m) return new Date(y, m - 1, 1)
    }
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  }, [entries])

  const [viewMonth, setViewMonth] = useState<Date>(initialDate)
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc')
  const [sortMenuOpen, setSortMenuOpen] = useState(false)
  const [visibleCount, setVisibleCount] = useState(6)
  const [selectedEntry, setSelectedEntry] = useState<HistoryEntry | null>(null)

  useEffect(() => {
    if (!selectedEntry) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedEntry(null)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [selectedEntry])

  const entryByDate = useMemo(() => {
    const map = new Map<string, HistoryEntry>()
    for (const e of entries) {
      if (e.entryDate && !map.has(e.entryDate)) {
        map.set(e.entryDate, e)
      }
    }
    return map
  }, [entries])

  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) =>
      sortOrder === 'desc'
        ? b.entryDate.localeCompare(a.entryDate)
        : a.entryDate.localeCompare(b.entryDate)
    )
  }, [entries, sortOrder])

  if (!entries || entries.length === 0) return null

  const year = viewMonth.getFullYear()
  const month = viewMonth.getMonth()
  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells: Array<{ day: number | null; dateStr: string | null }> = []
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push({ day: null, dateStr: null })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    cells.push({ day: d, dateStr: `${year}-${mm}-${dd}` })
  }

  const monthLabel = viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
      <div className="border-t border-neutral-300 dark:border-neutral-800 pt-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-50">
            This Day in History Calendar
          </h2>

          <div className="relative">
            <button
              type="button"
              onClick={() => setSortMenuOpen((v) => !v)}
              aria-expanded={sortMenuOpen}
              aria-label="Sort entries by date"
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-sans font-semibold rounded-full border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-red-600 hover:text-red-600 dark:hover:border-red-400 dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              {/* Shawarma / Sort Menu Icon */}
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="6" y1="12" x2="18" y2="12" />
                <line x1="9" y1="18" x2="15" y2="18" />
              </svg>
              <span>{sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
            </button>

            {sortMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-40 bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-lg py-1 z-30 text-xs font-sans">
                <button
                  type="button"
                  onClick={() => {
                    setSortOrder('desc')
                    setSortMenuOpen(false)
                  }}
                  className={`w-full text-left px-3.5 py-2 flex items-center justify-between hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
                    sortOrder === 'desc' ? 'font-bold text-red-600 dark:text-red-400' : 'text-neutral-700 dark:text-neutral-200'
                  }`}
                >
                  <span>Newest First</span>
                  {sortOrder === 'desc' && <span>✓</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortOrder('asc')
                    setSortMenuOpen(false)
                  }}
                  className={`w-full text-left px-3.5 py-2 flex items-center justify-between hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
                    sortOrder === 'asc' ? 'font-bold text-red-600 dark:text-red-400' : 'text-neutral-700 dark:text-neutral-200'
                  }`}
                >
                  <span>Oldest First</span>
                  {sortOrder === 'asc' && <span>✓</span>}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Compact Calendar Grid (5 cols) */}
          <div className="lg:col-span-5 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161616] rounded-sm p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-neutral-100">
                {monthLabel}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMonth(new Date(year, month - 1, 1))}
                  aria-label="Previous month"
                  className="w-7 h-7 rounded-full border border-neutral-300 dark:border-neutral-600 flex items-center justify-center text-neutral-800 dark:text-neutral-100 hover:border-red-600 hover:text-red-600 dark:hover:border-red-400 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMonth(new Date(year, month + 1, 1))}
                  aria-label="Next month"
                  className="w-7 h-7 rounded-full border border-neutral-300 dark:border-neutral-600 flex items-center justify-center text-neutral-800 dark:text-neutral-100 hover:border-red-600 hover:text-red-600 dark:hover:border-red-400 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {WEEKDAYS.map((wd, idx) => (
                <div key={idx} className="text-[11px] font-sans font-extrabold uppercase tracking-wider text-neutral-700 dark:text-neutral-200 py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((cell, idx) => {
                if (!cell.day || !cell.dateStr) {
                  return <div key={idx} className="h-12 sm:h-14" />
                }

                const entry = entryByDate.get(cell.dateStr)
                if (entry) {
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedEntry(entry)}
                      title={`${entry.title}${entry.yearLabel ? ` (${entry.yearLabel})` : ''}`}
                      className="group h-12 sm:h-14 flex flex-col items-center justify-center gap-0.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800/70 transition-colors cursor-pointer"
                    >
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border-2 border-red-600 dark:border-red-400 bg-neutral-900 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs">
                        {entry.imageUrl ? (
                          <img src={entry.imageUrl} alt={entry.title} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-[10px] font-bold">{cell.day}</span>
                        )}
                      </div>
                      <span className="text-[10px] font-sans font-bold text-neutral-800 dark:text-neutral-200 leading-none">
                        {cell.day}
                      </span>
                    </button>
                  )
                }

                return (
                  <div
                    key={cell.dateStr}
                    className="h-12 sm:h-14 flex items-center justify-center text-xs font-sans text-neutral-400 dark:text-neutral-600"
                  >
                    {cell.day}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Date-Sorted Square Cards (7 cols, max 6 visible at a time) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {sortedEntries.slice(0, visibleCount).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedEntry(item)}
                  className="group relative aspect-square border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161616] rounded-sm overflow-hidden text-left flex flex-col justify-end p-3 hover:border-red-600 dark:hover:border-red-400 transition-colors cursor-pointer"
                >
                  {item.imageUrl ? (
                    <>
                      <CoverImage
                        src={item.imageUrl}
                        alt={item.title}
                        monogramSize="md"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                    </>
                  ) : (
                    <div className="absolute inset-0 bg-neutral-900 dark:bg-neutral-800" />
                  )}

                  <div className="relative z-10 space-y-0.5">
                    <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-red-400 truncate">
                      {item.yearLabel || item.entryDate}
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2 group-hover:underline">
                      {item.title}
                    </h4>
                  </div>
                </button>
              ))}
            </div>

            {sortedEntries.length > visibleCount && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 6)}
                  className="px-4 py-1.5 text-xs font-sans font-semibold rounded-full border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-red-600 hover:text-red-600 dark:hover:border-red-400 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  Show more +
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Editorial Popup Modal for Selected Calendar Entry ── */}
      {selectedEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedEntry.title}
          onClick={() => setSelectedEntry(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs px-0 sm:px-6 flex items-stretch justify-center"
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-7xl h-full max-h-screen flex flex-col bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border-x border-neutral-200 dark:border-neutral-800 shadow-2xl"
          >
            <div className="shrink-0 flex items-center justify-between gap-4 px-5 sm:px-8 py-3.5 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] z-30">
              <div className="flex items-center gap-2 font-sans text-xs uppercase tracking-wider font-bold text-red-600 dark:text-red-400">
                <span>This Day in History</span>
                {selectedEntry.yearLabel && (
                  <>
                    <span className="text-neutral-400">/</span>
                    <span className="text-neutral-600 dark:text-neutral-300">{selectedEntry.yearLabel}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <ShareButton
                  title={selectedEntry.title}
                  slug={selectedEntry.slug}
                  excerpt={selectedEntry.summary}
                  placement="bottom"
                  url={
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/history/${selectedEntry.slug}`
                      : `https://theopenbrief.app/history/${selectedEntry.slug}`
                  }
                />
                <button
                  type="button"
                  onClick={() => setSelectedEntry(null)}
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

            <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 sm:py-8">
              <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.1] text-neutral-900 dark:text-neutral-50 tracking-tight mb-3">
                {selectedEntry.title}
              </h1>

              {selectedEntry.summary && (
                <p className="text-lg sm:text-xl text-neutral-600 dark:text-neutral-300 font-serif italic leading-relaxed mb-5 border-l-2 border-red-600 dark:border-red-400 pl-4">
                  {selectedEntry.summary}
                </p>
              )}

              {selectedEntry.imageUrl && (
                <figure className="mb-6 w-full">
                  <div className="aspect-[16/9] w-full overflow-hidden rounded-sm border border-neutral-200 dark:border-neutral-800">
                    <img src={selectedEntry.imageUrl} alt={selectedEntry.title} className="w-full h-full object-cover" />
                  </div>
                  {selectedEntry.imageCaption && (
                    <figcaption className="mt-2 text-xs font-sans text-neutral-500 dark:text-neutral-400 text-center font-medium">
                      {renderCaption(selectedEntry.imageCaption)}
                    </figcaption>
                  )}
                </figure>
              )}

              {selectedEntry.content && (
                <div className="text-neutral-800 dark:text-neutral-200 leading-[1.8] sm:leading-[1.9] text-base sm:text-lg space-y-5">
                  {renderHistoryBody(selectedEntry.content)}
                </div>
              )}

              {selectedEntry.linkUrl && (
                <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
                  <span className="text-xs font-sans uppercase tracking-wider text-neutral-400 font-semibold">
                    Reference
                  </span>
                  {selectedEntry.linkUrl.startsWith('/') ? (
                    <Link
                      href={selectedEntry.linkUrl}
                      onClick={() => setSelectedEntry(null)}
                      className="text-xs font-sans font-bold text-red-600 dark:text-red-400 hover:underline"
                    >
                      Read Full Dispatch →
                    </Link>
                  ) : (
                    <a
                      href={selectedEntry.linkUrl}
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
    </section>
  )
}
