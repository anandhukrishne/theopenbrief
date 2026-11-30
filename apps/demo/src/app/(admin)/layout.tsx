import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Author Studio — TheOpenBrief Demo',
  description: 'Integrated Editorial Studio Demo for TheOpenBrief.',
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#121212] text-slate-900 dark:text-slate-100 antialiased font-sans">
      {children}
    </div>
  )
}
