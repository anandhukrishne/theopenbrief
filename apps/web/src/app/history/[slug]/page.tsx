import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { fetchHistoryBySlug, fetchHistoryList, fetchArticles } from '@/lib/api'
import ThemeToggle from '@/components/ThemeToggle'
import ShareButton from '@/components/ShareButton'
import NewsletterSignup from '@/components/NewsletterSignup'
import CoverImage from '@/components/CoverImage'
import LocalDate from '@/components/LocalDate'
import { getAuthorSlug, getSectionLabel } from '@/lib/utils'
import { renderCaption, renderHistoryBody } from '@/lib/historyMarkup'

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
  const [entry, historyList, latestArticles] = await Promise.all([
    fetchHistoryBySlug(slug),
    fetchHistoryList(),
    fetchArticles(),
  ])
  if (!entry) notFound()

  const otherHistory = historyList.filter((h) => h.slug !== entry.slug).slice(0, 3)
  const alsoRead = latestArticles.slice(0, 3)

  return (
    <main className="min-h-screen bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 transition-colors">
      <header className="border-b border-neutral-200 dark:border-neutral-800 py-3 px-4 sm:px-6 sticky top-0 bg-white/95 dark:bg-[#141414]/95 backdrop-blur z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/"
            className="text-xs font-sans font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors whitespace-nowrap shrink-0"
          >
            ← Back
          </Link>

          <Link href="/" className="flex items-center shrink-0">
            <img src="/logo.png" alt="TheOpenBrief.app" className="h-6 w-auto object-contain dark:hidden" />
            <img src="/logo-white.png" alt="TheOpenBrief.app" className="h-6 w-auto object-contain hidden dark:block" />
          </Link>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/general"
              className="hidden sm:block text-[10px] font-sans font-bold uppercase tracking-widest text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 transition-colors whitespace-nowrap"
            >
              This Day in History
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* ── Left / Center Column: History Entry Body (col-span-8) ── */}
          <article className="lg:col-span-8 max-w-3xl">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <nav className="flex items-center gap-1.5 font-sans text-[11px] sm:text-xs uppercase tracking-wider font-bold text-neutral-400 min-w-0 whitespace-nowrap truncate">
                <Link href="/" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors shrink-0">
                  Home
                </Link>
                <span className="shrink-0">/</span>
                <Link href="/general" className="text-red-600 dark:text-red-400 hover:underline truncate">
                  This Day in History
                </Link>
                {entry.yearLabel && (
                  <>
                    <span className="text-neutral-400 shrink-0">/</span>
                    <span className="text-neutral-600 dark:text-neutral-300 shrink-0">{entry.yearLabel}</span>
                  </>
                )}
              </nav>

              <div className="sm:hidden shrink-0">
                <ShareButton
                  title={entry.title}
                  slug={entry.slug}
                  excerpt={entry.summary}
                  placement="bottom"
                  compactMobile
                  url={`https://theopenbrief.app/history/${entry.slug}`}
                />
              </div>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.1] text-neutral-900 dark:text-neutral-50 tracking-tight mb-3">
              {entry.title}
            </h1>

            {entry.summary && (
              <p className="text-lg sm:text-xl text-neutral-600 dark:text-neutral-300 font-serif italic leading-relaxed mb-2.5 border-l-2 border-red-600 dark:border-red-400 pl-4">
                {entry.summary}
              </p>
            )}

            {/* Byline Strip (Author link, published date, read time) */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-2 mb-3.5 border-y border-neutral-200 dark:border-neutral-800 text-xs font-sans text-neutral-500 dark:text-neutral-400 font-medium">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-neutral-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <Link
                    href={`/authors/${getAuthorSlug(entry.authorName)}`}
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

              <div className="hidden sm:inline-flex">
                <ShareButton
                  title={entry.title}
                  slug={entry.slug}
                  excerpt={entry.summary}
                  url={`https://theopenbrief.app/history/${entry.slug}`}
                />
              </div>
            </div>

            {entry.imageUrl && (
              <figure className="mb-5 w-full">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-sm border border-neutral-200 dark:border-neutral-800">
                  <CoverImage src={entry.imageUrl} alt={entry.title} monogramSize="lg" priority />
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

            {/* ── Bottom Newsletter Signup ── */}
            <div className="mt-8">
              <NewsletterSignup variant="article" />
            </div>

            {/* ── Mobile "More in History & Also Read" ── */}
            <div className="block lg:hidden mt-10 pt-8 border-t border-neutral-200 dark:border-neutral-800 space-y-6">
              {otherHistory.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-sans text-xs uppercase tracking-widest text-red-600 dark:text-red-400 font-bold">
                      More in History
                    </h3>
                    <Link href="/general" className="text-xs font-sans font-semibold text-neutral-500 hover:text-red-600 dark:hover:text-red-400">
                      Calendar →
                    </Link>
                  </div>
                  <div className="space-y-3">
                    {otherHistory.map((item) => (
                      <Link
                        key={item.id}
                        href={`/history/${item.slug}`}
                        className="flex gap-3.5 items-center group pb-3 border-b border-neutral-200 dark:border-neutral-800 last:border-0 last:pb-0"
                      >
                        {item.imageUrl && (
                          <div className="w-16 h-16 shrink-0 bg-neutral-100 dark:bg-neutral-900 rounded-xs overflow-hidden border border-neutral-200 dark:border-neutral-800">
                            <CoverImage src={item.imageUrl} alt={item.title} monogramSize="sm" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0 space-y-0.5">
                          {item.yearLabel && (
                            <span className="text-[10px] font-sans uppercase text-red-600 dark:text-red-400 font-bold block leading-tight">
                              {item.yearLabel}
                            </span>
                          )}
                          <h4 className="text-sm font-bold leading-snug group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2">
                            {item.title}
                          </h4>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {alsoRead.length > 0 && (
                <div>
                  <h3 className="font-sans text-xs uppercase tracking-widest text-red-600 dark:text-red-400 font-bold mb-3">
                    Also Read
                  </h3>
                  <div className="space-y-3">
                    {alsoRead.map((art) => (
                      <Link
                        key={art.id}
                        href={`/articles/${art.slug}`}
                        className="flex gap-3.5 items-center group pb-3 border-b border-neutral-200 dark:border-neutral-800 last:border-0 last:pb-0"
                      >
                        <div className="w-16 h-16 shrink-0 bg-neutral-100 dark:bg-neutral-900 rounded-xs overflow-hidden border border-neutral-200 dark:border-neutral-800">
                          <CoverImage src={art.coverImage} alt={art.title} monogramSize="sm" />
                        </div>
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <span className="text-[10px] font-sans uppercase text-red-600 dark:text-red-400 font-bold block leading-tight">
                            {getSectionLabel(art.section)}
                          </span>
                          <h4 className="text-sm font-bold leading-snug group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2">
                            {art.title}
                          </h4>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </article>

          {/* ── Right Column: Desktop Sidebar (lg:col-span-4) ── */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-20 space-y-6">
            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-neutral-200 dark:border-neutral-800">
                <h3 className="font-bold text-xs tracking-wider text-neutral-900 dark:text-neutral-100 uppercase font-sans">
                  This Day in History
                </h3>
                <Link href="/general" className="text-[11px] font-sans font-semibold text-red-600 dark:text-red-400 hover:underline">
                  View Calendar →
                </Link>
              </div>

              {otherHistory.length > 0 ? (
                <div className="space-y-2.5">
                  {otherHistory.map((item) => (
                    <Link
                      key={item.id}
                      href={`/history/${item.slug}`}
                      className="group flex gap-3.5 items-center pb-2.5 border-b border-neutral-100 dark:border-neutral-800/80 last:border-0 last:pb-0"
                    >
                      {item.imageUrl && (
                        <div className="w-16 h-16 shrink-0 bg-neutral-100 dark:bg-neutral-900 rounded-xs overflow-hidden border border-neutral-200 dark:border-neutral-800">
                          <CoverImage src={item.imageUrl} alt={item.title} monogramSize="sm" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0 space-y-0.5">
                        {item.yearLabel && (
                          <span className="text-[10px] font-sans uppercase text-red-600 dark:text-red-400 font-bold block leading-tight">
                            {item.yearLabel}
                          </span>
                        )}
                        <h4 className="text-sm font-bold leading-snug group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2">
                          {item.title}
                        </h4>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Explore past historical articles on the{' '}
                  <Link href="/general" className="text-red-600 dark:text-red-400 hover:underline font-semibold">
                    This Day in History Calendar
                  </Link>.
                </p>
              )}
            </div>

            {alsoRead.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-neutral-200 dark:border-neutral-800">
                  <h3 className="font-bold text-xs tracking-wider text-neutral-900 dark:text-neutral-100 uppercase font-sans">
                    Also Read
                  </h3>
                </div>
                <div className="space-y-2.5">
                  {alsoRead.map((art) => (
                    <Link
                      key={art.id}
                      href={`/articles/${art.slug}`}
                      className="group flex gap-3.5 items-center pb-2.5 border-b border-neutral-100 dark:border-neutral-800/80 last:border-0 last:pb-0"
                    >
                      <div className="w-16 h-16 shrink-0 bg-neutral-100 dark:bg-neutral-900 rounded-xs overflow-hidden border border-neutral-200 dark:border-neutral-800">
                        <CoverImage src={art.coverImage} alt={art.title} monogramSize="sm" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <span className="text-[10px] font-sans uppercase text-red-600 dark:text-red-400 font-bold block leading-tight">
                          {getSectionLabel(art.section)}
                        </span>
                        <h4 className="text-sm font-bold leading-snug group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2">
                          {art.title}
                        </h4>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  )
}
