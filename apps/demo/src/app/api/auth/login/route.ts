import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getOrCreateProfile, initDb } from '@/lib/db'
import { createSessionToken } from '@/lib/auth'

const EXPIRES_IN_SEC = 60 * 60 * 24 * 30
const DEMO_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || 'openbrief123'

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    const cleanEmail = (String(email || 'demo@theopenbrief.app')).trim().toLowerCase()
    const cleanPassword = String(password || '').trim()

    if (!cleanPassword) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 })
    }

    if (cleanPassword !== DEMO_PASSWORD) {
      return NextResponse.json(
        { error: 'Invalid demo password.' },
        { status: 401 }
      )
    }

    const uid = `demo-${crypto.createHash('sha256').update(cleanEmail).digest('hex').slice(0, 12)}`
    const fallbackName = cleanEmail.split('@')[0] || 'Demo Admin'
    let profileName = fallbackName
    let profileRole = 'admin'

    try {
      await initDb()
      const profile = await getOrCreateProfile(uid, cleanEmail, fallbackName)
      profileName = profile.name || fallbackName
      profileRole = profile.role || 'admin'
    } catch {
      // Allow demo login even if database is not connected
    }

    const sessionToken = createSessionToken(
      {
        uid,
        email: cleanEmail,
        name: profileName,
        role: profileRole,
      },
      30
    )

    const response = NextResponse.json({
      status: 'success',
      user: { uid, email: cleanEmail, name: profileName, role: profileRole },
    })

    response.cookies.set('openbrief_session', sessionToken, {
      maxAge: EXPIRES_IN_SEC,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })

    return response
  } catch (err: any) {
    console.error('Demo login error:', err)
    return NextResponse.json({ error: err.message || 'Authentication error' }, { status: 500 })
  }
}
