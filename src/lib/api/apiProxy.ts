import { NextRequest, NextResponse } from 'next/server';

export const BACKEND_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'https://api.enggis.com/api/scanova').replace(/\/$/, '');

export interface ProxyOptions {
  targetPath: string;
}

const HOP_BY_HOP_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'origin',
  'referer',
  'transfer-encoding',
]);

/**
 * Proxies an incoming Next.js API request to the backend server.
 * Preserves status codes, JSON/binary payloads, and download/content headers.
 */
export async function proxyApiRequest(
  req: NextRequest,
  { targetPath }: ProxyOptions,
): Promise<NextResponse> {
  const url = new URL(req.url);
  const targetUrl = `${BACKEND_BASE_URL}${targetPath}${url.search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  let body: BodyInit | undefined;
  if (!['GET', 'HEAD'].includes(req.method)) {
    const buffer = await req.arrayBuffer();
    if (buffer.byteLength > 0) {
      body = buffer;
    }
  }

  try {
    const response = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      cache: 'no-store',
    });

    if (response.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const responseHeaders = new Headers();
    const contentType = response.headers.get('content-type');
    const contentDisposition = response.headers.get('content-disposition');
    const contentLength = response.headers.get('content-length');
    if (contentType) responseHeaders.set('content-type', contentType);
    if (contentDisposition) responseHeaders.set('content-disposition', contentDisposition);
    if (contentLength) responseHeaders.set('content-length', contentLength);
    responseHeaders.set('cache-control', 'no-store, no-cache, must-revalidate');

    return new NextResponse(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ code: 'PROXY_ERROR', message }, { status: 502 });
  }
}

export default proxyApiRequest;
