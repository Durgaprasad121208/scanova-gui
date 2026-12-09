export const AUTH_ENDPOINTS = {
  LOGIN: '/api/auth/login',
  ME: '/api/auth/me',
} as const;

export const DASHBOARD_ENDPOINTS = {
  SUMMARY: '/api/dashboard/summary',
} as const;

export const PROJECT_ENDPOINTS = {
  BASE: '/api/projects',
  BY_ID: (id: string) => `/api/projects/${id}`,
  FILES: (id: string) => `/api/projects/${id}/files`,
  FILE_BY_ID: (id: string, fileId: string) => `/api/projects/${id}/files/${fileId}`,
  FOLDERS: (id: string) => `/api/projects/${id}/folders`,
  DELETE_FOLDER: (id: string, path: string) => `/api/projects/${id}/folders?path=${encodeURIComponent(path)}`,
  PASSWORDS: (id: string) => `/api/projects/${id}/passwords`,
  FOLDER_PASSWORDS: (id: string) => `/api/projects/${id}/folder-passwords`,
  DELETE_FOLDER_PASSWORD: (id: string, path: string) =>
    `/api/projects/${id}/folder-passwords?path=${encodeURIComponent(path)}`,
  ENCRYPT: (id: string) => `/api/projects/${id}/encrypt`,
  PASSWORD: (id: string) => `/api/projects/${id}/password`,
  SCAN_EVENTS: (id: string, limit = 20) => `/api/projects/${id}/scan-events?limit=${limit}`,
} as const;

export const SCANNER_ENDPOINTS = {
  BASE: '/api/scanners',
  BY_PROJECT: (projectId: string) => `/api/projects/${projectId}/scanner`,
  REGENERATE: (projectId: string) => `/api/projects/${projectId}/scanner/regenerate`,
} as const;

export const VIEWER_ENDPOINTS = {
  SUMMARY: (slug: string) => `/api/public/s/${encodeURIComponent(slug)}`,
  UNLOCK: (slug: string) => `/api/public/s/${encodeURIComponent(slug)}/unlock`,
  FILES: (slug: string) => `/api/public/s/${encodeURIComponent(slug)}/files`,
  FOLDERS: (slug: string) => `/api/public/s/${encodeURIComponent(slug)}/folders`,
  UNLOCK_FOLDER: (slug: string) => `/api/public/s/${encodeURIComponent(slug)}/folders/unlock`,
  LOCK: (slug: string) => `/api/public/s/${encodeURIComponent(slug)}/lock`,
  CONTENT: (slug: string, fileId: string, token: string, download = false) =>
    `/api/public/s/${encodeURIComponent(slug)}/files/${fileId}/content?vt=${encodeURIComponent(token)}${download ? '&download=true' : ''}`,
  DOWNLOAD_ALL: (slug: string, token: string) =>
    `/api/public/s/${encodeURIComponent(slug)}/download-all?vt=${encodeURIComponent(token)}`,
} as const;
