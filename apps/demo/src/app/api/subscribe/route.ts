import { NextRequest, NextResponse } from 'next/server'
import { db, initDb } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const source = typeof body?.source === 'string' && body.source.trim() ? body.source.trim() : 'about_page'

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
    }

    await initDb()

    const existing = await db.query(
      'SELECT id, status FROM public.subscribers WHERE LOWER(email) = $1',
      [email]
    )

    if (existing.rows.length > 0 && existing.rows[0].status === 'active') {
      return NextResponse.json({
        success: true,
        alreadySubscribed: true,
        message: 'You are already subscribed to our newsletter.',
      })
    }

    await db.query(
      `INSERT INTO public.subscribers (email, status, source)
       VALUES ($1, 'active', $2)
       ON CONFLICT (email) DO UPDATE SET status = 'active', source = EXCLUDED.source`,
      [email, source]
    )

    return NextResponse.json({
      success: true,
      message: 'Subscribed successfully.',
    })
  } catch (err: any) {
    console.error('Newsletter subscription error:', err)
    return NextResponse.json(
      { error: 'Unable to process subscription right now. Please try again.' },
      { status: 500 }
    )
  }
}
