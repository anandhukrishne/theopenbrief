import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { fetchArticleBySlug, fetchArticles, Article } from '@/lib/api'
import { getAuthorSlug, getSectionLabel } from '@/lib/utils'
import ThemeToggle from '@/components/ThemeToggle'
import CoverImage from '@/components/CoverImage'
import LocalDate from '@/components/LocalDate'
import NewsletterSignup from '@/components/NewsletterSignup'
import ShareButton from '@/components/ShareButton'
import { renderMarkdownContent } from '@/lib/articleMarkup'
import { assetUrl } from '@/lib/assets'

interface Props {
  params: Promise<{ slug: string }>
}

export const revalidate = 60

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const article = await fetchArticleBySlug(slug)
  if (!article) return { title: 'Not Found:TheOpenBrief' }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://theopenbrief.app').replace(/\/$/, '')
  const rawImage = article.coverImage?.trim()
  const isValidPublicImage =
    rawImage && (rawImage.startsWith('http://') || rawImage.startsWith('https://') || rawImage.startsWith('/'))
  const previewImageUrl = isValidPublicImage
    ? rawImage.startsWith('/')
      ? `${siteUrl}${rawImage}`
      : rawImage
    : `${siteUrl}/logo.png`

  const description =
    article.excerpt?.trim() || `Read "${article.title}" by ${article.authorName} on TheOpenBrief.`

  return {
    title: `${article.title}:TheOpenBrief`,
    description,
    alternates: {
      canonical: `/articles/${article.slug}`,
    },
    openGraph: {
      title: article.title,
      description,
      url: `${siteUrl}/articles/${article.slug}`,
      siteName: 'TheOpenBrief',
      type: 'article',
      publishedTime: article.publishedDate,
      authors: [article.authorName],
      images: [
        {
          url: previewImageUrl,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description,
      images: [previewImageUrl],
    },
  }
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params
  const article = await fetchArticleBySlug(slug)
  if (!article) notFound()

  // Fetch only the latest 6 articles for "Also Read" instead of all 50
  const allArticles = await fetchArticles(undefined, 6)
  const alsoReadArticles = allArticles
    .filter((a) => a.slug !== article.slug)
    .sort((a, b) => {
      // Prioritize articles from the same section
      if (a.section === article.section && b.section !== article.section) return -1
      if (b.section === article.section && a.section !== article.section) return 1
      return 0
    })
    .slice(0, 3)

  const sectionLabels: Record<string, { name: string; href: string }> = {
    journal: { name: 'OpenBrief Plus', href: '/journal' },
    explainers: { name: 'TOB Explainers', href: '/explainers' },
    tech: { name: 'TechnoBrief', href: '/tech' },
    cinebrief: { name: 'CinēBrief', href: '/cinebrief' },
    standalone: { name: 'General', href: '/general' },
    general: { name: 'General', href: '/general' },
  }

  const sectionMeta = sectionLabels[article.section] || { name: 'Articles', href: '/' }

  // Extract author initials for the avatar box
  const authorInitials = article.authorName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'TOB'

  const authorSlug = getAuthorSlug(article.authorName)

  return (
    <main className="min-h-screen bg-[#FAF7F2] dark:bg-[#101714] text-neutral-900 dark:text-[#F3EFE6] transition-colors">
      {/* ── Top Reading Bar: Back Link Left, Logo Center, Section + Theme Right ── */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 py-3 px-4 sm:px-6 sticky top-0 bg-[#FAF7F2]/95 dark:bg-[#101714]/95 backdrop-blur z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Left: Back link */}
          <Link
            href="/"
            className="text-xs font-sans font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors whitespace-nowrap shrink-0"
          >
            ← Back
          </Link>

          {/* Center: Brand Logo */}
          <Link href="/" className="flex items-center shrink-0">
            <img
              src={assetUrl('/logo.png')}
              alt="TheOpenBrief.app"
              className="h-8 sm:h-9 w-auto object-contain dark:hidden"
            />
            <img
              src={assetUrl('/logo-white.png')}
              alt="TheOpenBrief.app"
              className="h-8 sm:h-9 w-auto object-contain hidden dark:block"
            />
          </Link>

          {/* Right: Section label + Theme Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href={sectionMeta.href}
              className="hidden sm:block text-[10px] font-sans font-bold uppercase tracking-widest text-neutral-500 dark:text-neutral-400 hover:text-[#9B1C1C] dark:hover:text-[#E06C6C] transition-colors"
            >
              {sectionMeta.name}
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* ── Main Canvas with Desktop Sidebar / Mobile Stack ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">

          {/* ── Left / Center Column: Article Body (col-span-8) ── */}
          <article className="lg:col-span-8 max-w-3xl">
            {/* Section Breadcrumbs */}
            <nav className="mb-2.5 flex items-center justify-between gap-2 font-sans text-xs uppercase tracking-wider text-neutral-400 font-medium">
              <div className="flex items-center gap-2">
                <Link href="/" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">
                  Home
                </Link>
                <span>/</span>
                <Link href={sectionMeta.href} className="font-bold text-[#9B1C1C] dark:text-[#E06C6C] hover:underline">
                  {sectionMeta.name}
                </Link>
              </div>
              <div className="sm:hidden">
                <ShareButton title={article.title} slug={article.slug} excerpt={article.excerpt} placement="bottom" />
              </div>
            </nav>

            {/* Primary Headline */}
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold leading-[1.1] text-neutral-900 dark:text-neutral-50 tracking-tight mb-3">
              {article.title}
            </h1>

            {/* Standfirst / Excerpt in Literary Serif */}
            {article.excerpt && (
              <p className="text-lg sm:text-xl text-neutral-600 dark:text-neutral-300 font-serif italic leading-relaxed mb-2.5 border-l-2 border-[#9B1C1C] dark:border-[#E06C6C] pl-4">
                {article.excerpt}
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
                    href={`/authors/${authorSlug}`}
                    className="font-medium text-neutral-500 dark:text-neutral-400 hover:text-[#9B1C1C] dark:hover:text-[#E06C6C] hover:underline transition-colors"
                  >
                    {article.authorName}
                  </Link>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-neutral-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <LocalDate date={article.publishedDate} format="long" />
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-neutral-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span>{article.readTime} min read</span>
                </span>
              </div>

              <div className="hidden sm:inline-flex">
                <ShareButton title={article.title} slug={article.slug} excerpt={article.excerpt} />
              </div>
            </div>

            {/* Cover Image & Caption */}
            {article.coverImage && (
              <figure className="mb-4 w-full">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-sm border border-[#B08938]/50 dark:border-[#B08938]/40">
                  <CoverImage
                    src={article.coverImage}
                    alt={article.title}
                    monogramSize="lg"
                    priority
                    className="w-full h-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                      outline: '1px solid rgba(176, 137, 56, 0.45)',
                      outlineOffset: '-8px',
                    }}
                  />
                </div>
                {article.coverImageCaption && (
                  <figcaption className="mt-2 text-xs font-sans text-neutral-500 dark:text-neutral-400 text-center font-medium">
                    {article.coverImageCaption}
                  </figcaption>
                )}
              </figure>
            )}

            {/* Content Body with Image Support & Editorial Typography */}
            <div className="text-neutral-800 dark:text-neutral-200 leading-[1.8] sm:leading-[1.9] text-base sm:text-lg space-y-6">
              {renderMarkdownContent(article.content)}
            </div>

            {/* ── About Author (Unboxed editorial layout) ── */}
            <div className="mt-8 pt-2">
              <div className="font-sans text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-2.5">
                About Author
              </div>
              <div className="flex items-center gap-3.5 sm:gap-4">
                {/* Avatar Photo or Monogram */}
                <Link href={`/authors/${authorSlug}`} className="shrink-0 group">
                  {article.authorAvatar ? (
                    <img
                      src={article.authorAvatar}
                      alt={article.authorName}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border border-neutral-300 dark:border-neutral-700 group-hover:opacity-90 transition-opacity"
                    />
                  ) : (
                    <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 bg-neutral-900 text-white dark:bg-neutral-800 flex items-center justify-center font-bold text-sm sm:text-base tracking-wider rounded-full border border-neutral-300 dark:border-neutral-700 select-none shadow-xs">
                      {authorInitials}
                    </div>
                  )}
                </Link>

                {/* Author Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/authors/${authorSlug}`}
                      className="text-base font-bold text-neutral-900 dark:text-neutral-100 hover:text-[#9B1C1C] dark:hover:text-[#E06C6C] transition-colors inline-block leading-tight"
                    >
                      {article.authorName}
                    </Link>
                    {article.authorBadgeLabel && (
                      <span className="px-2 py-0.5 text-[10px] font-sans font-semibold rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700">
                        {article.authorBadgeLabel}
                      </span>
                    )}
                  </div>
                  {article.authorBio && (
                    <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-snug mt-0.5">
                      {article.authorBio}
                    </p>
                  )}
                  <div className="mt-1">
                    <Link
                      href={`/authors/${authorSlug}`}
                      className="text-xs font-sans font-semibold text-[#9B1C1C] dark:text-[#E06C6C] hover:underline"
                    >
                      View all articles by {article.authorName} →
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Bottom Newsletter Signup ── */}
            <div className="mt-6">
              <NewsletterSignup variant="article" />
            </div>

            {/* ── Mobile "Also Read" Section ── */}
            {alsoReadArticles.length > 0 && (
              <div className="block lg:hidden mt-10 pt-8 border-t border-neutral-200 dark:border-neutral-800">
                <h3 className="font-sans text-xs uppercase tracking-widest text-[#9B1C1C] dark:text-[#E06C6C] font-bold mb-4">
                  Also Read
                </h3>
                <div className="space-y-2.5">
                  {alsoReadArticles.map((art) => (
                    <Link
                      key={art.id}
                      href={`/articles/${art.slug}`}
                      className="flex gap-3.5 items-center group pb-2.5 border-b border-neutral-200 dark:border-neutral-800 last:border-0 last:pb-0"
                    >
                      <div className="w-16 h-16 shrink-0 bg-white dark:bg-[#16201C] rounded-xs overflow-hidden border border-neutral-200 dark:border-neutral-800">
                        <CoverImage src={art.coverImage} alt={art.title} monogramSize="sm" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <span className="text-[10px] font-sans uppercase text-[#9B1C1C] dark:text-[#E06C6C] font-bold block leading-tight">
                          {getSectionLabel(art.section)}
                        </span>
                        <h4 className="text-sm sm:text-base font-bold leading-snug group-hover:text-[#9B1C1C] dark:group-hover:text-[#E06C6C] transition-colors line-clamp-2">
                          {art.title}
                        </h4>
                        {art.excerpt && (
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-snug pt-0.5">
                            {art.excerpt}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </article>

          {/* ── Right Column: Desktop "Also Read" Sidebar (lg:col-span-4) ── */}
          {alsoReadArticles.length > 0 && (
            <aside className="hidden lg:block lg:col-span-4 sticky top-20">
              <div className="pt-2 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
                  <h3 className="font-bold text-xs tracking-wider text-neutral-900 dark:text-neutral-100 uppercase font-sans">
                    Also Read
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {alsoReadArticles.map((art) => (
                    <Link
                      key={art.id}
                      href={`/articles/${art.slug}`}
                      className="group flex gap-3.5 items-center pb-2.5 border-b border-neutral-100 dark:border-neutral-800/80 last:border-0 last:pb-0"
                    >
                      <div className="w-16 h-16 shrink-0 bg-white dark:bg-[#16201C] rounded-xs overflow-hidden border border-neutral-200 dark:border-neutral-800">
                        <CoverImage src={art.coverImage} alt={art.title} monogramSize="sm" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <span className="text-[10px] font-sans uppercase text-[#9B1C1C] dark:text-[#E06C6C] font-bold block leading-tight">
                          {getSectionLabel(art.section)}
                        </span>
                        <h4 className="text-sm sm:text-base font-bold leading-snug group-hover:text-[#9B1C1C] dark:group-hover:text-[#E06C6C] transition-colors line-clamp-2">
                          {art.title}
                        </h4>
                        {art.excerpt && (
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-snug pt-0.5">
                            {art.excerpt}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          )}

        </div>
      </div>
    </main>
  )
}
