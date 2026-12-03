import { fetchArticles } from '@/lib/api'
import SiteHeader from '@/components/SiteHeader'
import SectionHeroBlock from '@/components/SectionHeroBlock'
import SectionTrioRow, { TrioPattern } from '@/components/SectionTrioRow'

const SECTION_LOGOS: Record<string, { light: string; dark: string; alt: string }> = {
  journal: {
    light: '/logo-openbrief-plus.png',
    dark: '/logo-openbrief-plus-white.png',
    alt: 'OpenBrief Plus',
  },
  explainers: {
    light: '/logo-tob-explainers.png',
    dark: '/logo-tob-explainers-white.png',
    alt: 'TOB Explainers',
  },
  tech: {
    light: '/logo-technobrief.png',
    dark: '/logo-technobrief-white.png',
    alt: 'TechnoBrief',
  },
  cinebrief: {
    light: '/logo-cinebrief.png',
    dark: '/logo-cinebrief-white.png',
    alt: 'CinēBrief',
  },
}

interface SectionPageViewProps {
  section: 'explainers' | 'journal' | 'tech' | 'cinebrief' | 'general'
  title: string
  href: string
  layout: 'featured-left' | 'featured-right'
  emptyDescription: string
}

const TRIO_PATTERNS: TrioPattern[] = ['big-center', 'big-left', 'big-right']

export default async function SectionPageView({
  section,
  title,
  href,
  layout,
  emptyDescription,
}: SectionPageViewProps) {
  const articles = await fetchArticles(section)

  // Chunk remaining articles (index 3 onwards) into groups of 3
  const remainingArticles = articles.slice(3)
  const chunks = []
  for (let i = 0; i < remainingArticles.length; i += 3) {
    chunks.push(remainingArticles.slice(i, i + 3))
  }

  return (
    <main className="min-h-screen bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 transition-colors">
      <SiteHeader section={section} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-5">
        {articles.length === 0 ? (
          <div className="py-16 sm:py-20 text-center border border-dashed border-neutral-300 dark:border-neutral-800 rounded-xs p-8 max-w-xl mx-auto my-8">
            {SECTION_LOGOS[section] ? (
              <div className="flex justify-center mb-4">
                <img
                  src={SECTION_LOGOS[section].light}
                  alt={SECTION_LOGOS[section].alt}
                  className="h-8 sm:h-10 w-auto object-contain dark:hidden"
                />
                <img
                  src={SECTION_LOGOS[section].dark}
                  alt={SECTION_LOGOS[section].alt}
                  className="h-8 sm:h-10 w-auto object-contain hidden dark:block"
                />
              </div>
            ) : (
              <span className="font-sans text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400 block mb-3 font-bold">
                {title}
              </span>
            )}
            <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {emptyDescription}
            </p>
          </div>
        ) : (
          <div className="space-y-0">
            <SectionHeroBlock
              section={section}
              title={title}
              href={href}
              layout={layout}
              articles={articles}
              isSectionPage={true}
            />

            {chunks.map((chunk, idx) => (
              <SectionTrioRow
                key={idx}
                articles={chunk}
                pattern={TRIO_PATTERNS[idx % TRIO_PATTERNS.length]}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
