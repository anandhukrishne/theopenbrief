import { fetchArticles } from '@/lib/api'
import SectionHeroBlock from '@/components/SectionHeroBlock'
import SectionArticleFeed from '@/components/SectionArticleFeed'
import { assetUrl } from '@/lib/assets'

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
    <main className={`${articles.length > 0 ? 'min-h-screen ' : ''}bg-[#FAF7F2] dark:bg-[#101714] text-neutral-900 dark:text-[#F3EFE6] transition-colors`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {articles.length === 0 ? (
          <div className="max-w-sm mx-auto my-4 sm:my-6 px-5 py-6 text-center border border-neutral-200 dark:border-neutral-800 rounded-sm bg-white dark:bg-[#16201C]">
            {SECTION_LOGOS[section] ? (
              <div className="flex justify-center mb-3">
                <img
                  src={assetUrl(SECTION_LOGOS[section].light)}
                  alt={SECTION_LOGOS[section].alt}
                  className="h-9 sm:h-11 w-auto object-contain dark:hidden"
                />
                <img
                  src={assetUrl(SECTION_LOGOS[section].dark)}
                  alt={SECTION_LOGOS[section].alt}
                  className="h-9 sm:h-11 w-auto object-contain hidden dark:block"
                />
              </div>
            ) : (
              <span className="font-sans text-xs uppercase tracking-widest text-neutral-600 dark:text-neutral-300 block mb-2 font-bold">
                {title}
              </span>
            )}
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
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

            <SectionArticleFeed chunks={chunks} />
          </div>
        )}
      </div>
    </main>
  )
}
