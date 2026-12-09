import Link from 'next/link'
import { fetchArticles, fetchHistoryEntry, Article } from '@/lib/api'
import { getAuthorSlug, getSectionLabel } from '@/lib/utils'
import ThemeToggle from '@/components/ThemeToggle'
import CoverImage from '@/components/CoverImage'
import HomeNav from '@/components/HomeNav'
import LocalDate from '@/components/LocalDate'
import NewsletterSignup from '@/components/NewsletterSignup'
import SectionHeroBlock from '@/components/SectionHeroBlock'
import SectionTrioRow, { TrioPattern } from '@/components/SectionTrioRow'
import ThisDayInHistory from '@/components/ThisDayInHistory'

export const revalidate = 60

const SECTIONS_CONFIG = [
  { section: 'explainers', title: 'TOB Explainers', href: '/explainers', layout: 'featured-left', trio1: 'big-left', trio2: 'big-center' },
  { section: 'journal', title: 'OpenBrief Plus', href: '/journal', layout: 'featured-right', trio1: 'big-center', trio2: 'big-left' },
  { section: 'tech', title: 'TechnoBrief', href: '/tech', layout: 'featured-left', trio1: 'big-right', trio2: 'big-left' },
  { section: 'cinebrief', title: 'CinēBrief', href: '/cinebrief', layout: 'featured-right', trio1: 'big-center', trio2: 'big-right' },
  { section: 'general', title: 'General', href: '/general', layout: 'featured-left', trio1: 'big-left', trio2: 'big-center' },
] as const

function pickStoryOfTheDay(articles: Article[]): Article | null {
  if (articles.length === 0) return null
  // 1. If a specific story is pinned as Story of the Day in Admin, feature it
  const selected = articles.find((a) => a.isStoryOfTheDay)
  if (selected) return selected

  // 2. Otherwise default to the latest published article
  return articles[0]
}

