import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getOrCreateProfile, initDb } from '@/lib/db'
import { createSessionToken } from '@/lib/auth'

const EXPIRES_IN_SEC = 60 * 60 * 24 * 30
const OTP_SECRET =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'openbrief_demo_auth_secret_key'

function verifyOtpToken(token: string): { email: string; code: string; exp: number } | null {
  try {
    const [base64, sig] = token.split('.')
    if (!base64 || !sig) return null
    const expected = crypto.createHmac('sha256', OTP_SECRET).update(base64).digest('base64url')
    if (sig !== expected) return null
    const parsed = JSON.parse(Buffer.from(base64, 'base64url').toString('utf8'))
    if (!parsed.exp || parsed.exp < Date.now()) return null
    return parsed
  } catch {
    return null
  }
}

export async function POST(req: NextRequest) {
  try {
    const { email, code, token } = await req.json()
    const normalizedEmail = (email?.trim() || 'demo@theopenbrief.app').toLowerCase()
    const otpCode = String(code || token || '').trim()

    if (!otpCode) {
      return NextResponse.json({ error: 'OTP code is required.' }, { status: 400 })
    }

    const otpCookie = req.cookies.get('openbrief_demo_otp')?.value
    const parsedOtp = otpCookie ? verifyOtpToken(otpCookie) : null

    if (!parsedOtp || parsedOtp.email !== normalizedEmail || parsedOtp.code !== otpCode) {
      return NextResponse.json(
        { error: 'Invalid or expired OTP code.' },
        { status: 401 }
      )
    }

    const uid = `demo-${crypto.createHash('sha256').update(normalizedEmail).digest('hex').slice(0, 12)}`
    const fallbackName = normalizedEmail.split('@')[0] || 'Demo Admin'
    let profileName = fallbackName
    let profileRole = 'admin'

    try {
      await initDb()
      const profile = await getOrCreateProfile(uid, normalizedEmail, fallbackName)
      profileName = profile.name || fallbackName
      profileRole = profile.role || 'admin'
    } catch {
      // Allow demo login even if database is not connected
    }

    const sessionToken = createSessionToken(
      {
        uid,
        email: normalizedEmail,
        name: profileName,
        role: profileRole,
      },
      30
    )

    const response = NextResponse.json({
      status: 'success',
      message: 'Authenticated successfully',
      user: {
        uid,
        email: normalizedEmail,
        name: profileName,
        role: profileRole,
      },
    })

    response.cookies.set('openbrief_session', sessionToken, {
      maxAge: EXPIRES_IN_SEC,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })
    response.cookies.delete('openbrief_demo_otp')

    return response
  } catch (err: any) {
    console.error('Error in /api/auth/verify:', err)
    return NextResponse.json(
      { error: err?.message || 'Verification failed' },
      { status: 500 }
    )
  }
}
