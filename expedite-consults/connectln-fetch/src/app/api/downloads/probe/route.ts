import { NextRequest, NextResponse } from 'next/server';
import { inferCategoryFromFilename } from '@/lib/format';
import {
  deriveFilenameFromUrl,
  parseContentDispositionFilename,
  safeFetchWithRedirects,
  UrlGuardError,
  validatePublicUrl,
} from '@/lib/url-guard';

const PROBE_TIMEOUT_MS = 6000;

function parseSizeBytes(headers: Headers): number | null {
  const contentRange = headers.get('content-range');
  if (contentRange) {
    const match = contentRange.trim().match(/\/(\d+)$/);
    if (match && match[1]) {
      const total = Number(match[1]);
      if (Number.isFinite(total) && total >= 0) {
        return total;
      }
    }
  }

  const contentLength = headers.get('content-length');
  if (contentLength && /^\d+$/.test(contentLength.trim())) {
    const size = Number(contentLength.trim());
    if (Number.isFinite(size) && size >= 0) {
      return size;
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { url?: string };
    const rawUrl = (body.url ?? '').trim();

    if (!rawUrl) {
      return NextResponse.json({ error: 'Please enter a valid URL' }, { status: 400 });
    }

    const validated = await validatePublicUrl(rawUrl);
    const startMs = Date.now();

    const baseHeaders = {
      'User-Agent': 'ConnectLn-Fetch/1.0 (+https://fetch.connectln.app)',
      Accept: '*/*',
    };

    let { response, finalUrl } = await safeFetchWithRedirects(validated.normalizedUrl, {
      method: 'HEAD',
      headers: baseHeaders,
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });

    if (response.status === 405 || response.status === 403 || response.status === 501) {
      await response.body?.cancel().catch(() => {});
      const fallback = await safeFetchWithRedirects(validated.normalizedUrl, {
        method: 'GET',
        headers: {
          ...baseHeaders,
          Range: 'bytes=0-0',
        },
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      });
      response = fallback.response;
      finalUrl = fallback.finalUrl;
    }

    const latencyMs = Math.max(1, Date.now() - startMs);
    await response.body?.cancel().catch(() => {});

    if (response.status >= 400) {
      return NextResponse.json(
        {
          error: `Remote server responded with HTTP ${response.status}${
            response.statusText ? ` ${response.statusText}` : ''
          }`,
          httpStatus: response.status,
        },
        { status: 502 }
      );
    }

    const rawContentType = response.headers.get('content-type');
    const contentType = rawContentType
      ? rawContentType.split(';')[0].trim().toLowerCase()
      : 'application/octet-stream';

    const acceptRangesHeader = (response.headers.get('accept-ranges') ?? '').toLowerCase();
    const acceptRanges = acceptRangesHeader.includes('bytes') || response.status === 206;
    const sizeBytes = parseSizeBytes(response.headers);

    const dispositionName = parseContentDispositionFilename(
      response.headers.get('content-disposition')
    );
    const fileName = dispositionName ?? deriveFilenameFromUrl(finalUrl, contentType);
    const category = inferCategoryFromFilename(fileName);
    const serverHeader = response.headers.get('server');
    const serverLabel = serverHeader
      ? `${finalUrl.hostname} · ${serverHeader}`
      : `${finalUrl.hostname} · HTTP ${response.status}`;

    return NextResponse.json({
      liveProbed: true,
      status: response.status,
      httpStatus: response.status,
      sizeBytes,
      totalBytes: sizeBytes ?? 0,
      contentType,
      acceptRanges,
      supportsRange: acceptRanges,
      fileName,
      filename: fileName,
      category,
      suggestedConnections: acceptRanges ? 4 : 1,
      server: serverLabel,
      latencyMs,
      finalUrl: finalUrl.toString(),
    });
  } catch (err) {
    if (err instanceof UrlGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return NextResponse.json(
        { error: 'Probe timed out after 6000 ms waiting for remote server' },
        { status: 504 }
      );
    }
    const message = err instanceof Error ? err.message : 'Failed to probe URL';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
