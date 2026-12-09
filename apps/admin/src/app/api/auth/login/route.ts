import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json(
    { error: 'Password-only login is disabled. Use email + password + OTP verification.' },
    { status: 410 }
  )
}
