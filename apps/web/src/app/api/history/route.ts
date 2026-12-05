import { NextRequest, NextResponse } from 'next/server'

const CMS_URL = (process.env.NEXT_PUBLIC_CMS_URL || 'https://admin.theopenbrief.app').replace(/\/$/, '')

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month')?.trim() || ''
    const until = searchParams.get('until')?.trim() || ''

    if (!/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json({ error: 'Valid month (YYYY-MM) is required.' }, { status: 400 })
    }

    const params = new URLSearchParams({ month })
    if (/^\d{4}-\d{2}-\d{2}$/.test(until)) {
      params.set('until', until)
    }

    const res = await fetch(`${CMS_URL}/api/history?${params.toString()}`, {
      next: { revalidate: 60 },
      headers: { Accept: 'application/json' },
    })

    if (!res.ok) {
      return NextResponse.json({ entries: [] }, { status: res.status })
    }

    const data = await res.json()
    return NextResponse.json({ entries: Array.isArray(data?.entries) ? data.entries : [] })
  } catch (err: any) {
    console.error('[Web History API] Failed to proxy history month:', err?.message)
    return NextResponse.json({ entries: [] }, { status: 500 })
  }
}
