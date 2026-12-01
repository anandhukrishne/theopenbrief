import Link from 'next/link'
import { HistoryEntry } from '@/lib/api'

export default function ThisDayInHistory({ entry }: { entry: HistoryEntry | null }) {
  if (!entry) return null

  const cardBody = (
    <>
      {entry.imageUrl && (
        <div className="w-full aspect-[16/9] bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
          <img
            src={entry.imageUrl}
            alt={entry.title}
            className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-300"
          />
        </div>
      )}

      <div className="space-y-1">
        <h3 className="text-sm sm:text-base font-bold leading-snug text-neutral-900 dark:text-neutral-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2">
          {entry.title}
        </h3>
        <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-3">
          {entry.summary}
        </p>
      </div>
    </>
  )

  return (
    <div className="pt-4 mt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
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

      {entry.linkUrl ? (
        entry.linkUrl.startsWith('/') ? (
          <Link href={entry.linkUrl} className="group block space-y-2">
            {cardBody}
          </Link>
        ) : (
          <a href={entry.linkUrl} target="_blank" rel="noopener noreferrer" className="group block space-y-2">
            {cardBody}
          </a>
        )
      ) : (
        <div className="space-y-2">{cardBody}</div>
      )}
    </div>
  )
}
