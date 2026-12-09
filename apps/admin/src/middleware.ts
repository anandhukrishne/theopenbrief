import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ''

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

async function verifySignedSessionEdge(token: string): Promise<boolean> {
  if (!SESSION_SECRET || !token) return false
  try {
    const parts = token.split('.')
    if (parts.length !== 2) return false

    const [base64Data, signature] = parts
    if (!base64Data || !signature) return false

    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(SESSION_SECRET),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
    const macBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(base64Data))
    const expectedSig = uint8ArrayToBase64Url(new Uint8Array(macBuffer))

    if (!constantTimeEqual(signature, expectedSig)) {
      return false
    }

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(base64Data))
    const payload = JSON.parse(payloadJson)
    if (!payload?.uid || !payload?.email) return false
    if (!payload.exp || payload.exp <= Date.now()) return false

    return true
  } catch {
    return false
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const sessionCookie = request.cookies.get('openbrief_session')?.value
  const hasValidSession = sessionCookie ? await verifySignedSessionEdge(sessionCookie) : false

  // If user visits root of admin site, route them to dashboard or login
  if (pathname === '/') {
    if (hasValidSession) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    const res = NextResponse.redirect(new URL('/login', request.url))
    if (sessionCookie && !hasValidSession) {
      res.cookies.delete('openbrief_session')
    }
    return res
  }

  // Guard protected studio routes
  if (pathname.startsWith('/dashboard')) {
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
  matcher: ['/((?!_next/static|_next/image|favicon.ico|favicon.png|logo.png|api).*)'],
}
