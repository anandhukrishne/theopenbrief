import SectionPageView from '@/components/SectionPageView'
import HistoryCalendar from '@/components/HistoryCalendar'
import { fetchHistoryList } from '@/lib/api'

export const revalidate = 3600

export const metadata = {
  title: 'General',
  description: 'Independent journals, culture, and standalone articles.',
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
        emptyDescription="No general articles published yet."
      />
      <HistoryCalendar entries={historyEntries} />
    </>
  )
}
