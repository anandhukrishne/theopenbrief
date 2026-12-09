import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getOrCreateProfile } from '@/lib/db'
import { createSessionToken } from '@/lib/auth'
import { checkRateLimit, hashRateLimitIp, recordFailedAttempt, resetRateLimit } from '@/lib/rateLimit'

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  'https://placeholder-project.supabase.co'

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  'placeholder-anon-key'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

// 30 days duration for persistent admin session cookie
const EXPIRES_IN_SEC = 60 * 60 * 24 * 30

export async function POST(req: NextRequest) {
  try {
    const { email, code, token } = await req.json()
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
    const otpCode = String(code || token || '').trim()

    if (!normalizedEmail || !otpCode) {
      return NextResponse.json({ error: 'Email and OTP code are required.' }, { status: 400 })
    }

    const ipHash = hashRateLimitIp(req)
    const emailLimit = await checkRateLimit(`verify_${normalizedEmail}`)
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: emailLimit.message || 'Too many failed verification attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSeconds || 900) } }
      )
    }

    const ipLimit = await checkRateLimit(ipHash)
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: ipLimit.message || 'Too many failed verification attempts from this network. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds || 900) } }
      )
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token: otpCode,
      type: 'email',
    })

    if (error || !data.session) {
      await recordFailedAttempt(`verify_${normalizedEmail}`)
      await recordFailedAttempt(ipHash)
      return NextResponse.json(
        { error: error?.message || 'Invalid or expired OTP code.' },
        { status: 401 }
      )
    }

    await resetRateLimit(`verify_${normalizedEmail}`)
    await resetRateLimit(ipHash)

    // OTP verified -> Look up staff profile in public.profiles & set 30-day session token
    const user = data.user
    const profile = await getOrCreateProfile(
      user.id,
      normalizedEmail,
      user.user_metadata?.name || normalizedEmail.split('@')[0]
    )

    const sessionToken = createSessionToken({
      uid: user.id,
      email: normalizedEmail,
      name: profile.name,
      role: profile.role,
    }, 30)

    const response = NextResponse.json({
      status: 'success',
      message: 'Authenticated successfully',
      user: {
        uid: user.id,
        email: normalizedEmail,
        name: profile.name,
        role: profile.role,
      },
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
    console.error('Error in /api/auth/verify:', err)
    return NextResponse.json(
      { error: err?.message || 'Verification failed' },
      { status: 500 }
    )
  }
}
