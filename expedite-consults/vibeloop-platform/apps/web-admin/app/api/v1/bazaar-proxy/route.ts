import { NextRequest, NextResponse } from 'next/server';

const BAZAAR_ORIGIN = 'https://bazaar-standalone.vercel.app';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const subPath = sp.get('path') || '/';
    const target = new URL(subPath, BAZAAR_ORIGIN);
    sp.forEach((v, k) => {
      if (k !== 'path') target.searchParams.set(k, v);
    });
    const targetUrl = target.toString();

    const upstream = await fetch(targetUrl, {
      headers: {
        'User-Agent': req.headers.get('user-agent') || 'VibeLoop-Market-Proxy/1.0',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      cache: 'no-store',
    });

    let html = await upstream.text();

    // Inject <base href="https://bazaar-standalone.vercel.app/"> so all CSS, JS, Next.js chunks, and images load cleanly
    if (html.includes('<head>')) {
      html = html.replace(
        '<head>',
        `<head><base href="${BAZAAR_ORIGIN}/" />`
      );
    } else if (html.includes('<head ')) {
      html = html.replace(
        /<head([^>]*)>/i,
        `<head$1><base href="${BAZAAR_ORIGIN}/" />`
      );
    } else {
      html = `<base href="${BAZAAR_ORIGIN}/" />` + html;
    }

    return new NextResponse(html, {
      status: upstream.status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load Bazaar storefront' },
      { status: 502 }
    );
  }
}
