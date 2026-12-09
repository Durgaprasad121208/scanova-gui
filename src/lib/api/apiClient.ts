import { clearAdminSession, getAdminToken } from '../session';
import { ApiError, toApiError } from './apiError';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'https://api.enggis.com/api/scanova').replace(/\/$/, '');
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export interface RequestOptions {
  method?: string;
  body?: unknown;
  /** 'admin' sends the admin JWT, 'none' sends nothing. */
  auth?: 'admin' | 'none';
  headers?: Record<string, string>;
}

export interface ApiClientParams {
  url: string;
  data?: unknown;
  auth?: 'admin' | 'none';
  headers?: Record<string, string>;
}

function handleAdminUnauthorized(status: number, auth: string) {
  // 401 on an admin call means the login expired. Wrong project passwords use 403.
  if (status === 401 && auth === 'admin' && typeof window !== 'undefined') {
    clearAdminSession();
    window.location.href = '/login';
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = 'admin', headers = {} } = options;
  const finalHeaders: Record<string, string> = { ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
  if (auth === 'admin') {
    const token = getAdminToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });

  if (!res.ok) {
    handleAdminUnauthorized(res.status, auth);
    throw await toApiError(res);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const GetAPIRequest = <T>({ url, auth = 'admin', headers }: ApiClientParams): Promise<T> =>
  apiRequest<T>(url, { method: 'GET', auth, headers });

export const PostAPIRequest = <T>({ url, data, auth = 'admin', headers }: ApiClientParams): Promise<T> =>
  apiRequest<T>(url, { method: 'POST', body: data, auth, headers });

export const PutAPIRequest = <T>({ url, data, auth = 'admin', headers }: ApiClientParams): Promise<T> =>
  apiRequest<T>(url, { method: 'PUT', body: data, auth, headers });

export const PatchAPIRequest = <T>({ url, data, auth = 'admin', headers }: ApiClientParams): Promise<T> =>
  apiRequest<T>(url, { method: 'PATCH', body: data, auth, headers });

export const DeleteAPIRequest = <T>({ url, auth = 'admin', headers }: ApiClientParams): Promise<T> =>
  apiRequest<T>(url, { method: 'DELETE', auth, headers });

/** Multipart upload with progress, used for project files. */
export function uploadWithProgress<T>(
  path: string,
  form: FormData,
  onProgress: (percent: number) => void,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', path);
    const token = getAdminToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    Object.entries(extraHeaders).forEach(([k, v]) => xhr.setRequestHeader(k, v));

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText) as T);
        return;
      }
      handleAdminUnauthorized(xhr.status, 'admin');
      let code = 'UPLOAD_FAILED';
      let message = 'Upload failed';
      try {
        const data = JSON.parse(xhr.responseText);
        code = data.code ?? code;
        message = data.message ?? message;
      } catch {
        /* ignore */
      }
      reject(new ApiError(xhr.status, code, message));
    };
    xhr.onerror = () => reject(new ApiError(0, 'NETWORK', 'Network error. Check your connection.'));
    xhr.send(form);
  });
}
