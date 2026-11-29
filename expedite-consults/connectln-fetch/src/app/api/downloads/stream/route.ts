import { NextRequest, NextResponse } from 'next/server';
import {
  deriveFilenameFromUrl,
  parseContentDispositionFilename,
  safeFetchWithRedirects,
  sanitizeFilename,
  UrlGuardError,
  validatePublicUrl,
} from '@/lib/url-guard';

const MAX_STREAM_BYTES = 50 * 1024 * 1024; // 50 MB safety cap
const STREAM_TIMEOUT_MS = 30000;

export async function GET(request: NextRequest) {
  const rawUrl = (request.nextUrl.searchParams.get('url') ?? '').trim();
  const requestedFilename = request.nextUrl.searchParams.get('filename');

  if (!rawUrl) {
    return NextResponse.json({ error: 'Missing required url query parameter' }, { status: 400 });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), STREAM_TIMEOUT_MS);

  try {
    const validated = await validatePublicUrl(rawUrl);

    const { response: upstream, finalUrl } = await safeFetchWithRedirects(
      validated.normalizedUrl,
      {
        method: 'GET',
        headers: {
          'User-Agent': 'ConnectLn-Fetch/1.0 (+https://fetch.connectln.app)',
          Accept: '*/*',
        },
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    if (!upstream.ok) {
      await upstream.body?.cancel().catch(() => {});
      return NextResponse.json(
        {
          error: `Upstream server returned HTTP ${upstream.status}${
            upstream.statusText ? ` ${upstream.statusText}` : ''
          }`,
        },
        { status: 502 }
      );
    }

    const contentLengthHeader = upstream.headers.get('content-length');
    let parsedContentLength: number | null = null;
    if (contentLengthHeader && /^\d+$/.test(contentLengthHeader.trim())) {
      parsedContentLength = Number(contentLengthHeader.trim());
      if (parsedContentLength > MAX_STREAM_BYTES) {
        await upstream.body?.cancel().catch(() => {});
        controller.abort();
        return NextResponse.json(
          {
            error: `Remote file (${parsedContentLength} bytes) exceeds the 50 MB streaming safety cap`,
          },
          { status: 413 }
        );
      }
    }

    const rawContentType = upstream.headers.get('content-type');
    const contentType = rawContentType
      ? rawContentType.split(';')[0].trim()
      : 'application/octet-stream';

    const upstreamDispositionName = parseContentDispositionFilename(
      upstream.headers.get('content-disposition')
    );
    const cleanRequested = requestedFilename ? sanitizeFilename(requestedFilename, '') : '';
    const safeFilename =
      cleanRequested ||
      upstreamDispositionName ||
      deriveFilenameFromUrl(finalUrl, contentType);

    const responseHeaders = new Headers();
    responseHeaders.set('Content-Type', contentType || 'application/octet-stream');
    responseHeaders.set(
      'Content-Disposition',
      `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodeURIComponent(safeFilename)}`
    );
    responseHeaders.set('Cache-Control', 'no-store');
    responseHeaders.set('X-Content-Type-Options', 'nosniff');
    if (parsedContentLength !== null) {
      responseHeaders.set('Content-Length', String(parsedContentLength));
    }

    if (!upstream.body) {
      return new NextResponse(null, { status: 200, headers: responseHeaders });
    }

    const reader = upstream.body.getReader();
    let streamedBytes = 0;

    const cappedStream = new ReadableStream<Uint8Array>({
      async pull(streamController) {
        try {
          const { done, value } = await reader.read();
          if (done) {
            streamController.close();
            return;
          }
          streamedBytes += value.byteLength;
          if (streamedBytes > MAX_STREAM_BYTES) {
            await reader.cancel().catch(() => {});
            controller.abort();
            streamController.error(new Error('Stream aborted: exceeded 50 MB safety cap'));
            return;
          }
          streamController.enqueue(value);
        } catch (err) {
          streamController.error(err);
        }
      },
      async cancel() {
        await reader.cancel().catch(() => {});
        controller.abort();
      },
    });

    return new NextResponse(cappedStream, {
      status: 200,
      headers: responseHeaders,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof UrlGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
      return NextResponse.json({ error: 'Upstream stream request timed out' }, { status: 504 });
    }
    const message = err instanceof Error ? err.message : 'Failed to stream remote file';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
