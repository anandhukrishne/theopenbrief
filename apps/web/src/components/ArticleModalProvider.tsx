'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import Link from 'next/link'
import { Article } from '@/lib/api'
import { getAuthorSlug, getSectionLabel } from '@/lib/utils'
import { renderMarkdownContent } from '@/lib/articleMarkup'
import CoverImage from '@/components/CoverImage'
import LocalDate from '@/components/LocalDate'
import ShareButton from '@/components/ShareButton'

interface ArticleModalContextValue {
  openArticle: (article: Article) => void
  closeArticle: () => void
}

const ArticleModalContext = createContext<ArticleModalContextValue>({
  openArticle: () => {},
  closeArticle: () => {},
})

export function useArticleModal() {
  return useContext(ArticleModalContext)
}

export function ArticleModalProvider({ children }: { children: React.ReactNode }) {
  const [article, setArticle] = useState<Article | null>(null)

  const openArticle = useCallback((next: Article) => {
    setArticle(next)
  }, [])

  const closeArticle = useCallback(() => {
    setArticle(null)
  }, [])

  useEffect(() => {
    if (!article) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeArticle()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [article, closeArticle])

  const authorSlug = article ? getAuthorSlug(article.authorName) : ''
  const authorInitials = article
    ? article.authorName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : ''

  return (
    <ArticleModalContext.Provider value={{ openArticle, closeArticle }}>
      {children}

      {article && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={article.title}
          onClick={closeArticle}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs px-0 sm:px-6 flex items-stretch justify-center"
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl h-full max-h-screen flex flex-col bg-[#FAF7F2] dark:bg-[#101714] text-[#1A1916] dark:text-[#F3EFE6] border-x border-[#B08938]/55 dark:border-[#B08938]/40 shadow-2xl"
          >
            {/* Fixed Modal Header */}
            <div className="shrink-0 flex items-center justify-between gap-2 sm:gap-4 px-4 sm:px-8 py-2.5 sm:py-3.5 border-b border-[#B08938]/45 dark:border-[#B08938]/35 bg-[#FAF7F2] dark:bg-[#101714] z-30">
              <div className="flex items-center gap-2 font-sans text-[10px] sm:text-xs uppercase tracking-wider font-bold min-w-0 truncate">
                <span className="text-[#9B1C1C] dark:text-[#E06C6C] truncate">
                  {getSectionLabel(article.section)}
                </span>
                <span className="text-[#B08938] shrink-0">&bull;</span>
                <Link
                  href={`/articles/${article.slug}`}
                  onClick={closeArticle}
                  className="text-[#1B4332] dark:text-[#74C69D] hover:underline shrink-0"
                >
                  Full Page &#8599;
                </Link>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ShareButton
                  title={article.title}
                  slug={article.slug}
                  excerpt={article.excerpt}
                  placement="bottom"
                  compactMobile
                  url={
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/articles/${article.slug}`
                      : `https://theopenbrief.app/articles/${article.slug}`
                  }
                />
                <button
                  type="button"
                  onClick={closeArticle}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full border border-[#B08938]/55 dark:border-[#B08938]/45 bg-[#F2ECE1] dark:bg-[#16201C] flex items-center justify-center text-[#1A1916] dark:text-[#F3EFE6] hover:border-[#9B1C1C] hover:text-[#9B1C1C] dark:hover:border-[#E06C6C] dark:hover:text-[#E06C6C] transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Scrollable Newspaper Dispatch Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-6 sm:py-8">
              <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.1] text-[#1A1916] dark:text-[#F3EFE6] tracking-tight mb-3">
                {article.title}
              </h1>

              {article.excerpt && (
                <p className="text-lg sm:text-xl text-neutral-600 dark:text-[#F3EFE6]/75 font-serif italic leading-relaxed mb-3 border-l-2 border-[#9B1C1C] dark:border-[#E06C6C] pl-4">
                  {article.excerpt}
                </p>
              )}

              {/* Byline Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 py-2 mb-5 border-y border-[#B08938]/45 dark:border-[#B08938]/35 text-xs font-sans text-neutral-600 dark:text-[#F3EFE6]/70 font-medium">
                <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-[#1B4332] dark:text-[#74C69D] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <Link
                      href={`/authors/${authorSlug}`}
                      onClick={closeArticle}
                      className="font-medium hover:text-[#9B1C1C] dark:hover:text-[#E06C6C] hover:underline transition-colors"
                    >
                      {article.authorName}
                    </Link>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-[#1B4332] dark:text-[#74C69D] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <LocalDate date={article.publishedDate} format="long" />
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-[#1B4332] dark:text-[#74C69D] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>{article.readTime} min read</span>
                  </span>
                </div>
              </div>

              {/* Cover Image */}
              {article.coverImage && (
                <figure className="mb-6 w-full">
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xs border border-[#B08938]/50 dark:border-[#B08938]/40 bg-[#F2ECE1] dark:bg-[#16201C]">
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
                        outline: '1px solid rgba(176, 137, 56, 0.4)',
                        outlineOffset: '-8px',
                      }}
                    />
                  </div>
                  {article.coverImageCaption && (
                    <figcaption className="mt-2 text-xs font-sans text-neutral-500 dark:text-[#F3EFE6]/60 text-center font-medium">
                      {article.coverImageCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              {/* Article Body */}
              <div className="leading-[1.8] sm:leading-[1.9] text-base sm:text-lg space-y-6">
                {renderMarkdownContent(article.content)}
              </div>

              {/* Bottom About Author */}
              <div className="mt-10 pt-5 border-t border-[#B08938]/45 dark:border-[#B08938]/35">
                <div className="font-sans text-[10px] uppercase tracking-widest text-[#1B4332] dark:text-[#74C69D] font-bold mb-2.5">
                  About Author
                </div>
                <div className="flex items-center gap-3.5 sm:gap-4">
                  <Link href={`/authors/${authorSlug}`} onClick={closeArticle} className="shrink-0 group">
                    {article.authorAvatar ? (
                      <img
                        src={article.authorAvatar}
                        alt={article.authorName}
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-[#B08938]/60 group-hover:opacity-90 transition-opacity"
                      />
                    ) : (
                      <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 bg-[#1B4332] text-[#F3EFE6] flex items-center justify-center font-bold text-sm tracking-wider rounded-full border border-[#B08938]/60 select-none">
                        {authorInitials}
                      </div>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/authors/${authorSlug}`}
                        onClick={closeArticle}
                        className="text-base font-bold text-[#1A1916] dark:text-[#F3EFE6] hover:text-[#9B1C1C] dark:hover:text-[#E06C6C] transition-colors"
                      >
                        {article.authorName}
                      </Link>
                      {article.authorBadgeLabel && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold uppercase tracking-wider bg-[#1B4332]/10 text-[#1B4332] dark:bg-[#74C69D]/15 dark:text-[#74C69D] border border-[#1B4332]/25 dark:border-[#74C69D]/30">
                          {article.authorBadgeLabel}
                        </span>
                      )}
                    </div>
                    {article.authorBio && (
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-[#F3EFE6]/70 mt-0.5 line-clamp-2">
                        {article.authorBio}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      )}
    </ArticleModalContext.Provider>
  )
}
