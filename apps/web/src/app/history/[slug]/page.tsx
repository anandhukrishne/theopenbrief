import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { fetchHistoryBySlug } from '@/lib/api'
import ThemeToggle from '@/components/ThemeToggle'
import ShareButton from '@/components/ShareButton'
import { renderCaption, renderHistoryBody } from '@/components/ThisDayInHistory'

export const revalidate = 60

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const entry = await fetchHistoryBySlug(slug)
  if (!entry) return { title: 'History Entry Not Found' }

  const image = entry.imageUrl || '/logo.png'
  return {
    title: `${entry.title} — This Day in History`,
    description: entry.summary,
    openGraph: {
      title: entry.title,
      description: entry.summary,
      images: [image],
    },
  }
}

export default async function HistorySlugPage({ params }: Props) {
  const { slug } = await params
  const entry = await fetchHistoryBySlug(slug)
  if (!entry) notFound()

  return (
    <main className="min-h-screen bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 transition-colors">
      <header className="border-b border-neutral-200 dark:border-neutral-800 py-3.5 px-4 sm:px-6 sticky top-0 bg-white/95 dark:bg-[#141414]/95 backdrop-blur z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/general"
            className="text-xs font-sans font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors whitespace-nowrap shrink-0"
          >
            ← General
          </Link>

          <Link href="/" className="flex items-center shrink-0">
            <img src="/logo.png" alt="TheOpenBrief.app" className="h-6 w-auto object-contain dark:hidden" />
            <img src="/logo-white.png" alt="TheOpenBrief.app" className="h-6 w-auto object-contain hidden dark:block" />
          </Link>

          <ThemeToggle />
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-sans text-xs uppercase tracking-wider font-bold text-red-600 dark:text-red-400">
            <span>This Day in History</span>
            {entry.yearLabel && (
              <>
                <span className="text-neutral-400">/</span>
                <span className="text-neutral-600 dark:text-neutral-300">{entry.yearLabel}</span>
              </>
            )}
          </div>
          <ShareButton
            title={entry.title}
            slug={entry.slug}
            excerpt={entry.summary}
            url={`https://theopenbrief.app/history/${entry.slug}`}
          />
        </div>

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
              <img src={entry.imageUrl} alt={entry.title} className="w-full h-full object-cover" />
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
          <div className="mt-8 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
            <span className="text-xs font-sans uppercase tracking-wider text-neutral-400 font-semibold">
              Reference
            </span>
            {entry.linkUrl.startsWith('/') ? (
              <Link href={entry.linkUrl} className="text-xs font-sans font-bold text-red-600 dark:text-red-400 hover:underline">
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
    </main>
  )
}
