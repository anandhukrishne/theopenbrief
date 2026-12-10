import Link from 'next/link'
import type { Metadata } from 'next'
import { fetchArticlesByAuthor } from '@/lib/api'
import { getSectionLabel } from '@/lib/utils'
import CoverImage from '@/components/CoverImage'
import LocalDate from '@/components/LocalDate'

interface Props {
  params: Promise<{ author: string }>
}

export const revalidate = 60

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { author } = await params
  const decodedAuthor = decodeURIComponent(author)
  const articles = await fetchArticlesByAuthor(decodedAuthor)
  const authorName = articles[0]?.authorName || decodedAuthor.replace(/-/g, ' ')
  const authorBio = articles[0]?.authorBio?.trim() || `Read articles by ${authorName} on TheOpenBrief.`
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://theopenbrief.app').replace(/\/$/, '')
  const rawAvatar = articles[0]?.authorAvatar?.trim()
  const isValidPublicImage =
    rawAvatar && (rawAvatar.startsWith('http://') || rawAvatar.startsWith('https://') || rawAvatar.startsWith('/'))
  const previewImageUrl = isValidPublicImage
    ? rawAvatar.startsWith('/')
      ? `${siteUrl}${rawAvatar}`
      : rawAvatar
    : `${siteUrl}/logo.png`

  return {
    title: `${authorName}:TheOpenBrief`,
    description: authorBio,
    openGraph: {
      title: `${authorName}:TheOpenBrief`,
      description: authorBio,
      url: `${siteUrl}/authors/${author}`,
      siteName: 'TheOpenBrief',
      type: 'profile',
      images: [{ url: previewImageUrl, width: 1200, height: 630, alt: authorName }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${authorName}:TheOpenBrief`,
      description: authorBio,
      images: [previewImageUrl],
    },
  }
}

export default async function AuthorProfilePage({ params }: Props) {
  const { author } = await params
  const decodedAuthor = decodeURIComponent(author)
  const articles = await fetchArticlesByAuthor(decodedAuthor)

  // Use author details from the first matching article (joined from public.profiles) or decoded slug
  const authorName = articles[0]?.authorName || decodedAuthor.replace(/-/g, ' ')
  const rawBadge = articles[0]?.authorBadgeLabel?.trim() || ''
  const rawRole = articles[0]?.authorRole?.trim() || ''
  const roleFallback =
    rawRole === 'editor'
      ? 'Editor at TheOpenBrief'
      : rawRole === 'sub-editor'
        ? 'Sub-Editor at TheOpenBrief'
        : 'Staff Writer & Contributor at TheOpenBrief'
  const authorBeat = rawBadge || roleFallback
  const authorBio = articles[0]?.authorBio?.trim() || ''
  const authorAvatar = articles[0]?.authorAvatar?.trim() || ''

  const authorInitials = authorName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'TOB'

  return (
    <main className="min-h-screen bg-[#FAF7F2] dark:bg-[#101714] text-[#1A1916] dark:text-[#F3EFE6] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Author Header Banner (Editorial Unboxed Style) */}
        <div className="mb-14 pb-8 border-b border-neutral-300 dark:border-neutral-800">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Author Photo or Monogram */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-neutral-300 dark:border-neutral-700 bg-neutral-900 text-white dark:bg-neutral-800 flex items-center justify-center font-bold text-xl sm:text-2xl shrink-0 select-none shadow-sm">
              {authorAvatar ? (
                <img src={authorAvatar} alt={authorName} className="w-full h-full object-cover" />
              ) : (
                authorInitials
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight capitalize text-neutral-900 dark:text-neutral-50">
                  {authorName}
                </h1>
                {rawBadge && (
                  <span className="px-2.5 py-1 text-xs font-sans font-semibold rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700">
                    {rawBadge}
                  </span>
                )}
              </div>
              {!rawBadge && (
                <p className="text-xs sm:text-sm font-sans font-semibold text-[#9B1C1C] dark:text-[#E06C6C]">
                  {roleFallback}
                </p>
              )}
              {authorBio && (
                <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-2xl font-normal pt-0.5">
                  {authorBio}
                </p>
              )}
              <div className="pt-1 font-sans text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                {articles.length} {articles.length === 1 ? 'Article' : 'Articles'} Published
              </div>
            </div>
          </div>
        </div>

        {/* Author Articles Grid */}
        <div>
          <h2 className="text-xs font-sans font-bold uppercase tracking-wider text-neutral-500 mb-6">
            Articles by {authorName}
          </h2>

          {articles.length === 0 ? (
            <div className="py-16 text-center border border-dashed border-neutral-300 dark:border-neutral-800 rounded-sm p-8 max-w-md mx-auto">
              <p className="text-sm text-neutral-500 leading-relaxed">
                No articles published by this author yet.
              </p>
              <div className="mt-4">
                <Link href="/" className="text-xs font-sans font-bold text-neutral-900 dark:text-neutral-100 underline">
                  ← Return to Home
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {articles.map((art) => (
                <article
                  key={art.id}
                  className="p-5 border border-neutral-200 dark:border-neutral-800 bg-[#F2ECE1]/70 dark:bg-[#16201C]/70 rounded-sm space-y-3 flex flex-col justify-between"
                >
                  <div>
                    {art.coverImage && (
                      <Link href={`/articles/${art.slug}`} className="block mb-3 aspect-[16/9] w-full overflow-hidden rounded-xs border border-neutral-200 dark:border-neutral-800">
                        <CoverImage src={art.coverImage} alt={art.title} monogramSize="md" className="w-full h-full object-cover" />
                      </Link>
                    )}
                    <span className="text-[10px] font-sans uppercase font-bold text-[#9B1C1C] dark:text-[#E06C6C] block mb-1">
                      {getSectionLabel(art.section)}
                    </span>
                    <Link href={`/articles/${art.slug}`}>
                      <h3 className="text-base font-bold leading-snug line-clamp-2 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors">
                        {art.title}
                      </h3>
                    </Link>
                    {art.excerpt && (
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 line-clamp-2 leading-relaxed">
                        {art.excerpt}
                      </p>
                    )}
                  </div>
                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 text-[11px] font-sans text-neutral-500 dark:text-neutral-400 flex items-center justify-between font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 text-neutral-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      <LocalDate date={art.publishedDate} format="short" />
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 text-neutral-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                      <span>{art.readTime} min read</span>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
