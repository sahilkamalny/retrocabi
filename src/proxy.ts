import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  // Note: proxy.ts is NOT an authorization boundary (Next.js 16.5+ policy).
  // Auth, rate limits, and input validation are enforced inside route handlers & server code.
  // Reject syntactically invalid /u/<handle> early with 404 before streaming loading.tsx.
  const uMatch = request.nextUrl.pathname.match(/^\/u\/([^/]+)/);
  if (uMatch) {
    let decoded = uMatch[1] ?? '';
    try {
      decoded = decodeURIComponent(decoded).trim();
    } catch {
      return new NextResponse('Not Found', { status: 404 });
    }
    const isUlid = /^[0-9A-HJKMNP-TV-Z]{26}$/i.test(decoded);
    const isUser = /^[A-Za-z0-9][A-Za-z0-9_.-]{1,31}$/.test(decoded);
    if (!isUlid && !isUser) {
      return new NextResponse('Not Found', { status: 404, headers: { 'X-Robots-Tag': 'noindex, nofollow' } });
    }
  }

  const isDev = process.env.NODE_ENV !== 'production';
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://media.retroachievements.org",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  const requestHeaders = new Headers(request.headers);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons/|trophies/).*)'],
};
