import { NextRequest, NextResponse } from 'next/server';
import {
  COUNTRY_BY_CODE,
  FALLBACK_FX_RATES,
  resolveCountry,
} from '@/lib/global-localization';

let cachedRates: Record<string, number> | null = null;
let cachedAt = 0;
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

async function getLiveFxRates(): Promise<{ rates: Record<string, number>; live: boolean }> {
  if (cachedRates && Date.now() - cachedAt < SIX_HOURS_MS) {
    return { rates: cachedRates, live: true };
  }
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.rates && typeof data.rates === 'object') {
        const merged: Record<string, number> = { ...FALLBACK_FX_RATES, ...data.rates };
        cachedRates = merged;
        cachedAt = Date.now();
        return { rates: merged, live: true };
      }
    }
  } catch {
    // Use comprehensive built-in fallback table
  }
  return { rates: cachedRates || FALLBACK_FX_RATES, live: Boolean(cachedRates) };
}

export async function GET(req: NextRequest) {
  const { rates, live } = await getLiveFxRates();

  // Vercel Edge automatically injects visitor country headers
  const detectedHeader =
    req.headers.get('x-vercel-ip-country') ||
    req.headers.get('cf-ipcountry') ||
    req.headers.get('x-country-code') ||
    '';
  const cc = detectedHeader.trim().toUpperCase();
  const detectedCountry = COUNTRY_BY_CODE[cc] ? resolveCountry(cc) : resolveCountry('US');

  return NextResponse.json(
    {
      ok: true,
      live,
      detectedCountry: detectedCountry.code,
      detectedDefaultLang: detectedCountry.defaultLang,
      detectedCurrency: detectedCountry.currency,
      rates,
    },
    {
      headers: {
        // Keep detected country private per visitor while caching FX rates server-side
        'Cache-Control': 'private, no-store',
      },
    }
  );
}
