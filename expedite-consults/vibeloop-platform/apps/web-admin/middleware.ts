import { NextRequest, NextResponse } from 'next/server';
import {
  COUNTRY_BY_CODE,
  isValidCountrySlug,
  isValidLanguageSlug,
  resolveCountry,
  resolveLanguage,
} from './lib/global-localization';

/**
 * Global Regional Site Middleware:
 * Supports country-specific and country+language cloned site URLs for all 195+ countries:
 *   https://noctis.social/gh         -> Ghana Edition
 *   https://noctis.social/gh/ak      -> Ghana Edition (Twi / Akan)
 *   https://noctis.social/fr         -> France Edition (Français / EUR)
 *   https://noctis.social/jp         -> Japan Edition (日本語 / JPY)
 *   https://noctis.social/sa/ar      -> Saudi Arabia Edition (العربية / SAR / RTL)
 *   https://noctis.social/br         -> Brazil Edition (Português / BRL)
 *   ...all 195+ countries x 110 languages!
 */
export function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // Skip Next.js internals, API routes, and static assets immediately
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/brand') ||
    pathname.startsWith('/backgrounds') ||
    pathname.startsWith('/media') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  if (segments.length >= 1 && segments.length <= 2) {
    const first = segments[0];
    if (isValidCountrySlug(first)) {
      const country = resolveCountry(first);
      const second = segments[1];

      // Only rewrite 2-segment paths when the 2nd segment is a valid language code
      if (segments.length === 1 || (second && isValidLanguageSlug(second))) {
        const langSpec = second
          ? resolveLanguage(second)
          : resolveLanguage(searchParams.get('lang') || country.defaultLang);

        const rewriteUrl = req.nextUrl.clone();
        rewriteUrl.pathname = '/';
        rewriteUrl.searchParams.set('country', country.code);
        rewriteUrl.searchParams.set('lang', langSpec.code);

        const res = NextResponse.rewrite(rewriteUrl);
        res.cookies.set('vl_country', country.code, {
          path: '/',
          maxAge: 60 * 60 * 24 * 365,
          sameSite: 'lax',
        });
        res.cookies.set('vl_lang', langSpec.code, {
          path: '/',
          maxAge: 60 * 60 * 24 * 365,
          sameSite: 'lax',
        });
        res.headers.set('x-vl-edition-country', country.code);
        res.headers.set('x-vl-edition-lang', langSpec.code);
        res.headers.set('x-vl-edition-currency', country.currency);
        res.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
        return res;
      }
    }
  }

  // Also honor ?country=XX&lang=YY on any route
  const qCountry = searchParams.get('country');
  const qLang = searchParams.get('lang');
  if (qCountry && COUNTRY_BY_CODE[qCountry.toUpperCase()]) {
    const res = NextResponse.next();
    res.cookies.set('vl_country', qCountry.toUpperCase(), {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
    if (qLang) {
      res.cookies.set('vl_lang', resolveLanguage(qLang).code, {
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
        sameSite: 'lax',
      });
    }
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|manifest.webmanifest).*)'],
};
