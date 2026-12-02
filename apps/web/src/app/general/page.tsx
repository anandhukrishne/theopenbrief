import SectionPageView from '@/components/SectionPageView'
import HistoryCalendar from '@/components/HistoryCalendar'
import { fetchHistoryList } from '@/lib/api'

export const revalidate = 3600

export const metadata = {
  title: 'General',
  description: 'Independent journalism, culture, and standalone dispatches.',
}

export default async function GeneralPage() {
  const historyEntries = await fetchHistoryList()

  return (
    <>
      <SectionPageView
        section="general"
        title="General"
        href="/general"
        layout="featured-left"
        emptyDescription="No general articles published yet. Check back soon."
      />
      <HistoryCalendar entries={historyEntries} />
    </>
  )
}
