import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const sessionCookie = request.cookies.get('openbrief_session')?.value

  let hasValidSession = false
  if (sessionCookie) {
    try {
      const parts = sessionCookie.split('.')
      if (parts.length === 2) {
        const raw = Buffer.from(parts[0], 'base64url').toString('utf8')
        const payload = JSON.parse(raw)
        if (payload.exp && payload.exp < Date.now()) {
          hasValidSession = false
        } else if (payload.uid) {
          hasValidSession = true
        }
      } else {
        hasValidSession = true
      }
    } catch {
      hasValidSession = true
    }
  }

  // Guard protected studio routes (/dashboard and /admin)
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/admin')) {
    if (!hasValidSession) {
      const res = NextResponse.redirect(new URL('/login', request.url))
      if (sessionCookie) {
        res.cookies.delete('openbrief_session')
      }
      return res
    }
  }

  // If already authenticated and visiting /login, redirect to dashboard
  if (pathname === '/login' && hasValidSession) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/login'],
}
