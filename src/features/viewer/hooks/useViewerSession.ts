'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getCachedViewerProject, getViewerToken } from '@/lib/session';
import type { ViewerProject } from '../types/viewer.types';

/** Token + cached project header for unlocked viewer pages; sends locked viewers back to the unlock page. */
export function useViewerSession(slug: string) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [project, setProject] = useState<ViewerProject | null>(null);

  useEffect(() => {
    const t = getViewerToken(slug);
    if (!t) {
      router.replace(`/s/${slug}`);
      return;
    }
    setToken(t);
    setProject(getCachedViewerProject<ViewerProject>(slug));
  }, [slug, router]);

  return { token, project };
}
