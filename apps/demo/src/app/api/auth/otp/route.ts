import crypto from 'crypto'
import { NextResponse } from 'next/server'

const DEMO_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || 'openbrief123'
const OTP_SECRET =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'openbrief_demo_auth_secret_key'

function signOtpToken(email: string, code: string): string {
  const payload = {
    email,
    code,
    exp: Date.now() + 10 * 60 * 1000, // 10 minutes
  }
  const base64 = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto.createHmac('sha256', OTP_SECRET).update(base64).digest('base64url')
  return `${base64}.${sig}`
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { email, password } = body
    const normalizedEmail = (email?.trim() || 'demo@theopenbrief.app').toLowerCase()
    const cleanPassword = String(password || '').trim()

    if (!cleanPassword) {
      return NextResponse.json({ error: 'Password is required.' }, { status: 400 })
    }

    if (cleanPassword !== DEMO_PASSWORD) {
      return NextResponse.json(
        { error: 'Invalid demo password. Use the demo password shown below.' },
        { status: 401 }
      )
    }

    const otpCode = String(Math.floor(10000000 + Math.random() * 90000000))
    const otpToken = signOtpToken(normalizedEmail, otpCode)

    const response = NextResponse.json({
      status: 'sent',
      message: 'Password verified. Enter the OTP shown on screen.',
      otpCode,
    })

    response.cookies.set('openbrief_demo_otp', otpToken, {
      maxAge: 600,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })

    return response
  } catch (err: any) {
    console.error('Error in /api/auth/otp:', err)
    return NextResponse.json(
      { error: err?.message || 'Authentication error' },
      { status: 500 }
    )
  }
}
