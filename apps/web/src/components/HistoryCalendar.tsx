'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { HistoryEntry } from '@/lib/api'
import ShareButton from '@/components/ShareButton'
import { renderHistoryBody } from '@/components/ThisDayInHistory'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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
          <div>
            <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-red-600 dark:text-red-400 block">
              Archive by Date
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-50">
              This Day in History Calendar
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSortOrder((s) => (s === 'desc' ? 'asc' : 'desc'))}
              className="px-3 py-1.5 text-xs font-sans font-semibold rounded-full border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-red-600 hover:text-red-600 dark:hover:border-red-400 dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              Sort: {sortOrder === 'desc' ? 'Newest First ↓' : 'Oldest First ↑'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Calendar Grid (7 cols) */}
          <div className="lg:col-span-7 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161616] rounded-sm p-4 sm:p-5">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-neutral-100">
                {monthLabel}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMonth(new Date(year, month - 1, 1))}
                  aria-label="Previous month"
                  className="w-7 h-7 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-sm text-neutral-600 dark:text-neutral-300 hover:border-red-600 hover:text-red-600 transition-colors cursor-pointer"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => setViewMonth(new Date(year, month + 1, 1))}
                  aria-label="Next month"
                  className="w-7 h-7 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-sm text-neutral-600 dark:text-neutral-300 hover:border-red-600 hover:text-red-600 transition-colors cursor-pointer"
                >
                  ›
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="text-[10px] font-sans font-bold uppercase tracking-wider text-neutral-400 py-1">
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

          {/* Date-Sorted List (5 cols) */}
          <div className="lg:col-span-5 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161616] rounded-sm p-4 sm:p-5 divide-y divide-neutral-200 dark:divide-neutral-800 max-h-[420px] overflow-y-auto">
            {sortedEntries.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedEntry(item)}
                className="w-full text-left py-3 first:pt-0 last:pb-0 flex items-center gap-3 group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full overflow-hidden border border-neutral-300 dark:border-neutral-700 bg-neutral-900 text-white flex items-center justify-center shrink-0">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  ) : (
                    <span className="text-[10px] font-bold">TOB</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-[10px] font-sans font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                    <span>{item.entryDate}</span>
                    {item.yearLabel && <span className="text-neutral-400">• {item.yearLabel}</span>}
                  </div>
                  <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-1">
                    {item.title}
                  </h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">{item.summary}</p>
                </div>
              </button>
            ))}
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
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 md:p-10 flex items-start justify-center"
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-sm shadow-2xl my-auto overflow-hidden"
          >
            <div className="flex items-center justify-between gap-4 px-5 sm:px-8 py-3.5 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#141414]/95 sticky top-0 z-10">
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

            <div className="px-5 sm:px-8 py-6 sm:py-8">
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
                      {selectedEntry.imageCaption}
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