export default async function HomePage() {
  const [allArticles, historyEntry] = await Promise.all([
    fetchArticles(),
    fetchHistoryEntry(),
  ])

  // Track rendered article IDs so Story of the Day, Top Picks, and Section Strips never repeat
  const usedIds = new Set<string>()

  const heroArticle = pickStoryOfTheDay(allArticles)
  if (heroArticle) usedIds.add(heroArticle.id)

  // Top Picks: up to 4 distinct stories excluding Story of the Day (prefer diverse sections)
  const remainingAfterHero = allArticles.filter((a) => !usedIds.has(a.id))
  const topPicks: Article[] = []
  const pickedSections = new Set<string>()

  for (const art of remainingAfterHero) {
    if (topPicks.length >= 4) break
    if (!pickedSections.has(art.section)) {
      topPicks.push(art)
      pickedSections.add(art.section)
      usedIds.add(art.id)
    }
  }
  for (const art of remainingAfterHero) {
    if (topPicks.length >= 4) break
    if (!usedIds.has(art.id)) {
      topPicks.push(art)
      usedIds.add(art.id)
    }
  }

  // Group articles by section excluding already-shown lead/top-pick stories (backfilling only if needed)
  const getSectionStream = (matcher: (a: Article) => boolean): Article[] => {
    const pool = allArticles.filter(matcher)
    const fresh = pool.filter((a) => !usedIds.has(a.id))
    const selected = fresh.slice(0, 7)
    selected.forEach((a) => usedIds.add(a.id))
    return selected
  }

  const sectionArticlesMap: Record<string, Article[]> = {
    explainers: getSectionStream((a) => a.section === 'explainers'),
    journal: getSectionStream((a) => a.section === 'journal'),
    tech: getSectionStream((a) => a.section === 'tech'),
    cinebrief: getSectionStream((a) => a.section === 'cinebrief'),
    general: getSectionStream((a) => a.section === 'general' || a.section === 'standalone'),
  }

  const renderSectionTrios = (articles: Article[], trio1Pattern: TrioPattern, trio2Pattern: TrioPattern) => {
    if (articles.length <= 3) return null

    const trio1 = articles.slice(3, 6)
    const trio2 = articles.slice(6, 7)

    return (
      <div className="space-y-2">
        {trio1.length > 0 && <SectionTrioRow articles={trio1} pattern={trio1Pattern} />}
        {trio2.length > 0 && <SectionTrioRow articles={trio2} pattern={trio2Pattern} />}
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] dark:bg-[#101714] text-[#1A1916] dark:text-[#F3EFE6]">
      {/* ── Top Masthead Header ── */}
      <div className="border-b border-[#B08938]/40 dark:border-[#B08938]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-col min-[1100px]:flex-row items-center justify-between gap-2 text-xs font-sans text-neutral-600 dark:text-[#F3EFE6]/70 font-medium">
          <div className="w-full min-[1100px]:w-1/4 flex flex-wrap items-center justify-center min-[1100px]:justify-start gap-x-2 gap-y-0.5 text-center min-[1100px]:text-left">
            <LocalDate format="masthead" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#1B4332] dark:text-[#74C69D]">
              &bull; HOLIDAY EDITION
            </span>
          </div>
          <div className="w-full min-[1100px]:w-2/4 flex items-center justify-center px-6 py-1">
            <Link href="/" className="inline-flex items-center gap-0.5 py-1">
              <img
                src="/logo.png"
                alt="TheOpenBrief.app"
                className="h-8 sm:h-9 w-auto object-contain dark:hidden"
              />
              <img
                src="/logo-white.png"
                alt="TheOpenBrief.app"
                className="h-8 sm:h-9 w-auto object-contain hidden dark:block"
              />
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="w-4 h-4 text-[#B08938] -mt-4 shrink-0"
              >
                <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
              </svg>
            </Link>
          </div>
          <div className="hidden min-[1100px]:flex w-full min-[1100px]:w-1/4 items-center justify-end gap-4 text-right font-medium">
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* ── Editorial Navigation Bar ── */}
      <HomeNav />

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* ── EMPTY STATE ── */}
        {allArticles.length === 0 && (
          <section className="py-20 sm:py-32 text-center">
            <div className="w-20 h-20 mx-auto mb-6 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-center font-bold text-2xl tracking-tight">
              TOB
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-3">
              The newsroom is quiet.
            </h2>
            <p className="text-neutral-500 dark:text-neutral-400 text-sm sm:text-base max-w-md mx-auto leading-relaxed">
              No articles have been published yet. Check back soon for explainers, essays, and reviews.
            </p>
          </section>
        )}

        {/* ── Top Publication Lead: Story of the Day & Top Picks ── */}
        {heroArticle && (
          <section className="py-3 sm:py-5 border-b border-neutral-300 dark:border-neutral-800">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-10">
              {/* Left Side: Story of the day */}
              <div className="lg:col-span-7 space-y-1">
                <div className="text-[10px] font-bold text-[#9B1C1C] dark:text-[#E06C6C] uppercase tracking-widest font-sans leading-none">
                  Story of the day
                </div>

                <Link href={`/articles/${heroArticle.slug}`} prefetch={false} className="group block">
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight group-hover:text-neutral-600 dark:group-hover:text-neutral-300 transition-colors">
                    {heroArticle.title}
                  </h1>
                  {heroArticle.excerpt && (
                    <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 mt-0.5 line-clamp-2">
                      {heroArticle.excerpt}
                    </p>
                  )}
                </Link>

                <Link
                  href={`/articles/${heroArticle.slug}`}
                  prefetch={false}
                  className="block relative w-full aspect-[16/9] bg-[#F2ECE1] dark:bg-[#16201C] border border-[#B08938]/50 dark:border-[#B08938]/40 overflow-hidden group"
                >
                  <CoverImage
                    src={heroArticle.coverImage}
                    alt={heroArticle.title}
                    monogramSize="lg"
                    priority
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                      outline: '1px solid rgba(176, 137, 56, 0.45)',
                      outlineOffset: '-8px',
                    }}
                  />
                </Link>
              </div>

              {/* Right Side: Top Picks (Strictly distinct from Story of the Day) */}
              <div className="lg:col-span-5 space-y-2">
                <h2 className="text-xs font-sans font-bold uppercase tracking-wider text-[#1B4332] dark:text-[#74C69D] pb-2 border-b border-[#B08938]/50 dark:border-[#B08938]/40">
                  Top Picks of the day
                </h2>

                <div className="divide-y divide-[#B08938]/30 dark:divide-[#B08938]/25">
                  {topPicks.map((pick, i) => (
                    <div key={pick.id || i} className="py-2.5 first:pt-1.5 last:pb-1 flex gap-3.5 items-center">
                      <Link
                        href={`/articles/${pick.slug}`}
                        prefetch={false}
                        className="w-20 h-20 shrink-0 bg-[#F2ECE1] dark:bg-[#16201C] border border-[#B08938]/45 dark:border-[#B08938]/35 flex items-center justify-center overflow-hidden"
                      >
                        <CoverImage
                          src={pick.coverImage}
                          alt={pick.title}
                          monogramSize="sm"
                          className="w-full h-full object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 space-y-0.5">
                        <Link href={`/articles/${pick.slug}`} prefetch={false}>
                          <h3 className="text-sm sm:text-base font-bold leading-tight line-clamp-2 hover:text-[#9B1C1C] dark:hover:text-[#E06C6C] transition-colors">
                            {pick.title}
                          </h3>
                        </Link>
                        {pick.excerpt && (
                          <p className="text-xs text-neutral-600 dark:text-[#F3EFE6]/70 line-clamp-2 leading-tight">
                            {pick.excerpt}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <ThisDayInHistory entry={historyEntry} />

                {/* Compact Holiday Reading / Year-End Callout */}
                <aside className="bg-[#F2ECE1] dark:bg-[#16201C] border border-[#B08938]/80 dark:border-[#B08938]/60 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-[#B08938]/40 pb-1.5">
                    <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-[#1B4332] dark:text-[#74C69D]">
                      Holiday Reading
                    </span>
                    <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-[#9B1C1C] dark:text-[#E06C6C]">
                      Year-End
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-sans">
                    <Link href="/journal" className="group block">
                      <span className="font-bold text-[#1A1916] dark:text-[#F3EFE6] group-hover:text-[#9B1C1C] dark:group-hover:text-[#E06C6C] transition-colors">
                        OB Plus
                      </span>
                      <span className="block text-[11px] text-neutral-600 dark:text-[#F3EFE6]/70">
                        Holiday retail &amp; macro essays
                      </span>
                    </Link>
                    <Link href="/cinebrief" className="group block">
                      <span className="font-bold text-[#1A1916] dark:text-[#F3EFE6] group-hover:text-[#9B1C1C] dark:group-hover:text-[#E06C6C] transition-colors">
                        Cin&#275;Brief
                      </span>
                      <span className="block text-[11px] text-neutral-600 dark:text-[#F3EFE6]/70">
                        Winter watchlist &amp; picks
                      </span>
                    </Link>
                    <Link href="/explainers" className="group block">
                      <span className="font-bold text-[#1A1916] dark:text-[#F3EFE6] group-hover:text-[#9B1C1C] dark:group-hover:text-[#E06C6C] transition-colors">
                        TOB Explainers
                      </span>
                      <span className="block text-[11px] text-neutral-600 dark:text-[#F3EFE6]/70">
                        Year-in-review deep dives
                      </span>
                    </Link>
                    <Link href="/editions" className="group block">
                      <span className="font-bold text-[#1A1916] dark:text-[#F3EFE6] group-hover:text-[#9B1C1C] dark:group-hover:text-[#E06C6C] transition-colors">
                        Special Editions
                      </span>
                      <span className="block text-[11px] text-neutral-600 dark:text-[#F3EFE6]/70">
                        Curated seasonal issues
                      </span>
                    </Link>
                  </div>
                </aside>
              </div>
            </div>
          </section>
        )}

        {/* ── Editorial Section Streams (1+3+3=7 Architecture, Zero Duplicates) ── */}
        {(() => {
          const activeSections = SECTIONS_CONFIG.filter(
            ({ section }) => (sectionArticlesMap[section] || []).length > 0
          )

          return activeSections.map(({ section, title, href, layout, trio1, trio2 }, idx) => {
            const articles = sectionArticlesMap[section] || []
            return (
              <div key={section} className="space-y-0">
                <SectionHeroBlock
                  section={section}
                  title={title}
                  href={href}
                  layout={layout}
                  articles={articles}
                />
                {renderSectionTrios(articles, trio1, trio2)}
                {idx === 0 && <NewsletterSignup variant="home" />}
              </div>
            )
          })
        })()}
      </div>
    </main>
  )
}