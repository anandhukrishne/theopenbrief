import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email, password } = body
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

    if (!normalizedEmail || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 })
    }

    const ipHash = hashRateLimitIp(req)
    const emailLimit = await checkRateLimit(`otp_${normalizedEmail}`)
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: emailLimit.message || 'Too many failed attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSeconds || 900) } }
      )
    }

    const ipLimit = await checkRateLimit(ipHash)
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: ipLimit.message || 'Too many failed attempts from this network. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds || 900) } }
      )
    }

    // 1. Verify password against Supabase Auth (hashed in auth.users)
    const { error: pwError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: String(password).trim(),
    })

    if (pwError) {
      await recordFailedAttempt(`otp_${normalizedEmail}`)
      await recordFailedAttempt(ipHash)
      return NextResponse.json(
        { error: 'Invalid email or password. Please verify your newsroom credentials.' },
        { status: 401 }
      )
    }

    await resetRateLimit(`otp_${normalizedEmail}`)
    await resetRateLimit(ipHash)

    // Sign out that initial password-only session so access is blocked until OTP passes
    await supabase.auth.signOut()

    // 2. Password passed -> Send the OTP email (never creates new users)
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        shouldCreateUser: false,
      },
    })

    if (otpError) {
      return NextResponse.json(
        { error: `Failed to send OTP email: ${otpError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      status: 'sent',
      message: 'Password verified. OTP code sent to your email.',
    })
  } catch (err: any) {
    console.error('Error in /api/auth/otp:', err)
    return NextResponse.json(
      { error: err?.message || 'Authentication error' },
      { status: 500 }
    )
  }
}
