import { NextRequest } from 'next/server';
import { proxyApiRequest } from '@/lib/api/apiProxy';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string; fileId: string }> },
) {
  const { slug, fileId } = await context.params;
  return proxyApiRequest(req, {
    targetPath: `/api/public/s/${encodeURIComponent(slug)}/files/${fileId}/content`,
  });
}
