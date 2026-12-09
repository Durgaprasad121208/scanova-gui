import { NextRequest } from 'next/server';
import { proxyApiRequest } from '@/lib/api/apiProxy';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; fileId: string }> },
) {
  const { id, fileId } = await context.params;
  return proxyApiRequest(req, { targetPath: `/api/projects/${id}/files/${fileId}` });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string; fileId: string }> },
) {
  const { id, fileId } = await context.params;
  return proxyApiRequest(req, { targetPath: `/api/projects/${id}/files/${fileId}` });
}
