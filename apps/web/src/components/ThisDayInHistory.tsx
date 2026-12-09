'use client'

import { useState } from 'react'
import { HistoryEntry } from '@/lib/api'
import CoverImage from '@/components/CoverImage'
import HistoryModal from '@/components/HistoryModal'

export default function ThisDayInHistory({ entry }: { entry: HistoryEntry | null }) {
  const [open, setOpen] = useState(false)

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
            <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-[#9B1C1C] dark:text-[#E06C6C]">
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
            <h3 className="text-sm sm:text-base font-bold leading-tight text-neutral-900 dark:text-neutral-100 group-hover:text-[#9B1C1C] dark:group-hover:text-red-400 transition-colors line-clamp-2">
              {entry.title}
            </h3>
            <div className="space-y-0.5">
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-tight line-clamp-2">
                {entry.summary}
              </p>
              <span className="inline-block text-[11px] font-sans font-semibold text-[#9B1C1C] dark:text-[#E06C6C] group-hover:underline leading-none">
                Open article →
              </span>
            </div>
          </div>
        </button>
      </div>

      <HistoryModal entry={open ? entry : null} onClose={() => setOpen(false)} />
    </>
  )
}
