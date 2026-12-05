import SectionPageView from '@/components/SectionPageView'
import HistoryCalendar from '@/components/HistoryCalendar'
import { fetchHistoryByMonth, getTodayISTDate } from '@/lib/api'

export const revalidate = 60

export const metadata = {
  title: 'General',
  description: 'Independent journals, culture, and standalone articles.',
}

export default async function GeneralPage() {
  const todayDate = getTodayISTDate()
  const currentMonth = todayDate.slice(0, 7)
  const historyEntries = await fetchHistoryByMonth(currentMonth, todayDate)

  return (
    <>
      <SectionPageView
        section="general"
        title="General"
        href="/general"
        layout="featured-left"
        emptyDescription="No general articles published yet."
      />
      <HistoryCalendar
        initialEntries={historyEntries}
        initialMonth={currentMonth}
        todayDate={todayDate}
      />
    </>
  )
}
