'use client'

import { useEffect, useMemo, useState } from 'react'
import { HistoryEntry } from '@/lib/api'
import CoverImage from '@/components/CoverImage'
import HistoryModal from '@/components/HistoryModal'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function formatMonthKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

function parseMonthKey(monthKey: string): Date {
  const [y, m] = monthKey.split('-').map(Number)
  if (y && m) return new Date(y, m - 1, 1)
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), 1)
}

function mapApiEntry(item: any): HistoryEntry {
  const fallbackDate = item.published_at
    ? new Date(item.published_at).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10)
  const entryDate = item.entry_date ? String(item.entry_date).slice(0, 10) : fallbackDate
  const contentStr = String(item.content || '')
  const words = contentStr.trim() ? contentStr.trim().split(/\s+/).length : 0
  return {
    id: item.id,
    title: item.title,
    slug: item.slug || entryDate,
    entryDate,
    yearLabel: item.year_label || undefined,
    summary: item.summary,
    content: item.content || undefined,
    imageUrl: item.image_url || undefined,
    imageCaption: item.image_caption || undefined,
    linkUrl: item.link_url || undefined,
    authorName: item.author_name || 'TheOpenBrief Desk',
    authorBio: item.author_bio || undefined,
    authorAvatar: item.author_avatar_url || undefined,
    authorRole: item.author_role || undefined,
    authorBadgeLabel: item.author_badge_label || undefined,
    readTime: Math.max(1, Math.ceil(words / 200)),
    publishedDate: item.published_at || new Date().toISOString(),
  }
}

interface HistoryCalendarProps {
  initialEntries: HistoryEntry[]
  initialMonth: string
  todayDate: string
}

export default function HistoryCalendar({
  initialEntries,
  initialMonth,
  todayDate,
}: HistoryCalendarProps) {
  const [viewMonth, setViewMonth] = useState<Date>(() => parseMonthKey(initialMonth))
  const [entriesByMonth, setEntriesByMonth] = useState<Record<string, HistoryEntry[]>>(() => ({
    [initialMonth]: initialEntries,
  }))
  const [loadingMonth, setLoadingMonth] = useState(false)
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc')
  const [sortMenuOpen, setSortMenuOpen] = useState(false)
  const [visibleCount, setVisibleCount] = useState(6)
  const [selectedEntry, setSelectedEntry] = useState<HistoryEntry | null>(null)

  const monthKey = formatMonthKey(viewMonth)
  const isCurrentOrFutureMonth = monthKey >= initialMonth

  useEffect(() => {
    setVisibleCount(6)
    if (monthKey > initialMonth) return
    if (entriesByMonth[monthKey] !== undefined) return

    let cancelled = false
    setLoadingMonth(true)
    fetch(`/api/history?month=${encodeURIComponent(monthKey)}&until=${encodeURIComponent(todayDate)}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return
        const mapped: HistoryEntry[] = Array.isArray(data?.entries)
          ? data.entries.filter((i: any) => i && i.title && i.summary).map(mapApiEntry)
          : []
        setEntriesByMonth((prev) => ({ ...prev, [monthKey]: mapped }))
      })
      .catch(() => {
        if (!cancelled) {
          setEntriesByMonth((prev) => ({ ...prev, [monthKey]: [] }))
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMonth(false)
      })

    return () => {
      cancelled = true
    }
  }, [monthKey, initialMonth, todayDate, entriesByMonth])

  const monthEntries = useMemo(() => entriesByMonth[monthKey] || [], [entriesByMonth, monthKey])

  const entryByDate = useMemo(() => {
    const map = new Map<string, HistoryEntry>()
    for (const e of monthEntries) {
      if (e.entryDate && !map.has(e.entryDate)) {
        map.set(e.entryDate, e)
      }
    }
    return map
  }, [monthEntries])

  const sortedEntries = useMemo(() => {
    return [...monthEntries].sort((a, b) =>
      sortOrder === 'desc'
        ? b.entryDate.localeCompare(a.entryDate)
        : a.entryDate.localeCompare(b.entryDate)
    )
  }, [monthEntries, sortOrder])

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
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-sans font-semibold rounded-full border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-[#9B1C1C] hover:text-[#9B1C1C] dark:hover:border-[#E06C6C] dark:hover:text-[#E06C6C] transition-colors cursor-pointer"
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
              <div className="absolute right-0 mt-1.5 w-40 bg-[#F2ECE1] dark:bg-[#16201C] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-lg py-1 z-30 text-xs font-sans">
                <button
                  type="button"
                  onClick={() => {
                    setSortOrder('desc')
                    setSortMenuOpen(false)
                  }}
                  className={`w-full text-left px-3.5 py-2 flex items-center justify-between hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
                    sortOrder === 'desc' ? 'font-bold text-[#9B1C1C] dark:text-[#E06C6C]' : 'text-neutral-700 dark:text-neutral-200'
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
                    sortOrder === 'asc' ? 'font-bold text-[#9B1C1C] dark:text-[#E06C6C]' : 'text-neutral-700 dark:text-neutral-200'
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
          <div className="lg:col-span-5 border border-neutral-200 dark:border-neutral-800 bg-[#F2ECE1] dark:bg-[#16201C] rounded-sm p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-neutral-100">
                {monthLabel}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMonth(new Date(year, month - 1, 1))}
                  aria-label="Previous month"
                  className="w-7 h-7 rounded-full border border-neutral-300 dark:border-neutral-600 flex items-center justify-center text-neutral-800 dark:text-neutral-100 hover:border-[#9B1C1C] hover:text-[#9B1C1C] dark:hover:border-[#E06C6C] dark:hover:text-[#E06C6C] transition-colors cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMonth(new Date(year, month + 1, 1))}
                  disabled={isCurrentOrFutureMonth}
                  aria-label="Next month"
                  className="w-7 h-7 rounded-full border border-neutral-300 dark:border-neutral-600 flex items-center justify-center text-neutral-800 dark:text-neutral-100 hover:border-[#9B1C1C] hover:text-[#9B1C1C] dark:hover:border-[#E06C6C] dark:hover:text-[#E06C6C] transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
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
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border-2 border-[#9B1C1C] dark:border-[#E06C6C] bg-neutral-900 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs">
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
            {loadingMonth ? (
              <div className="py-12 text-center text-xs font-sans text-neutral-400">
                Loading {monthLabel} entries...
              </div>
            ) : sortedEntries.length === 0 ? (
              <div className="py-12 text-center text-xs font-sans text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-sm">
                No history entries recorded up to today for {monthLabel}.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {sortedEntries.slice(0, visibleCount).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedEntry(item)}
                    className="group relative aspect-square border border-neutral-200 dark:border-neutral-800 bg-[#F2ECE1] dark:bg-[#16201C] rounded-sm overflow-hidden text-left flex flex-col justify-end p-3 hover:border-[#9B1C1C] dark:hover:border-[#E06C6C] transition-colors cursor-pointer"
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
            )}

            {sortedEntries.length > visibleCount && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 6)}
                  className="px-6 py-2.5 text-xs font-sans font-bold uppercase tracking-wider rounded-full border border-neutral-300 dark:border-neutral-700 bg-[#F2ECE1] dark:bg-[#16201C] text-neutral-800 dark:text-neutral-200 hover:border-[#9B1C1C] dark:hover:border-[#E06C6C] hover:text-[#9B1C1C] dark:hover:text-[#E06C6C] transition-colors cursor-pointer"
                >
                  Load More +
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <HistoryModal entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
    </section>
  )
}
