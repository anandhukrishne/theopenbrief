import SectionPageView from '@/components/SectionPageView'

export const revalidate = 3600

export const metadata = {
  title: 'OpenBrief Plus',
  description: 'Essays that break down complex topics in economics, science, and engineering.',
}

export default function JournalPage() {
  return (
    <SectionPageView
      section="journal"
      title="OpenBrief Plus"
      href="/journal"
      layout="featured-right"
      emptyDescription="No stories have been published in OpenBrief Plus yet."
    />
  )
}
