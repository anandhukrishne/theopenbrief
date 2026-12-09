import { NextRequest, NextResponse } from 'next/server'
import { db, initDb } from '@/lib/db'
import { checkRateLimit, hashRateLimitIp, recordFailedAttempt } from '@/lib/rateLimit'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const ALLOWED_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL || 'https://theopenbrief.app').replace(/\/$/, '')

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  Vary: 'Origin',
}

export async function POST(req: NextRequest) {
  try {
    const ipHash = hashRateLimitIp(req)
    const limit = await checkRateLimit(`sub_${ipHash}`)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429, headers: CORS_HEADERS }
      )
    }

    const body = await req.json()
    const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const source = typeof body?.source === 'string' && body.source.trim() ? body.source.trim().slice(0, 64) : 'about_page'

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      await recordFailedAttempt(`sub_${ipHash}`)
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400, headers: CORS_HEADERS }
      )
    }

    await initDb()

    await db.query(
      `INSERT INTO public.subscribers (email, status, source)
       VALUES ($1, 'active', $2)
       ON CONFLICT (email) DO UPDATE SET status = 'active', source = EXCLUDED.source`,
      [rawEmail, source]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Subscribed! You will receive our weekly editorial digest.',
      },
      { status: 200, headers: CORS_HEADERS }
    )
  } catch (err: any) {
    console.error('Error in POST /api/subscribers:', err)
    return NextResponse.json(
      { error: 'Failed to subscribe. Please try again.' },
      { status: 500, headers: CORS_HEADERS }
    )
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS })
}
