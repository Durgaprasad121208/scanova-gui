import { VIEWER_ENDPOINTS } from '@/constants/endpoints';
import { GetAPIRequest, PostAPIRequest } from '@/lib/api';
import type { UnlockResponse, ViewerFile, ViewerFoldersResponse, ViewerProject } from '../types/viewer.types';

export const viewerService = {
  summary: (slug: string) =>
    GetAPIRequest<ViewerProject>({
      url: VIEWER_ENDPOINTS.SUMMARY(slug),
      auth: 'none',
    }),

  unlock: (slug: string, password: string, remember: boolean) =>
    PostAPIRequest<UnlockResponse>({
      url: VIEWER_ENDPOINTS.UNLOCK(slug),
      data: { password, remember },
      auth: 'none',
    }),

  files: (slug: string, token: string) =>
    GetAPIRequest<ViewerFile[]>({
      url: VIEWER_ENDPOINTS.FILES(slug),
      auth: 'none',
      headers: { 'X-Viewer-Token': token },
    }),

  folders: (slug: string, token: string) =>
    GetAPIRequest<ViewerFoldersResponse>({
      url: VIEWER_ENDPOINTS.FOLDERS(slug),
      auth: 'none',
      headers: { 'X-Viewer-Token': token },
    }),

  unlockFolder: (slug: string, token: string, folderPath: string, password: string) =>
    PostAPIRequest<void>({
      url: VIEWER_ENDPOINTS.UNLOCK_FOLDER(slug),
      data: { folderPath, password },
      auth: 'none',
      headers: { 'X-Viewer-Token': token },
    }),

  lock: (slug: string, token: string) =>
    PostAPIRequest<void>({
      url: VIEWER_ENDPOINTS.LOCK(slug),
      auth: 'none',
      headers: { 'X-Viewer-Token': token },
    }),

  /** Link for previews (<iframe>, <img>, <video>) and downloads. */
  contentUrl: (slug: string, fileId: string, token: string, download = false) =>
    VIEWER_ENDPOINTS.CONTENT(slug, fileId, token, download),

  downloadAllUrl: (slug: string, token: string) =>
    VIEWER_ENDPOINTS.DOWNLOAD_ALL(slug, token),
};
