// proxy.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

export async function middleware(request: NextRequest) {   // ← proxy, bukan middleware
  const token = request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;

  const protectedPaths = ['/admin', '/guru', '/murid', '/kepsek', '/wakakur'];
  const isProtected = protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(path + '/')
  );

  if (isProtected) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'rahasia');
      const { payload } = await jwtVerify(token, secret);

      const role = payload.role as string;
      const rolePathMap: Record<string, string> = {
        ADMIN: '/admin',
        GURU: '/guru',
        MURID: '/murid',
        KEPSEK: '/kepsek',
        WAKAKURI: '/wakakur',
      };

      const expectedPath = rolePathMap[role];
      if (expectedPath && !pathname.startsWith(expectedPath)) {
        return NextResponse.redirect(new URL(expectedPath, request.url));
      }

      return NextResponse.next();
    } catch (error) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('token');
      return response;
    }
  }

  if (pathname === '/login') {
    if (token) {
      try {
        const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'rahasia');
        const { payload } = await jwtVerify(token, secret);
        const role = payload.role as string;
        const rolePathMap: Record<string, string> = {
          ADMIN: '/admin',
          GURU: '/guru',
          MURID: '/murid',
          KEPSEK: '/kepsek',
          WAKAKURI: '/wakakur',
        };
        const redirectPath = rolePathMap[role] || '/';
        return NextResponse.redirect(new URL(redirectPath, request.url));
      } catch (error) {
        const response = NextResponse.next();
        response.cookies.delete('token');
        return response;
      }
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/guru/:path*',
    '/murid/:path*',
    '/kepsek/:path*',
    '/wakakur/:path*',
    '/login',
  ],
};